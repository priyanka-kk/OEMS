from rest_framework import viewsets
from .models import Question,Option
from .serializers import QuestionSerializer,OptionSerializer
from accounts.permissions import IsExaminerOrAdmin

class QuestionViewSet(viewsets.ModelViewSet):

    queryset=Question.objects.prefetch_related('options').all()

    serializer_class=QuestionSerializer

    permission_classes=[IsExaminerOrAdmin]

class OptionViewSet(viewsets.ModelViewSet):

    queryset=Option.objects.select_related('question').all()

    serializer_class=OptionSerializer

    permission_classes=[IsExaminerOrAdmin]
