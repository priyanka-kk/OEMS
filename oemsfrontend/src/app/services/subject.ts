import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpHeaders, HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';

export interface Subject {
  id: number;
  subject_name: string;
  description: string;
  created_at: string;
  created_by: number | null;
}

@Injectable({
  providedIn: 'root'
})
export class SubjectService {
  private http = inject(HttpClient);
  private apiUrl = 'http://127.0.0.1:8000/api/subjects/';

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');

    if (!token) {
      throw new Error('Access token not found. Please log in again.');
    }

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  getSubjects(): Observable<Subject[]> {
    try {
      return this.http.get<Subject[]>(
        this.apiUrl,
        { headers: this.getHeaders() }
      ).pipe(
        catchError((error: HttpErrorResponse) => {
          let message = 'Unable to load subjects.';

          if (error.status === 401) message = 'Session expired. Please log in again.';
          else if (error.status === 403) message = 'You cannot access subjects.';
          else if (error.status >= 500) message = 'Server error while loading subjects.';

          console.error('Subject API error:', error);
          return throwError(() => new Error(message));
        })
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error ? error : new Error('Unable to load subjects.')
      );
    }
  }
}
