from rest_framework import serializers
from .models import Exam,ExamQuestion
from subjects.models import Subject
from django.db.models import Sum

class ExamSerializer(serializers.ModelSerializer):

    subject_name=serializers.CharField(
        source='subject.subject_name',
        read_only=True
    )
from django.db.models import Sum
from rest_framework import serializers
from .models import Exam, ExamQuestion
from subjects.models import Subject


class ExamSerializer(serializers.ModelSerializer):

    subject_name = serializers.CharField(
        source='subject.subject_name',
        read_only=True
    )

    total_marks = serializers.SerializerMethodField()

    class Meta:
        model = Exam
        fields = [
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
            'created_at',
            'total_marks'
        ]

        read_only_fields = [
            'created_by',
            'created_at',
            'total_marks'
        ]

    def get_total_marks(self, obj):
        try:
            result = obj.exam_questions.aggregate(
                total=Sum('marks')
            )

            return result['total'] or 0

        except Exception as error:
            raise serializers.ValidationError(
                {'error': 'Unable to calculate total exam marks.'}
            )

    def validate(self, attrs):
        try:
            # Get the current exam instance during an update
            exam = self.instance

            # Get the requested publishing status
            is_published = attrs.get(
                'is_published',
                exam.is_published if exam else False
            )

            # Prevent unauthorized modifications to published exams
            if exam and exam.is_published:

                request = self.context.get('request')
                user = getattr(request, 'user', None)

                is_admin = (
                    user
                    and user.is_authenticated
                    and (user.is_superuser or user.role == 'ADMIN')
                )

                allowed_fields = {'start_time', 'end_time'}

                if not is_admin:
                    raise serializers.ValidationError({
                        'exam': 'Published exams cannot be modified by examiners.'
                    })

                    restricted_fields = set(attrs.keys()) - allowed_fields

                    if restricted_fields:
                        raise serializers.ValidationError({
                            'exam': 'Only start time and end time can be changed after publishing.'
                        })

            # Prevent publishing an exam without questions
            if exam and is_published:
                if not exam.exam_questions.exists():
                    raise serializers.ValidationError({
                        'questions': 'Add at least one question before publishing the exam.'
                    })

            # Prevent changing the subject if existing questions
            # belong to a different subject
            if exam:
                new_subject = attrs.get('subject', exam.subject)

                mismatched_questions = exam.exam_questions.exclude(
                    question__subject=new_subject
                )

                if mismatched_questions.exists():
                    raise serializers.ValidationError({
                        'subject': 'The exam subject cannot be changed because assigned questions belong to another subject.'
                    })

            return attrs

        except serializers.ValidationError:
            raise

        except Exception as error:
            raise serializers.ValidationError({
                'error': f'Exam validation failed: {str(error)}'
            })

class ExamQuestionSerializer(serializers.ModelSerializer):

    class Meta:
        model = ExamQuestion
        fields = '__all__'

    def validate(self, attrs):

        request = self.context.get('request')
        user = getattr(request, 'user', None)

        exam = attrs.get(
            'exam',
            getattr(self.instance, 'exam', None)
        )

        question = attrs.get(
            'question',
            getattr(self.instance, 'question', None)
        )

        marks = attrs.get(
            'marks',
            getattr(self.instance, 'marks', 1)
        )

        if exam is None or question is None:
            raise serializers.ValidationError(
                'Both exam and question are required.'
            )

        # Check examiner ownership
        is_admin = (
            user
            and user.is_authenticated
            and (user.is_superuser or user.role == 'ADMIN')
        )

        if not is_admin:

            if not user or not user.is_authenticated:
                raise serializers.ValidationError(
                    'Authentication is required.'
                )

            if exam.created_by_id != user.id:
                raise serializers.ValidationError({
                    'exam': 'You can only add questions to your own exams.'
                })

            if question.created_by_id != user.id:
                raise serializers.ValidationError({
                    'question': 'You can only add questions you created.'
                })

        # Check subject matching
        if exam.subject_id != question.subject_id:
            raise serializers.ValidationError({
                'question': 'This question does not belong to the exam subject.'
            })

        # Check positive marks
        if marks <= 0:
            raise serializers.ValidationError({
                'marks': 'Marks must be greater than zero.'
            })

        # Prevent modifications to published exams
        if exam.is_published:
            raise serializers.ValidationError(
                'Questions cannot be modified after the exam is published.'
            )

        return attrs