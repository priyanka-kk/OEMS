import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';
import { ExamService, Exam, Attempt,ExamResult} from '../../../services/exam';
import { Router } from '@angular/router';
import { finalize,interval,Subscription} from 'rxjs';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.css'
})
export class StudentDashboard implements OnInit {

  private examService = inject(ExamService);
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  exams: Exam[] = [];

  isLoading = false;
  errorMessage = '';

  startingExamId: number | null = null;
  activeAttempt: Attempt | null = null;

  startError = '';
  startMessage = '';

  studentResults: ExamResult[] = [];
  isResultsLoading = false;
  resultsError = '';
  private timeSubscription?: Subscription;

  ngOnInit(): void {
    this.loadExams();
    this.loadStudentResults();
    this.timeSubscription=interval(10000).subscribe(()=>{
      this.cdr.detectChanges();
    });
  }

  ngOnDestroy(): void {
    this.timeSubscription?.unsubscribe();
  }

  loadExams(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.examService.getStudentExams()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (exams) => {
          console.log('Student exams received:', exams);
          this.exams = exams;
          console.log('Exam count:', this.exams.length);
        },

        error: (error: Error) => {
          console.error('Failed to load exams:', error);
          this.errorMessage =
            error.message || 'Unable to load exams.';
        }
      });
  }

  isExamAvailable(exam: Exam): boolean {
    const now = Date.now();

    const startTime = new Date(exam.start_time).getTime();
    const endTime = new Date(exam.end_time).getTime();

    return (
      exam.is_published &&
      now >= startTime &&
      now <= endTime
    );
  }

  startExam(exam: Exam): void {
  if (!exam || !exam.id) {
    this.startError = 'Invalid exam information.';
    return;
  }

  if (this.startingExamId !== null) {
    return;
  }

  this.startingExamId = exam.id;
  this.startError = '';
  this.startMessage = '';

  this.examService.startExam(exam.id).subscribe({
    next: (response) => {
      console.log('Exam started:', response);

      if (response.id) {
        this.activeAttempt = response;
        this.startMessage = 'Exam started successfully.';

        this.router.navigate([
          '/take-exam',
          response.id],{
            state:{attempt:response}
          });
      } else {
        this.startError = 'Attempt ID is missing.';
      }

      this.startingExamId = null;
      this.cdr.detectChanges();
    },

    error: (error: Error) => {
      console.error('Failed to start exam:', error);

      this.startError =
        error.message || 'Unable to start examination.';

      this.startingExamId = null;
      this.cdr.detectChanges();
    }
  });
}

loadStudentResults(): void {
  this.isResultsLoading = true;
  this.resultsError = '';

  this.examService.getStudentResults()
    .pipe(
      finalize(() => {
        this.isResultsLoading = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({
      next: (results) => {
        console.log('Student results received:', results);
        this.studentResults = results;
      },

      error: (error: Error) => {
        console.error('Failed to load student results:', error);

        this.resultsError =
          error.message || 'Unable to load examination results.';
      }
    });
}

viewResult(attemptId: number): void {
  if (!attemptId || attemptId <= 0) {
    this.resultsError = 'Invalid attempt ID.';
    return;
  }

  this.router.navigate(['/exam-result', attemptId]);
}
}