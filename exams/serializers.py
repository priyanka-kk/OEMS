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
        model = ExamQuestion
        fields = '__all__'

    def validate(self, attrs):
        request = self.context.get('request')
        user = getattr(request, 'user', None)

        # Use submitted values, or existing values during a partial update.
        exam = attrs.get(
            'exam',
            getattr(self.instance, 'exam', None)
        )
        question = attrs.get(
            'question',
            getattr(self.instance, 'question', None)
        )

        if exam is None or question is None:
            raise serializers.ValidationError(
                'Both exam and question are required.'
            )

        is_admin = (
            user
            and user.is_authenticated
            and (user.is_superuser or user.role == 'ADMIN')
        )

        if not is_admin:
            if exam.created_by_id != user.id:
                raise serializers.ValidationError({
                    'exam': 'You can only add questions to your own exams.'
                })

            if question.created_by_id != user.id:
                raise serializers.ValidationError({
                    'question': 'You can only add questions you created.'
                })

        return attrs