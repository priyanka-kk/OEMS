import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserManagement } from '../user-management/user-management';
import { ExamManagement } from '../exam-management/exam-management';
import { QuestionManagement } from '../question-management/question-management';
import { ExamService, AdminReport,AdminExamPerformance,AdminStudentPerformance,AdminStudentPerformanceHistory} from '../../../services/exam';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    UserManagement,
    ExamManagement,
    QuestionManagement
  ],
  styleUrl: './admin-dashboard.css',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard implements OnInit {

  private examService = inject(ExamService);
  private cdr = inject(ChangeDetectorRef);

  adminReport: AdminReport | null = null;
  isLoading = false;
  errorMessage = '';

  examPerformance: AdminExamPerformance[] = [];
  isPerformanceLoading = false;
  performanceError = '';

  studentPerformance: AdminStudentPerformance[] = [];
  isStudentPerformanceLoading = false;
  studentPerformanceError = '';

  // Selected student history
  selectedStudentHistory: AdminStudentPerformanceHistory | null = null;

  selectedStudentId: number | null = null;

  isStudentHistoryLoading = false;
  studentHistoryError = '';

  ngOnInit(): void {
    this.loadAdminReports();
    this.loadAdminExamPerformance();
    this.loadAdminStudentPerformance();
  }

  loadAdminReports(): void {

    this.isLoading = true;
    this.errorMessage = '';

    this.examService.getAdminReports()
      .pipe(
        finalize(() => {
          this.isLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: (report) => {
          console.log('Admin reports received:', report);
          this.adminReport = report;
        },

        error: (error: Error) => {
          console.error('Failed to load admin reports:', error);
          this.errorMessage =
            error.message || 'Unable to load admin reports.';
        }

      });
  }

  loadAdminExamPerformance(): void {
    this.isPerformanceLoading = true;
    this.performanceError = '';

    this.examService.getAdminExamPerformance()

    .pipe(
      finalize(() => {
        this.isPerformanceLoading = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({

      next: (performance) => {
        console.log('Admin exam performance:', performance);
        this.examPerformance = performance;
      },

      error: (error: Error) => {
        console.error('Failed to load admin exam performance:', error);

        this.performanceError =
          error.message || 'Unable to load exam performance.';
      }

    });
}

loadAdminStudentPerformance(): void {

  this.isStudentPerformanceLoading = true;
  this.studentPerformanceError = '';

  try {
    this.examService.getAdminStudentPerformance()
      .pipe(
        finalize(() => {
          this.isStudentPerformanceLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({
        next: (performance) => {
          console.log('Admin student performance:', performance);
          this.studentPerformance = performance;
        },
        error: (error: Error) => {
          console.error('Failed to load student performance:', error);
          this.studentPerformanceError =
            error.message || 'Unable to load student performance.';
        }
      });

  } catch (error) {
    console.error('Unexpected error loading student performance:', error);
    this.studentPerformanceError = 'An unexpected error occurred.';
    this.isStudentPerformanceLoading = false;
  }
}

loadStudentPerformanceHistory(studentId: number): void {

  this.isStudentHistoryLoading = true;
  this.selectedStudentId = studentId;
  this.studentHistoryError = '';
  this.selectedStudentHistory = null;

  try {
    this.examService.getAdminStudentPerformanceHistory(studentId)
      .pipe(
        finalize(() => {
          this.isStudentHistoryLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: (history) => {
          console.log('Student performance history:', history);
          this.selectedStudentHistory = history;
        },

        error: (error: Error) => {
          console.error('Failed to load student history:', error);

          this.studentHistoryError =
            error.message || 'Unable to load student history.';
        }

      });

  } catch (error) {

    console.error('Unexpected error:', error);

    this.studentHistoryError =
      'An unexpected error occurred while loading student history.';

    this.isStudentHistoryLoading = false;
  }
}

closeStudentHistory(): void {
  this.selectedStudentHistory = null;
  this.studentHistoryError = '';
}
}