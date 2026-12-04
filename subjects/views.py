from rest_framework import viewsets
from rest_framework.permissions import BasePermission, SAFE_METHODS

from .models import Subject
from .serializers import SubjectSerializer

class IsAdminOrExaminerReadOnly(BasePermission):
    def has_permission(self, request, view):
        user = request.user

        if not user.is_authenticated:
            return False

        if user.is_superuser or user.role == 'ADMIN':
            return True

        return user.role == 'EXAMINER' and request.method in SAFE_METHODS

class SubjectViewSet(viewsets.ModelViewSet):

    queryset=Subject.objects.all()
    serializer_class=SubjectSerializer

    permission_classes = [IsAdminOrExaminerReadOnly]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
