from rest_framework import serializers
from .models import Exam,ExamQuestion
from subjects.models import Subject

class ExamSerializer(serializers.ModelSerializer):

    subject_name=serializers.CharField(
        source='subject.subject_name',
        read_only=True
    )

    class Meta:
        model=Exam
        fields=[
            'id',
            'title',
            'subject',
            'subject_name',
            'created_by',
            'description',
            'duration',
            'start_time',
            'end_time',
            'is_published',
            'created_at'
        ]

        read_only_fields=['created_by','created_at']



class ExamQuestionSerializer(serializers.ModelSerializer):

    class Meta:
        model=ExamQuestion
        fields='__all__'