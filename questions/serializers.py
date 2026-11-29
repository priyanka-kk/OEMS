from rest_framework import serializers
from .models import Option,Question

class OptionSerializer(serializers.ModelSerializer):

    class Meta:

        model=Option
        fields=['id','question','option_text']


class QuestionSerializer(serializers.ModelSerializer):

    options=OptionSerializer(many=True,read_only=True)
    class Meta:
        model=Question
        fields=[
            'id',
            'subject',
            'question_text',
            'difficulty',
            'options',
            'created_at',
        ]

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
       