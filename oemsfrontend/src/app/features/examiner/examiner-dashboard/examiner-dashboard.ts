import { Component } from '@angular/core';
import { ExamManagement } from '../../admin/exam-management/exam-management';
import { QuestionManagement } from '../../admin/question-management/question-management';

@Component({
  selector: 'app-examiner-dashboard',
  standalone: true,
  imports: [ExamManagement, QuestionManagement],
  styleUrl: './examiner-dashboard.css',
  templateUrl: './examiner-dashboard.html',
})
export class ExaminerDashboard {}