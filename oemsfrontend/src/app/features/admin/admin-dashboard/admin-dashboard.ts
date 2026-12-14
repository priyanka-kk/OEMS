import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserManagement } from '../user-management/user-management';
import { ExamManagement } from '../exam-management/exam-management';
import { QuestionManagement } from '../question-management/question-management';
import { ExamService, AdminReport } from '../../../services/exam';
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

  ngOnInit(): void {
    this.loadAdminReports();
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
}