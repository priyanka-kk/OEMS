
import { Injectable, inject } from '@angular/core';
import {
  HttpClient,
  HttpHeaders,
  HttpErrorResponse
} from '@angular/common/http';

import {
  Observable,
  catchError,
  throwError
} from 'rxjs';

export interface User {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  role: 'ADMIN' | 'EXAMINER' | 'STUDENT';
  is_active: boolean;
}

export interface CreateUser {
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  password: string;
  role: 'ADMIN' | 'EXAMINER' | 'STUDENT';
}

export interface UpdateUser {
  username?: string;
  email?: string;
  first_name?: string;
  last_name?: string;
  password?: string;
  role?: 'ADMIN' | 'EXAMINER' | 'STUDENT';
}

@Injectable({
  providedIn: 'root'
})
export class UserService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/users/';

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');
    if (!token){
      throw new Error('Access token not found.Please login again');
      
    }

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  // Common HTTP error handler
  private handleError(error: HttpErrorResponse) {

    let message = 'An unexpected error occurred.';

    if (error.status === 0) {
      message = 'Cannot connect to the server.';
    }
    else if (error.status === 400) {
      message = 'Invalid input. Please check the submitted details.';
    }
    else if (error.status === 401) {
      message = 'Session expired. Please log in again.';
    }
    else if (error.status === 403) {
      message = 'You do not have permission to perform this action.';
    }
    else if (error.status === 404) {
      message = 'The requested user was not found.';
    }
    else if (error.status >= 500) {
      message = 'Server error. Please try again later.';
    }

    console.error('User API error:', error);

    return throwError(() => new Error(message));
  }

  // Get all users
  getUsers(): Observable<User[]> {
  try {
    return this.http.get<User[]>(
      this.apiUrl,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to load users.')
    );
  }
}

  // Create user
  createUser(userData: CreateUser): Observable<User> {
    try {
      return this.http.post<User>(
        this.apiUrl,
        userData,
        { headers: this.getHeaders() }
      ).pipe(
        catchError(error => this.handleError(error))
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error
          ? error
          : new Error('Unable to create user.')
      );
    }
  }

  // Update user
  updateUser(id: number, userData: UpdateUser): Observable<User> {
    try {
      return this.http.patch<User>(
        `${this.apiUrl}${id}/`,
        userData,
        { headers: this.getHeaders() }
      ).pipe(
        catchError(error => this.handleError(error))
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error
          ? error
          : new Error('Unable to update user.')
      );
    }
  }

  // Delete user
  deleteUser(id: number): Observable<void> {
    try {
      return this.http.delete<void>(
      `${this.apiUrl}${id}/`,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to delete user.')
    );
  }
}
}
