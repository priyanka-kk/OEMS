from django.db.models import ProtectedError
from rest_framework import viewsets
from .models import Question,Option
from .serializers import QuestionSerializer,OptionSerializer
from accounts.permissions import IsExaminerOrAdmin
from rest_framework.response import Response
from rest_framework import status
import logging

from rest_framework.exceptions import ValidationError
logger = logging.getLogger(__name__)

class QuestionViewSet(viewsets.ModelViewSet):
    serializer_class = QuestionSerializer
    permission_classes = [IsExaminerOrAdmin]

    def get_queryset(self):
        try:
            user = self.request.user

            queryset = Question.objects.prefetch_related('options')

            if user.is_superuser or user.role == 'ADMIN':
                return queryset.all()

            return queryset.filter(created_by=user)

        except Exception:
            logger.exception(
                "Unexpected error while retrieving questions."
            )

            raise ValidationError({
                'detail': 'Unable to retrieve questions. Please try again.'
            })

    def perform_update(self, serializer):
        try:
            question = self.get_object()

            # Prevent modification if question belongs to a published exam
            if question.examquestion_set.filter(
                exam__is_published=True
            ).exists():

                raise ValidationError({
                    'detail': (
                        'This question belongs to a published exam '
                        'and cannot be modified.'
                    )
                })

            serializer.save()

        except ValidationError:
            raise

        except Exception:
            logger.exception(
                "Unexpected error while updating question."
            )

            raise ValidationError({
                'detail': 'Unable to update question. Please try again.'
            })
    

    
    def perform_create(self, serializer):
        try:
            serializer.save(created_by=self.request.user)

        except Exception:
            logger.exception(
                "Unexpected error while creating question."
            )

            raise ValidationError({
                'detail': 'Unable to create question. Please try again.'
            })

        
    def destroy(self, request, *args, **kwargs):
        question = self.get_object()

        try:
            # Prevent deletion if the question belongs to a published exam
            if question.examquestion_set.filter(
                exam__is_published=True
            ).exists():
                return Response(
                    {
                        'detail': (
                            'This question belongs to a published exam '
                            'and cannot be deleted.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            question.delete()

            return Response(
                status=status.HTTP_204_NO_CONTENT
            )

        except ProtectedError:
            return Response(
                {
                    'detail': (
                        'This question is used in an exam '
                        'and cannot be deleted.'
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:
            logger.exception(
                "Unexpected error while deleting question."
            )

        return Response(
            {
                'detail': 'Unable to delete this question. Please try again.'
            },
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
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

        except Exception:
            logger.exception(
                "Unexpected error while retrieving options."
            )

            raise ValidationError({
                'detail': 'Unable to retrieve options. Please try again.'
            })

    def perform_create(self, serializer):
        try:
            serializer.save()

        except Exception:
            logger.exception(
                "Unexpected error while creating option."
            )

            raise ValidationError({
                'detail': 'Unable to create option. Please try again.'
            })    

        
    def perform_update(self, serializer):
        try:
            option = self.get_object()

            # Prevent modification if the question belongs to a published exam
            if option.question.examquestion_set.filter(
                exam__is_published=True
            ).exists():

                raise ValidationError({
                    'detail': (
                        'Options belonging to a published exam '
                        'cannot be modified.'
                    )
                })

            serializer.save()

        except ValidationError:
            raise

        except Exception:
            logger.exception(
                "Unexpected error while updating option."
            )

            raise ValidationError({
                'detail': 'Unable to update option. Please try again.'
            })
    

    
    def destroy(self, request, *args, **kwargs):
        try:
            option = self.get_object()

            # Prevent deletion if the question belongs to a published exam
            if option.question.examquestion_set.filter(
                exam__is_published=True
            ).exists():

                return Response(
                    {
                        'detail': (
                            'Options belonging to a published exam '
                            'cannot be deleted.'
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST
                )

            option.delete()

            return Response(
                status=status.HTTP_204_NO_CONTENT
            )

        except ProtectedError:
            return Response(
                {
                    'detail': 'This option is being used and cannot be deleted.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception:
            logger.exception(
                "Unexpected error while deleting option."
            )

            return Response(
                {
                    'detail': 'Unable to delete option. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )