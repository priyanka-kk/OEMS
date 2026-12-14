import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExamManagement } from '../../admin/exam-management/exam-management';
import { QuestionManagement } from '../../admin/question-management/question-management';
import { ExamService, ExamResult,ExamPerformance } from '../../../services/exam';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-examiner-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    ExamManagement,
    QuestionManagement
  ],
  styleUrl: './examiner-dashboard.css',
  templateUrl: './examiner-dashboard.html',
})
export class ExaminerDashboard implements OnInit {

  private examService = inject(ExamService);
  private cdr = inject(ChangeDetectorRef);

  examinerResults: ExamResult[] = [];
  isResultsLoading = false;
  resultsError = '';

  examPerformance: ExamPerformance[] = [];
  isPerformanceLoading = false;
  performanceError = '';

  ngOnInit(): void {
    this.loadExaminerResults();
    this.loadExamPerformance();
  }

  loadExaminerResults(): void {

    this.isResultsLoading = true;
    this.resultsError = '';

    this.examService.getExaminerResults()
      .pipe(
        finalize(() => {
          this.isResultsLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: (results) => {
          this.examinerResults = results;
        },

        error: (error: Error) => {
          console.error('Failed to load examiner results:', error);
          this.resultsError =
            error.message || 'Unable to load examination results.';
        }

      });
  }

  loadExamPerformance(): void {

    this.isPerformanceLoading = true;
    this.performanceError = '';

    this.examService.getExaminerExamPerformance()
      .pipe(
        finalize(() => {
          this.isPerformanceLoading = false;
          this.cdr.detectChanges();
        })
      )
      .subscribe({

        next: (performance) => {
          console.log('Exam performance received:', performance);
          this.examPerformance = performance;
        },

      error: (error: Error) => {
        console.error('Failed to load exam performance:', error);

        this.performanceError =
          error.message || 'Unable to load exam performance.';
      }

    });
}

    get totalAttempts(): number {
    return this.examinerResults.length;
  }

  get totalExamsWithResults(): number {
    return new Set(
      this.examinerResults.map(result => result.exam_title)
    ).size;
  }

  get totalPassed(): number {
    return this.examinerResults.filter(
      result => result.is_passed
    ).length;
  }

  get totalFailed(): number {
    return this.examinerResults.filter(
      result => !result.is_passed
    ).length;
  }

  get averagePercentage(): number {
    if (this.examinerResults.length === 0) {
      return 0;
    }

    const total = this.examinerResults.reduce(
      (sum, result) => sum + Number(result.percentage),
      0
    );

    return Number(
      (total / this.examinerResults.length).toFixed(2)
    );
  }
}