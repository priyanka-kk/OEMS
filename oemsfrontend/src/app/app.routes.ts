import { Routes } from '@angular/router';
import { Login } from './features/auth/login/login';

import { AdminDashboard } from './features/admin/admin-dashboard/admin-dashboard';
import { ExaminerDashboard} from './features/examiner/examiner-dashboard/examiner-dashboard';
import { StudentDashboard } from './features/student/student-dashboard/student-dashboard';

import { roleGuard } from './guards/role-guard';
import { TakeExam } from './features/student/student-dashboard/take-exam/take-exam'; 
import { ExamResultComponent } from './features/student/student-dashboard/exam-result/exam-result';

export const routes: Routes = [
  {
    path: '',
    component: Login
  },
  {
    path: 'admin-dashboard',
    component: AdminDashboard,
    canActivate:[roleGuard],
    data:{roles:['ADMIN']}
  },
  {
    path: 'examiner-dashboard',
    component: ExaminerDashboard,
    canActivate:[roleGuard],
    data:{roles:['EXAMINER']}
  },
  {
    path: 'student-dashboard',
    component: StudentDashboard,
    canActivate:[roleGuard],
    data:{roles:['STUDENT']}
  },
  {
  path: 'take-exam/:attemptId',
  component: TakeExam,
  canActivate: [roleGuard],
  data: { roles: ['STUDENT'] }
},

{
  path: 'exam-result/:attemptId',
  component: ExamResultComponent,
  canActivate: [roleGuard],
  data: { roles: ['STUDENT'] }
}

];