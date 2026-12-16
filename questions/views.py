
from django.db.models import ProtectedError
from rest_framework import viewsets
from .models import Question,Option
from .serializers import QuestionSerializer,OptionSerializer
from accounts.permissions import IsExaminerOrAdmin
from rest_framework.response import Response
from rest_framework import status

class QuestionViewSet(viewsets.ModelViewSet):
    serializer_class = QuestionSerializer
    permission_classes = [IsExaminerOrAdmin]

    def get_queryset(self):
        user = self.request.user
        queryset = Question.objects.prefetch_related('options')

        if user.is_superuser or user.role == 'ADMIN':
            return queryset.all()

        return queryset.filter(created_by=user)

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def destroy(self, request, *args, **kwargs):
        question = self.get_object()

        try:
            question.delete()
        except ProtectedError:
            return Response(
                {
                    'detail': (
                        'This question is used in an exam and cannot be deleted.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception:
            return Response(
                {'detail': 'Unable to delete this question. Please try again.'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        return Response(status=status.HTTP_204_NO_CONTENT)
    
class OptionViewSet(viewsets.ModelViewSet):

    queryset = Option.objects.all()
    serializer_class = OptionSerializer
    permission_classes = [IsExaminerOrAdmin]

    def get_queryset(self):
        try:
            user = self.request.user

            queryset = Option.objects.select_related(
                'question',
                'question__created_by'
            )

            if user.is_superuser or user.role == 'ADMIN':
                return queryset.all()

            return queryset.filter(
                question__created_by=user
            )

        except Exception as error:
            print("Error retrieving options:", error)
            return Option.objects.none()