import { Component, OnInit, inject,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExamService, Exam,Attempt } from '../../../services/exam';
import { finalize } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-student-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './student-dashboard.html',
  styleUrl: './student-dashboard.css',
})
export class StudentDashboard implements OnInit {
  private examService = inject(ExamService);
  private cdr = inject(ChangeDetectorRef);
  private router=inject(Router)

  exams: Exam[] = [];
  isLoading = false;
  errorMessage = '';

  startingExamId: number | null = null;
  activeAttempt: Attempt | null = null;
  startError = '';
  startMessage = '';

  ngOnInit(): void {
    this.loadExams();
  }

  loadExams(): void {
    this.examService.getStudentExams().subscribe({

    next: (exams) => {
    console.log('Student exams received:', exams);
    this.exams = exams;
    this.isLoading = false;
    console.log('Exam count in component:', this.exams.length);
    this.cdr.detectChanges()
  },
  error: (error: Error) => {
    console.error('Failed to load student exams:', error);
    this.errorMessage = error.message || 'Unable to load exams.';
    this.isLoading = false;
  }
});
}

isExamAvailable(exam: Exam): boolean {
  const now = Date.now();
  const startTime = new Date(exam.start_time).getTime();
  const endTime = new Date(exam.end_time).getTime();

  return exam.is_published && now >= startTime && now <= endTime;
}

startExam(exam: Exam): void {
  this.startingExamId = exam.id;
  this.startError = '';
  this.activeAttempt = null;

  this.examService.startExam(exam.id).subscribe({
    next: (attempt) => {
      this.router.navigate(['/take-exam', attempt.id]);
    },
    error: (error) => {
      this.startError = error.message || 'Could not start the exam.';
      this.startingExamId = null;
    }
  });
}
}