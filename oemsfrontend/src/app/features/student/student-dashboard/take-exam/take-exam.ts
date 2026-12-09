import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { ExamService, ExamQuestion } from '../../../../services/exam';

@Component({
  selector: 'app-take-exam',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './take-exam.html',
  styleUrl: './take-exam.css'
})
export class TakeExam implements OnInit {
  private route = inject(ActivatedRoute);
  private examService:ExamService = inject(ExamService);

  attemptId = 0;
  questions: ExamQuestion[] = [];
  selectedOptions: Record<number, number> = {};
  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    const attemptId = Number(this.route.snapshot.paramMap.get('attemptId'));

    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      this.errorMessage = 'Invalid exam attempt ID.';
      return;
    }

    this.attemptId = attemptId;
    this.loadQuestions();
  }

  loadQuestions(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.examService.getAttemptQuestions(this.attemptId).subscribe({
      next: (questions: ExamQuestion[]) => {
        this.questions = questions;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.message || 'Unable to load exam questions.';
        this.isLoading = false;
      }
    });
  }

  selectOption(questionId: number, optionId: number): void {
    this.selectedOptions[questionId] = optionId;
  }
}