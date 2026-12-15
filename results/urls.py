from django.urls import path
from .views import (
    StartExamView,
    SaveAnswerView,
    SubmitExamView,
    ResultDetailView,
    AttemptQuestionsView,
    StudentResultsView,
    ExaminerResultsView,
    ExaminerExamPerformanceView,
    AdminReportsView,
    AdminExamPerformanceView,
    AdminStudentPerformanceView,
    AdminStudentPerformanceHistoryView
    
)

urlpatterns=[
    path('exams/<int:exam_id>/start/',
         StartExamView.as_view(),
         name='start-exam'
    ),

    path('answers/save/',
         SaveAnswerView.as_view(),
         name='save-answer'

    ),

    path('attempts/<int:attempt_id>/submit/',
         SubmitExamView.as_view(),
         name='submit-exam'
    ),

    path('attempts/<int:attempt_id>/result/',
         ResultDetailView.as_view(),
         name='result-detail'

    ),

    path('attempts/<int:attempt_id>/questions/',
         AttemptQuestionsView.as_view(),
         name='attempt-questions'
    ),

    path('student/results/',
          StudentResultsView.as_view(),
          name='student-results'
    ),

    path('examiner/results/',
          ExaminerResultsView.as_view(),
          name='examiner-results'
    ),

    path('examiner/exam-performance/',
          ExaminerExamPerformanceView.as_view(),
          name='examiner-exam-performance'
    ),

     path('admin/reports/',
          AdminReportsView.as_view(),
          name='admin-reports'
    ),

    path('admin/exam-performance/',
          AdminExamPerformanceView.as_view(),
          name='admin-exam-performance'
    ),

    path('admin/student-performance/',
          AdminStudentPerformanceView.as_view(),
          name='admin-student-performance'
    ),

    path('admin/student-performance/<int:student_id>/history/',
          AdminStudentPerformanceHistoryView.as_view(),
          name='admin-student-performance-history'
    ),

]