import { Component, OnInit, inject,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { ExamService, ExamResult } from '../../../../services/exam';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-exam-result',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './exam-result.html',
  styleUrl: './exam-result.css'
})
export class ExamResultComponent implements OnInit {

  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private examService = inject(ExamService);
  private cdr = inject(ChangeDetectorRef);

  result: ExamResult | null = null;
  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    const attemptId = Number(
      this.route.snapshot.paramMap.get('attemptId')
    );

    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      this.errorMessage = 'Invalid attempt ID.';
      return;
    }

    this.loadResult(attemptId);
  }

  loadResult(attemptId: number): void {
  this.isLoading = true;
  this.errorMessage = '';

  console.log('Loading result for attempt:', attemptId);

  this.examService.getAttemptResult(attemptId)
    .pipe(
      finalize(() => {
        this.isLoading = false;
        this.cdr.detectChanges();
      })
    )
    .subscribe({
      next: (response) => {
        console.log('Result received:', response);
        this.result = response;
      },

      error: (error: Error) => {
        console.error('Result loading failed:', error);
        this.errorMessage =
          error.message || 'Unable to load examination result.';
      }
    });
}

  goToDashboard(): void {
    this.router.navigate(['/student-dashboard']);
  }
}