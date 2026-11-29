from rest_framework import viewsets
from accounts.permissions import IsAdminRole

from .models import Subject
from .serializers import SubjectSerializer

class SubjectViewSet(viewsets.ModelViewSet):

    queryset=Subject.objects.all()
    serializer_class=SubjectSerializer

    permission_classes=[IsAdminRole]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)
