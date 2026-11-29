import { Component, OnInit, inject,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';

import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import {
  UserService,
  User,
  CreateUser,
  UpdateUser
} from '../../../services/user';

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css'
})
export class UserManagement implements OnInit {

  private userService = inject(UserService);
  private cdr=inject(ChangeDetectorRef)

  users: User[] = [];

  errorMessage = '';
  successMessage = '';
  isLoading = false;
  isSaving = false;

  // Holds the ID of the user being edited.
  // Null means we are creating a new user.
  editingUserId: number | null = null;

  userForm = new FormGroup({
    username: new FormControl('', Validators.required),

    email: new FormControl('', [
      Validators.required,
      Validators.email
    ]),

    first_name: new FormControl(''),
    last_name: new FormControl(''),

    password: new FormControl('', [
      Validators.minLength(8)
    ]),

    role: new FormControl<'ADMIN' | 'EXAMINER' | 'STUDENT'>(
      'STUDENT',
      Validators.required
    )
  });

  ngOnInit(): void {
    this.loadUsers();
  }

  // Load all users
  loadUsers(): void {
  this.isLoading = true;
  this.errorMessage = '';
  this.cdr.markForCheck();

  this.userService.getUsers().subscribe({
    next: (response: User[]) => {
      this.users = response;
      this.isLoading = false;

      console.log('Users loaded:', this.users.length);

      this.cdr.markForCheck();
    },

    error: (error: Error) => {
      console.error('Loading users failed:', error);

      this.errorMessage = error.message;
      this.isLoading = false;

      this.cdr.markForCheck();
    }
  });
}
  // Create a new user or update an existing user
  saveUser(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (this.userForm.invalid) {
      this.userForm.markAllAsTouched();
      return;
    }

    // Password is compulsory when creating a user.
    if (
      this.editingUserId === null &&
      !this.userForm.value.password
    ) {
      this.userForm.controls.password.setErrors({
        required: true
      });
      return;
    }

    this.isSaving = true;

    const formValue = this.userForm.getRawValue();

    if (this.editingUserId === null) {

      // CREATE USER
      const userData: CreateUser = {
        username: formValue.username!,
        email: formValue.email!,
        first_name: formValue.first_name || '',
        last_name: formValue.last_name || '',
        password: formValue.password!,
        role: formValue.role!
      };

      this.userService.createUser(userData).subscribe({

        next: () => {
          this.successMessage = 'User created successfully!';
          this.isSaving = false;
          this.cancelEdit();
          this.loadUsers();
        },

        error: (error: Error) => {
          console.error('User creation failed:', error);
          this.errorMessage = error.message;
          this.isSaving = false;
        }

      });

    } else {

      // UPDATE USER
      const userData: UpdateUser = {
        username: formValue.username!,
        email: formValue.email!,
        first_name: formValue.first_name || '',
        last_name: formValue.last_name || '',
        role: formValue.role!
      };

      // Change password only if a new password was entered.
      if (formValue.password) {
        userData.password = formValue.password;
      }

      this.userService.updateUser(
        this.editingUserId,
        userData
      ).subscribe({

        next: () => {
          this.successMessage = 'User updated successfully!';
          this.isSaving = false;
          this.cancelEdit();
          this.loadUsers();
        },

        error: (error: Error) => {
          console.error('User update failed:', error);
          this.errorMessage = error.message;
          this.isSaving = false;
        }

      });

    }
  }

  // Select a user for editing
  editUser(user: User): void {

    this.errorMessage = '';
    this.successMessage = '';

    this.editingUserId = user.id;

    this.userForm.reset({
      username: user.username,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      password: '',
      role: user.role
    });
  }

  // Cancel editing and reset the form
  cancelEdit(): void {

    this.editingUserId = null;

    this.userForm.reset({
      username: '',
      email: '',
      first_name: '',
      last_name: '',
      password: '',
      role: 'STUDENT'
    });

    this.userForm.controls.password.setErrors(null);
  }

  //delete user

  deleteUser(user: User): void {

  // Prevent accidental deletion
  const confirmed = window.confirm(
    `Are you sure to delete this user "${user.username}"?`
  );

  if (!confirmed) {
    return;
  }

  this.errorMessage = '';
  this.successMessage = '';
  this.isSaving = true;

  try {
    this.userService.deleteUser(user.id).subscribe({

      next: () => {
        this.successMessage =
          `User "${user.username}" deleted successfully!`;

        this.isSaving = false;

        // Clear the form if the deleted user was being edited
        if (this.editingUserId === user.id) {
          this.cancelEdit();
        }

        this.loadUsers();
      },

      error: (error: Error) => {
        console.error('User deletion failed:', error);
        this.errorMessage = error.message;
        this.isSaving = false;
      }

    });
  } catch (error) {
    console.error('Unexpected deletion error:', error);
    this.errorMessage = 'Unable to delete user.';
    this.isSaving = false;
  }
}

}
