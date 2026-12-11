import { Component, OnInit, inject,ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute,Router } from '@angular/router';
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
  private cdr = inject(ChangeDetectorRef);
  private router = inject(Router);

  attemptId = 0;
  questions: ExamQuestion[] = [];
  selectedOptions: Record<number, number> = {};
  isLoading = false;
  errorMessage = '';
  savingQuestionId: number | null = null;
  saveMessage = '';
  isSubmitting = false;
  submitError = '';

  ngOnInit(): void {
    const attemptId = Number(this.route.snapshot.paramMap.get('attemptId'));

    if (!Number.isInteger(attemptId) || attemptId <= 0) {
      this.errorMessage = 'Invalid exam attempt ID.';
      return;
    }

    this.attemptId = attemptId;
    this.loadQuestions();
  }

  //get the questions
  loadQuestions(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.examService.getAttemptQuestions(this.attemptId).subscribe({
      next: (questions: ExamQuestion[]) => {
        console.log('Questions received:', questions);

        this.questions = questions;
        this.isLoading = false;

        this.cdr.detectChanges();
      },
      error: (error) => {
        console.error('Question loading error:', error);

        this.errorMessage = error.message || 'Unable to load exam questions.';
        this.isLoading = false;

        this.cdr.detectChanges();
      }
    });
  }

  selectOption(questionId: number, optionId: number): void {
    this.selectedOptions[questionId] = optionId;

    this.examService.saveAnswer(
      this.attemptId,
      questionId,
      optionId
    ).subscribe({
      next: (response) => {
        console.log('Answer automatically saved:', response);
      },
      error: (error: Error) => {
        console.error('Answer saving failed:', error);
        this.submitError =
          error.message || 'Unable to save your answer.';
      }
    });
  }
    

  //save the answers
  saveAnswer(questionId: number): void {
  const optionId = this.selectedOptions[questionId];

  if (!optionId) {
    this.saveMessage = 'Please select an answer first.';
    return;
  }

  this.savingQuestionId = questionId;
  this.saveMessage = '';

  this.examService.saveAnswer(
    this.attemptId,
    questionId,
    optionId
  ).subscribe({
    next: (response) => {
      console.log('Answer saved:', response);
      this.saveMessage = 'Answer saved successfully.';
      this.savingQuestionId = null;
    },
    error: (error) => {
      console.error('Save answer failed:', error);
      this.saveMessage = error.message || 'Unable to save answer.';
      this.savingQuestionId = null;
    }
  });
}

//submit the exam
submitExam(): void {

  if (this.isSubmitting) {
    return;
  }

  const unanswered = this.questions.filter(
    question => !this.selectedOptions[question.id]
  );

  if (unanswered.length > 0) {
    this.submitError =
      `You have ${unanswered.length} unanswered question(s).`;
    return;
  }

  const confirmed = window.confirm(
    'Are you sure you want to submit your exam?'
  );

  if (!confirmed) {
    return;
  }

  this.isSubmitting = true;
  this.submitError = '';

  this.examService.submitExam(this.attemptId).subscribe({

    next: (result) => {

      console.log('Exam submitted:', result);

      this.isSubmitting = false;

      this.router.navigate([
        '/exam-result',
        this.attemptId
      ]);

    },

    error: (error) => {

      console.error('Exam submission failed:', error);

      this.submitError =
        error.message || 'Unable to submit exam.';

      this.isSubmitting = false;

    }

  });

}
}