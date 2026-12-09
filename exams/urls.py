from django.urls import path,include
from rest_framework.routers import DefaultRouter
from .views import ExamViewSet,ExamQuestionViewSet,StudentExamViewSet

router=DefaultRouter()

router.register('exams',ExamViewSet,basename='exam')
router.register('exam-questions',ExamQuestionViewSet,basename='exam-question')
router.register('student-exams',StudentExamViewSet,basename='student-exam')

urlpatterns=[
    path('',include(router.urls)),
]