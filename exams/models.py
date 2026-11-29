from django.db import models
from django.conf import settings

class Exam(models.Model):

    title=models.CharField(max_length=150)

    subject=models.ForeignKey(
        'subjects.Subject',
        on_delete=models.PROTECT,
        related_name='exams'
    )

    created_by=models.ForeignKey(
        'subjects.Subject',
        on_delete=models.PROTECT,
        related_name='exams'
    )

    created_by=models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='created_exams'
    )

    description=models.TextField(blank=True)

    duration=models.PositiveIntegerField()

    start_time=models.DateTimeField()

    end_time=models.DateTimeField()

    is_published=models.BooleanField(default=False)

    created_at=models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.title


class ExamQuestion(models.Model):

    exam=models.ForeignKey(
        Exam,
        on_delete=models.CASCADE,
        related_name='exam_questions'
    )

    question=models.ForeignKey(
        'questions.Question',
        on_delete=models.PROTECT
    )

    marks=models.PositiveIntegerField(default=1)

    question_order=models.IntegerField(default=1)

    class Meta:
        unique_together=('exam','question')
        ordering=['question_order']

    def __str__(self):
        return f"{self.exam.title}-{self.question_id}"

