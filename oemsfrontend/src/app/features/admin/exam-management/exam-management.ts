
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

    if (
      !values.start_time ||
      !values.end_time ||
      new Date(values.end_time) <= new Date(values.start_time)
    ) {
      this.errorMessage = 'End time must be later than start time.';
      return;
    }

    const examData: CreateExam = {
      title: values.title!,
      subject: values.subject!,
      description: values.description || '',
      duration: values.duration!,
      start_time: new Date(values.start_time).toISOString(),
      end_time: new Date(values.end_time).toISOString(),
      is_published: values.is_published ?? false
    };

    this.isSaving = true;

    try {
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
    } catch (error) {
      this.errorMessage = 'Unable to create exam.';
      this.isSaving = false;
      console.error(error);
      this.cdr.markForCheck();
    }
  }

  resetForm(): void {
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
}
