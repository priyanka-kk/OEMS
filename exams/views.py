from rest_framework import viewsets
from accounts.permissions import IsExaminerOrAdmin, IsStudent

from .models import Exam,ExamQuestion
from .serializers import ExamSerializer,ExamQuestionSerializer

class ExamViewSet(viewsets.ModelViewSet):

    serializer_class = ExamSerializer
    permission_classes = [IsExaminerOrAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == 'ADMIN':
            return Exam.objects.select_related(
                'subject', 'created_by'
            ).all()

        return Exam.objects.select_related(
            'subject', 'created_by'
        ).filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

class ExamQuestionViewSet(viewsets.ModelViewSet):

    serializer_class = ExamQuestionSerializer
    permission_classes = [IsExaminerOrAdmin]

    def get_queryset(self):
        user = self.request.user

        if user.is_superuser or user.role == 'ADMIN':
            return ExamQuestion.objects.select_related(
                'exam', 'question'
            ).all()

        return ExamQuestion.objects.select_related(
            'exam', 'question'
        ).filter(exam__created_by=user)

class StudentExamViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = ExamSerializer
    permission_classes = [IsStudent]

    def get_queryset(self):
        return Exam.objects.select_related(
            'subject', 'created_by'
        ).filter(is_published=True)
    
