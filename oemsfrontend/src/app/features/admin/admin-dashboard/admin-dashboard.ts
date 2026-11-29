import { Component } from '@angular/core';
import { UserManagement } from '../user-management/user-management';
import {ExamManagement} from '../exam-management/exam-management';

@Component({
  
  selector: 'app-admin-dashboard',
  standalone:true,
  imports: [UserManagement,ExamManagement],
  styleUrl: './admin-dashboard.css',
  templateUrl: './admin-dashboard.html',
})
export class AdminDashboard {}
