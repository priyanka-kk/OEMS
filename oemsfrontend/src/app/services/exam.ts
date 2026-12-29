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

export interface Exam {
  id: number;
  title: string;
  subject: number;
  subject_name: string;
  created_by: number;
  description: string;
  duration: number;
  start_time: string;
  end_time: string;
  is_published: boolean;
  created_at: string;
}

export interface AssignExamQuestion {
  exam: number;
  question: number;
  marks: number;
  question_order: number;
}

export interface CreateExam {
  title: string;
  subject: number;
  description: string;
  duration: number;
  start_time: string;
  end_time: string;
  is_published: boolean;
}

export interface UpdateExam {
  title?: string;
  subject?: number;
  description?: string;
  duration?: number;
  start_time?: string;
  end_time?: string;
  is_published?: boolean;
}

export interface Attempt {
  id: number;
  student: number;
  exam: number;
  exam_title: string;
  exam_duration: number;
  exam_end_time: string;
  started_at: string;
  submitted_at: string | null;
  status: string;
}


export interface ExamOption {
  id: number;
  option_text: string;
}

export interface ExamQuestion {
  id: number;
  subject: number;
  question_text: string;
  difficulty: string;
  options: ExamOption[];
}

export interface ExamResult {
  id: number;
  attempt: number;
  student_username?: string;
  exam_title: string;
  total_marks: number;
  obtained_marks: number;
  percentage: number;
  is_passed: boolean;
  generated_at: string;
}

export interface ExamPerformance {
  exam_id: number;
  exam_title: string;
  total_attempts: number;
  passed: number;
  failed: number;
  average_percentage: number | null;
}

export interface AdminReport {
  total_students: number;
  total_examiners: number;
  total_exams: number;
  total_attempts: number;
  total_passed: number;
  total_failed: number;
  average_percentage: number;
}

export interface AdminExamPerformance {
  exam_id: number;
  exam_title: string;
  examiner: string;
  total_attempts: number;
  passed: number;
  failed: number;
  average_percentage: number | null;
}

export interface AdminStudentPerformance {
  student_id: number;
  student_username: string;
  first_name: string;
  last_name: string;
  total_attempts: number;
  passed: number;
  failed: number;
  average_percentage: number | null;
}

export interface AdminStudentExamHistory {
  exam_id: number;
  exam_title: string;
  total_marks: number;
  obtained_marks: number;
  percentage: number;
  is_passed: boolean;
  generated_at: string;
  started_at: string;
  submitted_at: string | null;
}

export interface AdminStudentPerformanceHistory {
  student_id: number;
  student_username: string;
  student_name: string;
  total_completed_exams: number;
  exam_history: AdminStudentExamHistory[];
}

export interface ExamQuestionAssignment {
  id: number;
  exam: number;
  question: number;
  marks: number;
  question_order: number;
}



@Injectable({
  providedIn: 'root'
})
export class ExamService {

  private http = inject(HttpClient);

  private apiUrl = 'http://127.0.0.1:8000/api/exams/';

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
      message = 'Invalid exam details. Please check your input.';
    } else if (error.status === 401) {
      message = 'Session expired. Please log in again.';
    } else if (error.status === 403) {
      message = 'You do not have permission to manage exams.';
    } else if (error.status === 404) {
      message = 'Requested resource not found.';
    } else if (error.status >= 500) {
      message = 'Server error. Please try again later.';
    }

    console.error('Exam API error:', error);

    return throwError(() => new Error(message));
  }

  //view exams
  getExams(): Observable<Exam[]> {
    try {
      return this.http.get<Exam[]>(
        this.apiUrl,
        { headers: this.getHeaders() }
      ).pipe(
        catchError(error => this.handleError(error))
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error
          ? error
          : new Error('Unable to load exams.')
      );
    }
  }

  //create new exam
  createExam(examData: CreateExam): Observable<Exam> {
    try {
      return this.http.post<Exam>(
        this.apiUrl,
        examData,
        { headers: this.getHeaders() }
      ).pipe(
        catchError(error => this.handleError(error))
      );
    } catch (error) {
      return throwError(() =>
        error instanceof Error
          ? error
          : new Error('Unable to create exam.')
      );
    }
  }

  // Update existing exam
updateExam(id: number, examData: UpdateExam): Observable<Exam> {
  try {
    return this.http.patch<Exam>(
      `${this.apiUrl}${id}/`,
      examData,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to update exam.')
    );
  }
}

//delete the existing exam
deleteExam(id: number): Observable<void> {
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
        : new Error('Unable to delete exam.')
    );
  }
}

// Assign a question to an exam
assignQuestionToExam(
  data: AssignExamQuestion
): Observable<any> {

  try {

    return this.http.post(
      'http://127.0.0.1:8000/api/exam-questions/',
      data,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {

    console.error(
      'Unexpected question assignment error:',
      error
    );

    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to assign question to exam.')
    );

  }
}

  getExamQuestionAssignments(): Observable<ExamQuestionAssignment[]> {
  try {
    return this.http.get<ExamQuestionAssignment[]>(
      'http://127.0.0.1:8000/api/exam-questions/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    console.error('Loading exam question assignments failed:', error);

    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to load exam question assignments.')
    );
  }
}

//get registered exams for students
getStudentExams(): Observable<Exam[]> {
  try {
    return this.http.get<Exam[]>(
      'http://127.0.0.1:8000/api/student-exams/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to load available exams.')
    );
  }
}
//student start the exam
startExam(examId: number): Observable<Attempt> {
  try {
    return this.http.post<Attempt>(
      `http://127.0.0.1:8000/api/exams/${examId}/start/`,
      {},
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to start the exam.')
    );
  }
}

//get attempted questions
getAttemptQuestions(attemptId: number): Observable<ExamQuestion[]> {
  try {
    return this.http.get<ExamQuestion[]>(
      `http://127.0.0.1:8000/api/attempts/${attemptId}/questions/`,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to load exam questions.')
    );
  }
}

//save the answers
saveAnswer(
  attemptId: number,
  questionId: number,
  optionId: number
): Observable<any> {
  try {
    return this.http.post(
      'http://127.0.0.1:8000/api/answers/save/',
      {
        attempt: attemptId,
        question: questionId,
        selected_option: optionId
      },
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to save answer.')
    );
  }
}

//submit the exam
submitExam(attemptId: number): Observable<any> {
  try {
    return this.http.post(
      `http://127.0.0.1:8000/api/attempts/${attemptId}/submit/`,
      {},
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to submit exam.')
    );
  }
}

//get the result
getAttemptResult(attemptId: number): Observable<ExamResult> {
  try {
    return this.http.get<ExamResult>(
      `http://127.0.0.1:8000/api/attempts/${attemptId}/result/`,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve examination result.')
    );
  }
}

getStudentResults(): Observable<ExamResult[]> {
  try {
    return this.http.get<ExamResult[]>(
      'http://127.0.0.1:8000/api/student/results/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve student results.')
    );
  }
}

getExaminerResults(): Observable<ExamResult[]> {

  try {
    return this.http.get<ExamResult[]>(
      'http://127.0.0.1:8000/api/examiner/results/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve examiner results.')
    );
  }
}

getExaminerExamPerformance(): Observable<ExamPerformance[]> {
  try {
    return this.http.get<ExamPerformance[]>(
      'http://127.0.0.1:8000/api/examiner/exam-performance/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );
  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve exam performance.')
    );
  }
}

getAdminReports(): Observable<AdminReport> {

  try {
    return this.http.get<AdminReport>(
      'http://127.0.0.1:8000/api/admin/reports/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve admin reports.')
    );
  }
}

getAdminExamPerformance(): Observable<AdminExamPerformance[]> {

  try {
    return this.http.get<AdminExamPerformance[]>(
      'http://127.0.0.1:8000/api/admin/exam-performance/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve admin exam performance.')
    );
  }
}

getAdminStudentPerformance(): Observable<AdminStudentPerformance[]> {

  try {
    return this.http.get<AdminStudentPerformance[]>(
      'http://127.0.0.1:8000/api/admin/student-performance/',
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve student performance.')
    );
  }
}

getAdminStudentPerformanceHistory(
  studentId: number
): Observable<AdminStudentPerformanceHistory> {

  try {
    return this.http.get<AdminStudentPerformanceHistory>(
      `http://127.0.0.1:8000/api/admin/student-performance/${studentId}/history/`,
      { headers: this.getHeaders() }
    ).pipe(
      catchError(error => this.handleError(error))
    );

  } catch (error) {
    return throwError(() =>
      error instanceof Error
        ? error
        : new Error('Unable to retrieve student performance history.')
    );
  }
}

}
