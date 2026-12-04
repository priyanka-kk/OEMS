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

import { HttpResponse } from '@angular/common/http';

export interface Option {
  id?: number;
  question?: number;
  option_text: string;
  is_correct: boolean;
}

export interface Question {
  id: number;
  subject: number;
  question_text: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  options: Option[];
  created_at: string;
}

export interface CreateQuestion {
  subject: number;
  question_text: string;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  options: Option[];
}

export interface UpdateQuestion {
  subject?: number;
  question_text?: string;
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD';
  options?: Option[];
}

@Injectable({
  providedIn: 'root'
})
export class QuestionService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/questions/';

  private getHeaders(): HttpHeaders {
    const token = localStorage.getItem('access_token');

    if (!token) {
      throw new Error('Access token not found. Please log in again.');
    }

    return new HttpHeaders({
      Authorization: `Bearer ${token}`
    });
  }

  private handleError(error: HttpErrorResponse) {
    let message = 'An unexpected error occurred.';

    if (error.status === 0) {
      message = 'Cannot connect to the server.';
    } else if (error.status === 400) {
      message = 'Invalid question details. Please check your input.';
    } else if (error.status === 401) {
      message = 'Session expired. Please log in again.';
    } else if (error.status === 403) {
      message = 'You do not have permission to manage questions.';
    } else if (error.status === 404) {
      message = 'Requested question not found.';
    } else if (error.status >= 500) {
      message = 'Server error. Please try again later.';
    }

    console.error('Question API error:', error);

    return throwError(() => new Error(message));
  }

  //get the list of questions
  getQuestions(): Observable<Question[]> {
    try {
      return this.http.get<Question[]>(
        this.apiUrl,
        { headers: this.getHeaders() }
      ).pipe(
        catchError(error => this.handleError(error))
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error
          ? error
          : new Error('Unable to load questions.')
      );
    }
  }

  //create a question
  createQuestion(data: CreateQuestion): Observable<Question> {
    try {
      return this.http.post<Question>(
        this.apiUrl,
        data,
        { headers: this.getHeaders() }
      ).pipe(
        catchError(error => this.handleError(error))
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error
          ? error
          : new Error('Unable to create question.')
      );
    }
  }

  //update the question
  updateQuestion(
  id: number,
  data: UpdateQuestion
): Observable<Question> {

  try {
    return this.http.patch<Question>(
      `${this.apiUrl}${id}/`,
      data,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to update question.')
    );
  }
}

//delete the question
deleteQuestion(id: number) {
  try {
    return this.http.delete<void>(
      `${this.apiUrl}${id}/`,
      { headers: this.getHeaders() }
    ).pipe(
      catchError((error: HttpErrorResponse) => {
        console.error('Delete question API error:', error);
        return throwError(() => new Error(
          error.error?.detail || 'Unable to delete question. Please try again.'
        ));
      })
    );
  } catch (error) {
    console.error('Unexpected delete question error:', error);
    return throwError(() => new Error('Unable to delete question.'));
  }
}
}
