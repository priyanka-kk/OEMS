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
  ReactiveFormsModule,
  FormsModule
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

import { 
  ExamService,
  Exam,
  AssignExamQuestion,
  ExamQuestionAssignment} from '../../../services/exam';

@Component({
  selector: 'app-question-management',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule,FormsModule],
  templateUrl: './question-management.html',
  styleUrl: './question-management.css'
})
export class QuestionManagement implements OnInit {

  private questionService = inject(QuestionService);
  private subjectService = inject(SubjectService);
  private examService = inject(ExamService);
  private cdr = inject(ChangeDetectorRef);


  questions: Question[] = [];
  subjects: Subject[] = [];
  editingQuestionId: number | null = null;

  exams: Exam[] = [];
  selectedExamId: number | null = null;
  filteredQuestions: Question[] = [];
  examQuestionAssignments: ExamQuestionAssignment[] = [];

  selectedQuestionIds: number[] = [];
  questionMarks: { [questionId: number]: number } = {};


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
    this.loadExams();
    this.loadExamQuestionAssignments();
    
  }

  //subjects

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


  // Load exams
  loadExams(): void {
    try {
      this.examService.getExams().subscribe({

        next: (data) => {
          this.exams = data;
          this.cdr.markForCheck();

          console.log('Exams loaded:', data.length);
        },

        error: (error: Error) => {
          console.error('Loading exams failed:', error);
          this.errorMessage = error.message || 'Unable to load exams.';
          this.cdr.markForCheck();
        }

      });

    } catch (error) {
      console.error('Unexpected exam loading error:', error);
      this.errorMessage = 'Unable to load exams.';
      this.cdr.markForCheck();
    }
  }

  loadExamQuestionAssignments(): void {
    try {
      this.examService.getExamQuestionAssignments().subscribe({
        next: (data) => {
          this.examQuestionAssignments = data;
          console.log('Exam question assignments loaded:', data.length);
          this.cdr.markForCheck();
        },
        error: (error: Error) => {
          console.error('Loading exam question assignments failed:', error);
          this.errorMessage = error.message || 'Unable to load assignments.';
          this.cdr.markForCheck();
        }
      });
    } catch (error) {
      console.error('Unexpected assignment loading error:', error);
      this.errorMessage = 'Unable to load assignments.';
      this.cdr.markForCheck();
    }
  }


  // Handle exam selection
  
  onExamChange(): void {
    try {
      this.errorMessage = '';
      this.successMessage = '';

      if (this.selectedExamId === null) {
        this.filteredQuestions = [];
        return;
      }

      const selectedExam = this.exams.find(
        exam => exam.id === this.selectedExamId
      );

      if (!selectedExam) {
        this.errorMessage = 'Selected exam not found.';
        this.filteredQuestions = [];
        return;
      }

      // Filter questions using the exam subject
      const assignedQuestionIds = this.examQuestionAssignments
        .filter(assignment => assignment.exam === selectedExam.id)
        .map(assignment => assignment.question);

      this.filteredQuestions = this.questions.filter(
        question =>
          question.subject === selectedExam.subject &&
          !assignedQuestionIds.includes(question.id)
      );

      console.log(
        'Questions available for this exam:',
        this.filteredQuestions.length
      );

      this.cdr.markForCheck();

    } catch (error) {
      console.error('Question filtering failed:', error);
      this.errorMessage = 'Unable to filter questions.';
      this.filteredQuestions = [];
      this.cdr.markForCheck();
    }
  }


  // Select or deselect a question
  toggleQuestion(questionId: number, checked: boolean): void {
    try {
      if (checked) {
        if (!this.selectedQuestionIds.includes(questionId)) {
          this.selectedQuestionIds.push(questionId);
        }

      // Set default marks
      if (!this.questionMarks[questionId]) {
        this.questionMarks[questionId] = 5;
      }

      } else {
        this.selectedQuestionIds =
        this.selectedQuestionIds.filter(id => id !== questionId);
      }

      this.cdr.markForCheck();

    } catch (error) {
      console.error('Question selection failed:', error);
      this.errorMessage = 'Unable to select question.';
      this.cdr.markForCheck();
    }
  }


  // Update marks for a question
  updateQuestionMarks(questionId: number, value: string): void {
    try {
      const marks = Number(value);

      if (!Number.isFinite(marks) || marks < 1) {
        this.errorMessage = 'Marks must be at least 1.';
        return;
      }

      this.questionMarks[questionId] = marks;
      this.errorMessage = '';

      this.cdr.markForCheck();

    } catch (error) {
      console.error('Question marks update failed:', error);
      this.errorMessage = 'Unable to update question marks.';
      this.cdr.markForCheck();
    }
  }


  assignSelectedQuestions(): void {
    try {
      this.errorMessage = '';
      this.successMessage = '';

      if (this.selectedExamId === null) {
        this.errorMessage = 'Please select an exam.';
        return;
      }

      if (this.selectedQuestionIds.length === 0) {
        this.errorMessage = 'Please select at least one question.';
        return;
      }

      const selectedExam = this.exams.find(
        exam => exam.id === this.selectedExamId
      );

      if (!selectedExam) {
        this.errorMessage = 'Selected exam not found.';
        return;
      }

      // Validate selected questions
      for (const questionId of this.selectedQuestionIds) {
        const question = this.questions.find(
          item => item.id === questionId
        );

        if (!question || question.subject !== selectedExam.subject) {
          this.errorMessage = 'Invalid question selected.';
          return;
        }

        const marks = this.questionMarks[questionId] ?? 5;

        if (!Number.isFinite(marks) || marks < 1) {
          this.errorMessage = 'Marks must be at least 1.';
          return;
        }
      
      }
      
    
    
  
  // Submit selected questions to Django API
  let completedCount = 0;
  let failedCount = 0;

  this.isSaving = true;

  const selectedQuestionIds = [...this.selectedQuestionIds];

  selectedQuestionIds.forEach((questionId, index) => {

    const assignmentData: AssignExamQuestion = {
      exam: this.selectedExamId!,
      question: questionId,
      marks: this.questionMarks[questionId] ?? 5,
      question_order: index + 1
    };

    try {
      this.examService.assignQuestionToExam(assignmentData)
        .subscribe({

        next: () => {
          completedCount++;

            if (completedCount + failedCount === selectedQuestionIds.length) {
              this.isSaving = false;

              if (failedCount === 0) {
                this.successMessage =
                  'All selected questions assigned successfully!';

                this.selectedQuestionIds = [];
              } else {
                this.errorMessage =
                  `${completedCount} questions assigned. ${failedCount} failed.`;
              } 

              this.cdr.markForCheck();
            }
          },

        error: (error: Error) => {
          console.error('Question assignment failed:', error);
          failedCount++;

          if (completedCount + failedCount === selectedQuestionIds.length) {
            this.isSaving = false;
            this.errorMessage =
              `${completedCount} questions assigned. ${failedCount} failed.`;

            this.cdr.markForCheck();
          }
        }

      });

    } catch (error) {
        console.error('Unexpected assignment error:', error);
        failedCount++;

        if (completedCount + failedCount === selectedQuestionIds.length) {
          this.isSaving = false;
          this.errorMessage =
            `${completedCount} questions assigned. ${failedCount} failed.`;

          this.cdr.markForCheck();
        }
      }

    });
  } catch (error) {
    console.error(
      'Question assignment validation failed:',
        error
    );

    this.errorMessage = 'Unable to prepare question assignment.';
    this.cdr.markForCheck();
  }
}

 




  //questions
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

  //edit question

editQuestion(question: Question): void {
  try {
    this.errorMessage = '';
    this.successMessage = '';

    this.editingQuestionId = question.id;

    this.questionForm.patchValue({
      subject: question.subject,
      question_text: question.question_text,
      difficulty: question.difficulty,

      option1: question.options[0]?.option_text ?? '',
      option2: question.options[1]?.option_text ?? '',
      option3: question.options[2]?.option_text ?? '',
      option4: question.options[3]?.option_text ?? '',

      correctOption: question.options.findIndex(
        option => option.is_correct
      )
    });

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });

    this.cdr.markForCheck();

  } catch (error) {
    console.error('Unable to load question for editing:', error);
    this.errorMessage = 'Unable to load question details.';
    this.cdr.markForCheck();
  }
}
getSubjectName(subjectId: number): string {
  const subject = this.subjects.find(item => item.id === subjectId);
  return subject ? subject.subject_name: `Subject ${subjectId}`;
}

  deleteQuestion(question: Question): void {
    const confirmed = window.confirm(
    `Are you sure you want to delete this question?\n\n"${question.question_text}"`
    );

    if (!confirmed) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    try {
      this.questionService.deleteQuestion(question.id).subscribe({
      next: () => {
        this.questions = this.questions.filter(
          item => item.id !== question.id
        );

        this.successMessage = 'Question deleted successfully!';
        this.cdr.markForCheck();
      },

      error: (error: Error) => {
        console.error('Question deletion failed:', error);
        this.errorMessage = error.message || 'Unable to delete question.';
        this.cdr.markForCheck();
      }
    });
  } catch (error) {
    console.error('Unexpected question deletion error:', error);
    this.errorMessage = 'Unable to delete question.';
    this.cdr.markForCheck();
  }
}
  
  // save question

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
      const request = this.editingQuestionId === null
        ? this.questionService.createQuestion(questionData)
        : this.questionService.updateQuestion(
            this.editingQuestionId,
            questionData
           );

      request.subscribe({
        next: () => {
          this.successMessage = this.editingQuestionId === null
            ? 'Question created successfully!'
            : 'Question updated successfully!';

          this.isSaving = false;
          this.resetForm();
          this.loadQuestions();
          this.cdr.markForCheck();
         },

         error: (error: Error) => {
           console.error('Question save failed:', error);
           this.errorMessage = error.message;
           this.isSaving = false;
           this.cdr.markForCheck();
        }
      });

    } catch (error) {
    console.error('Unexpected question save error:', error);
    this.errorMessage = 'Unable to save question.';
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

  this.errorMessage = '';
  this.successMessage = '';
}
}
