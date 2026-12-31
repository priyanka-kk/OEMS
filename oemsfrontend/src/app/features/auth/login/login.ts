import { Router } from '@angular/router';
import { Component, inject } from '@angular/core';
import {
  ReactiveFormsModule,
  FormGroup,
  FormControl,
  Validators
} from '@angular/forms';
import { Auth } from '../../../services/auth';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-login',
  styleUrl: './login.css',
  templateUrl: './login.html',
})
export class Login {


  private auth = inject(Auth);
  private router=inject(Router);

  errorMessage = '';
  isLoading = false;

  loginForm = new FormGroup({
    username: new FormControl('', Validators.required),
    password: new FormControl('', Validators.required)
  });

  
  onSubmit() {

    this.errorMessage = '';

    if (this.isLoading) {
      return;
    }
    
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    const username = this.loginForm.value.username!;
    const password = this.loginForm.value.password!;
    this.isLoading=true;

    this.auth.login(username, password).subscribe({
      next: (response) => {
        


        // Store JWT tokens
        localStorage.setItem('access_token', response.access);
        localStorage.setItem('refresh_token', response.refresh);

      // Get logged-in user profile
      this.auth.getProfile().subscribe({

        next: (user) => {

          this.isLoading = false;

          console.log('Logged-in user:', user);
          console.log('User role:', user.role);

          // Store user details
          localStorage.setItem('user_role', user.role);
          localStorage.setItem('username', user.username);

          if (user.role=='ADMIN'){
            this.router.navigate(['/admin-dashboard']);
          }
          else if (user.role=='EXAMINER'){
            this.router.navigate(['/examiner-dashboard']);
          }
          else if (user.role=='STUDENT'){
            this.router.navigate(['/student-dashboard']);
          }
        },

        error: (error) => {

          this.isLoading = false;

          localStorage.removeItem('access_token');
          localStorage.removeItem('refresh_token');

          console.error('Profile loading failed:', error);
          this.errorMessage = 'Unable to load user profile.';
        }

      });

    },

    error: (error) => {

      this.isLoading = false;

      console.error('Login failed:', error);

      this.errorMessage =
      error.error?.detail || 'Invalid username or password';
    }
  });
}
}
