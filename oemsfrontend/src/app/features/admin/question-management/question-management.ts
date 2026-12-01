import {
  Component,
  OnInit,
  inject,
  ChangeDetectorRef
} from '@angular/core';

import { CommonModule } from '@angular/common';

import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import {
  QuestionService,
  Question,
  CreateQuestion,
  UpdateQuestion
} from '../../../services/question';

import {
  SubjectService,
  Subject
} from '../../../services/subject';

@Component({
  selector: 'app-question-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './question-management.html',
  styleUrl: './question-management.css'
})
export class QuestionManagement implements OnInit {

  private questionService = inject(QuestionService);
  private subjectService = inject(SubjectService);
  private cdr = inject(ChangeDetectorRef);

  questions: Question[] = [];
  subjects: Subject[] = [];
  editingQuestionId: number | null = null;

  isLoading = false;
  isSaving = false;

  errorMessage = '';
  successMessage = '';

  questionForm = new FormGroup({
    subject: new FormControl<number | null>(
      null,
      Validators.required
    ),

    question_text: new FormControl(
      '',
      Validators.required
    ),

    difficulty: new FormControl<'EASY' | 'MEDIUM' | 'HARD'>(
      'EASY',
      Validators.required
    ),

    option1: new FormControl('', Validators.required),
    option2: new FormControl('', Validators.required),
    option3: new FormControl('', Validators.required),
    option4: new FormControl('', Validators.required),

    correctOption: new FormControl<number>(
      0,
      Validators.required
    )
  });

  ngOnInit(): void {
    this.loadSubjects();
    this.loadQuestions();
  }

  loadSubjects(): void {
    try {
      this.subjectService.getSubjects().subscribe({

        next: (data) => {
          this.subjects = data;
          this.cdr.markForCheck();
        },

        error: (error: Error) => {
          console.error('Loading subjects failed:', error);
          this.errorMessage = error.message;
          this.cdr.markForCheck();
        }

      });
    } catch (error) {
      console.error('Unexpected subject loading error:', error);
      this.errorMessage = 'Unable to load subjects.';
      this.cdr.markForCheck();
    }
  }

  loadQuestions(): void {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      this.questionService.getQuestions().subscribe({

        next: (data) => {
          this.questions = data;
          this.isLoading = false;
          this.cdr.markForCheck();

          console.log('Questions loaded:', data.length);
        },

        error: (error: Error) => {
          console.error('Loading questions failed:', error);
          this.errorMessage = error.message;
          this.isLoading = false;
          this.cdr.markForCheck();
        }

      });
    } catch (error) {
      console.error('Unexpected question loading error:', error);
      this.errorMessage = 'Unable to load questions.';
      this.isLoading = false;
      this.cdr.markForCheck();
    }
  }

  saveQuestion(): void {

    this.errorMessage = '';
    this.successMessage = '';

    if (this.questionForm.invalid) {
      this.questionForm.markAllAsTouched();
      this.errorMessage = 'Please complete all question fields.';
      return;
    }

    const formValue = this.questionForm.getRawValue();

    if (
      formValue.subject === null ||
      !formValue.question_text?.trim() ||
      !formValue.option1?.trim() ||
      !formValue.option2?.trim() ||
      !formValue.option3?.trim() ||
      !formValue.option4?.trim()
    ) {
      this.errorMessage = 'Please enter all required details.';
      return;
    }

    const questionData: CreateQuestion = {
      subject: formValue.subject,
      question_text: formValue.question_text.trim(),
      difficulty: formValue.difficulty ?? 'EASY',

      options: [
        {
          option_text: formValue.option1.trim(),
          is_correct: formValue.correctOption === 0
        },
        {
          option_text: formValue.option2.trim(),
          is_correct: formValue.correctOption === 1
        },
        {
          option_text: formValue.option3.trim(),
          is_correct: formValue.correctOption === 2
        },
        {
          option_text: formValue.option4.trim(),
          is_correct: formValue.correctOption === 3
        }
      ]
    };

    this.isSaving = true;

    try {
      this.questionService.createQuestion(questionData).subscribe({

        next: (data) => {
          console.log('Question created:', data);

          this.successMessage = 'Question created successfully!';

          this.isSaving = false;
          this.resetForm();
          this.loadQuestions();

          this.cdr.markForCheck();
        },

        error: (error: Error) => {
          console.error('Question creation failed:', error);

          this.errorMessage = error.message;
          this.isSaving = false;

          this.cdr.markForCheck();
        }

      });
    } catch (error) {
      console.error('Unexpected question creation error:', error);

      this.errorMessage = 'Unable to create question.';
      this.isSaving = false;

      this.cdr.markForCheck();
    }
  }

  resetForm(): void {
    this.questionForm.reset({
      subject: null,
      question_text: '',
      difficulty: 'EASY',
      option1: '',
      option2: '',
      option3: '',
      option4: '',
      correctOption: 0
    });
  }
}
