
import { Component, OnInit, inject, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormGroup,
  FormControl,
  Validators,
  ReactiveFormsModule
} from '@angular/forms';

import { ExamService, Exam,CreateExam,UpdateExam} from '../../../services/exam';
import { SubjectService, Subject } from '../../../services/subject';


@Component({
  selector: 'app-exam-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './exam-management.html',
  styleUrl: './exam-management.css'
})
export class ExamManagement implements OnInit {

  private examService = inject(ExamService);
  private subjectService = inject(SubjectService);
  private cdr = inject(ChangeDetectorRef);

  exams: Exam[] = [];
  subjects: Subject[] = [];
  editingExamId: number | null = null;

  isLoading = false;
  isSaving = false;

  errorMessage = '';
  successMessage = '';

  examForm = new FormGroup({
    title: new FormControl('', Validators.required),
    subject: new FormControl<number | null>(null, Validators.required),
    description: new FormControl(''),
    duration: new FormControl(60, [
      Validators.required,
      Validators.min(1)
    ]),
    start_time: new FormControl('', Validators.required),
    end_time: new FormControl('', Validators.required),
    is_published: new FormControl(false)
  });

  ngOnInit(): void {
    this.loadSubjects();
    this.loadExams();
  }

  loadSubjects(): void {
    this.subjectService.getSubjects().subscribe({
      next: (data) => {
        this.subjects = data;
        this.cdr.markForCheck();
      },
      error: (error: Error) => {
        this.errorMessage = error.message;
        this.cdr.markForCheck();
      }
    });
  }

  loadExams(): void {
    this.isLoading = true;

    this.examService.getExams().subscribe({
      next: (data) => {
        this.exams = data;
        this.isLoading = false;
        this.cdr.markForCheck();
      },
      error: (error: Error) => {
        this.errorMessage = error.message;
        this.isLoading = false;
        this.cdr.markForCheck();
      }
    });
  }

  saveExam(): void {
  this.errorMessage = '';
  this.successMessage = '';

  if (this.examForm.invalid) {
    this.examForm.markAllAsTouched();
    return;
  }

  const values = this.examForm.getRawValue();

  if (!values.start_time || !values.end_time) {
    this.errorMessage = 'Start time and end time are required.';
    return;
  }

  const startDate = new Date(values.start_time);
  const endDate = new Date(values.end_time);

  if (
    isNaN(startDate.getTime()) ||
    isNaN(endDate.getTime()) ||
    endDate <= startDate
  ) {
    this.errorMessage = 'End time must be later than start time.';
    return;
  }

  const examData: CreateExam = {
    title: values.title!,
    subject: values.subject!,
    description: values.description || '',
    duration: values.duration!,
    start_time: startDate.toISOString(),
    end_time: endDate.toISOString(),
    is_published: values.is_published ?? false
  };

  this.isSaving = true;

  if (this.editingExamId === null) {

    // CREATE EXAM
    this.examService.createExam(examData).subscribe({
      next: () => {
        this.successMessage = 'Exam created successfully!';
        this.isSaving = false;
        this.resetForm();
        this.loadExams();
        this.cdr.markForCheck();
      },
      error: (error: Error) => {
        this.errorMessage = error.message;
        this.isSaving = false;
        this.cdr.markForCheck();
      }
    });

  } else {

    // UPDATE EXAM
    const updateData: UpdateExam = examData;

    this.examService.updateExam(
      this.editingExamId,
      updateData
    ).subscribe({
      next: () => {
        this.successMessage = 'Exam updated successfully!';
        this.isSaving = false;
        this.resetForm();
        this.loadExams();
        this.cdr.markForCheck();
      },
      error: (error: Error) => {
        console.error('Exam update failed:', error);
        this.errorMessage = error.message;
        this.isSaving = false;
        this.cdr.markForCheck();
      }
    });
  }
}
  editExam(exam: Exam): void {
  this.errorMessage = '';
  this.successMessage = '';

  this.editingExamId = exam.id;

  this.examForm.reset({
    title: exam.title,
    subject: exam.subject,
    description: exam.description,
    duration: exam.duration,
    start_time: this.toLocalDateTime(exam.start_time),
    end_time: this.toLocalDateTime(exam.end_time),
    is_published: exam.is_published
  });
}

  toLocalDateTime(dateTime: string): string {
    try {
      const date = new Date(dateTime);

    if (isNaN(date.getTime())) {
      throw new Error('Invalid date/time value.');
    }

    const offset = date.getTimezoneOffset() * 60000;

    return new Date(date.getTime() - offset)
      .toISOString()
      .slice(0, 16);

    } catch (error) {
    console.error('Date conversion failed:', error);
    return '';
  }
}


  deleteExam(exam: Exam): void {
  const confirmed = window.confirm(
    `Are you sure you want to delete the exam "${exam.title}"?`
  );

  if (!confirmed) {
    return;
  }

  this.errorMessage = '';
  this.successMessage = '';
  this.isSaving = true;

  try {
    this.examService.deleteExam(exam.id).subscribe({
      next: () => {
        this.successMessage =
          `Exam "${exam.title}" deleted successfully!`;

        this.isSaving = false;

        if (this.editingExamId === exam.id) {
          this.resetForm();
        }

        this.loadExams();
        this.cdr.markForCheck();
      },

      error: (error: Error) => {
        console.error('Exam deletion failed:', error);
        this.errorMessage = error.message;
        this.isSaving = false;
        this.cdr.markForCheck();
      }
    });
  } catch (error) {
    console.error('Unexpected deletion error:', error);
    this.errorMessage = 'Unable to delete exam.';
    this.isSaving = false;
    this.cdr.markForCheck();
  }
}

  resetForm(): void {
  this.editingExamId = null;

  this.examForm.reset({
    title: '',
    subject: null,
    description: '',
    duration: 60,
    start_time: '',
    end_time: '',
    is_published: false
  });
}

cancelEdit(): void {
  this.resetForm();
  this.errorMessage = '';
  this.successMessage = '';
}
}
