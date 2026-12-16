from django.db import transaction
from rest_framework import serializers
from .models import Option,Question

class OptionSerializer(serializers.ModelSerializer):

    class Meta:
        model = Option
        fields = ['id', 'question', 'option_text', 'is_correct']
        read_only_fields = ['id']

    def validate_question(self, question):
        try:
            request = self.context.get('request')

            if not request or not request.user.is_authenticated:
                raise serializers.ValidationError(
                    "Authentication is required."
                )

            user = request.user

            if user.is_superuser or user.role == 'ADMIN':
                return question

            if question.created_by != user:
                raise serializers.ValidationError(
                    "You can only add options to your own questions."
                )

            return question

        except serializers.ValidationError:
            raise

        except Exception as error:
            raise serializers.ValidationError(
                "Unable to validate question ownership."
            )

class QuestionSerializer(serializers.ModelSerializer):

    options = OptionSerializer(many=True)

    class Meta:
        model = Question
        fields = [
            'id',
            'subject',
            'question_text',
            'difficulty',
            'options',
            'created_at',
        ]
        read_only_fields = ['id', 'created_at']

    @transaction.atomic
    def create(self, validated_data):
        try:
            options_data = validated_data.pop('options')

            if len(options_data) < 2:
                raise serializers.ValidationError(
                {'options': 'At least two options are required.'}
                )

            correct_count = sum(
                1 for option in options_data
                if option.get('is_correct', False)
                )

            if correct_count != 1:
                raise serializers.ValidationError(
                {'options': 'Exactly one option must be marked correct.'}
                )

            question = Question.objects.create(**validated_data)

            for option_data in options_data:
                Option.objects.create(
                    question=question,
                    **option_data
                )

            return question

        except serializers.ValidationError:
            raise

        except Exception as error:
            raise serializers.ValidationError(
            {'error': f'Unable to create question: {str(error)}'}
            )


    @transaction.atomic
    def update(self, instance, validated_data):
        try:
            options_data = validated_data.pop('options', None)

            if options_data is not None:
                if len(options_data) < 2:
                    raise serializers.ValidationError(
                        {'options': 'At least two options are required.'}
                    )

                correct_count = sum(
                    1 for option in options_data
                    if option.get('is_correct', False)
                )

                if correct_count != 1:
                    raise serializers.ValidationError(
                        {'options': 'Exactly one option must be marked correct.'}
                    )

            for attr, value in validated_data.items():
                setattr(instance, attr, value)

            instance.save()

            if options_data is not None:
                instance.options.all().delete()

                for option_data in options_data:
                    Option.objects.create(
                        question=instance,
                     **option_data
                    )

            return instance

        except serializers.ValidationError:
            raise

        except Exception as error:
            raise serializers.ValidationError(
                {'error': f'Unable to update question: {str(error)}'}
            )

class StudentOptionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Option
        fields = ['id', 'option_text']


class StudentQuestionSerializer(serializers.ModelSerializer):
    options = StudentOptionSerializer(many=True, read_only=True)

    class Meta:
        model = Question
        fields = [
            'id',
            'subject',
            'question_text',
            'difficulty',
            'options'
        ]
       