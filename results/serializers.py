
from rest_framework import serializers
from .models import Attempt, Answer, Result


class AttemptSerializer(serializers.ModelSerializer):

    exam_title = serializers.CharField(
        source='exam.title',
        read_only=True
    )

    exam_duration = serializers.IntegerField(
        source='exam.duration',
        read_only=True
    )

    exam_end_time = serializers.DateTimeField(
        source='exam.end_time',
        read_only=True
    )

    class Meta:
        model = Attempt
        fields = [
            'id',
            'student',
            'exam',
            'exam_title',
            'exam_duration',
            'exam_end_time',
            'started_at',
            'submitted_at',
            'status'
        ]
        read_only_fields = fields


class AnswerSerializer(serializers.ModelSerializer):

    question_text = serializers.CharField(
        source='question.question_text',
        read_only=True
    )

    selected_option_text = serializers.CharField(
        source='selected_option.option_text',
        read_only=True
    )

    class Meta:
        model = Answer
        fields = [
            'id',
            'attempt',
            'question',
            'question_text',
            'selected_option',
            'selected_option_text'
        ]
        read_only_fields = [
            'id',
            'attempt',
            'question',
            'question_text',
            'selected_option_text'
        ]


class ResultSerializer(serializers.ModelSerializer):

    exam_title = serializers.CharField(
        source='attempt.exam.title',
        read_only=True
    )

    class Meta:
        model = Result
        fields = [
            'id',
            'attempt',
            'exam_title',
            'total_marks',
            'obtained_marks',
            'percentage',
            'is_passed',
            'generated_at'
        ]
        read_only_fields = fields


class ExaminerResultSerializer(serializers.ModelSerializer):

    student_username = serializers.CharField(
        source='attempt.student.username',
        read_only=True
    )

    exam_title = serializers.CharField(
        source='attempt.exam.title',
        read_only=True
    )

    class Meta:
        model = Result
        fields = [
            'id',
            'attempt',
            'student_username',
            'exam_title',
            'total_marks',
            'obtained_marks',
            'percentage',
            'is_passed',
            'generated_at'
        ]
        read_only_fields = fields
