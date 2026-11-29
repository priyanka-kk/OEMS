from django.db import models
from django.conf import settings


class Attempt(models.Model):
    STATUS_CHOICES = [
        ('IN_PROGRESS', 'In Progress'),
        ('SUBMITTED', 'Submitted'),
        ('AUTO_SUBMITTED', 'Auto Submitted'),
    ]

    student = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.PROTECT,
        related_name='exam_attempts'
    )
    exam = models.ForeignKey(
        'exams.Exam',
        on_delete=models.PROTECT,
        related_name='attempts'
    )
    started_at = models.DateTimeField(auto_now_add=True)
    submitted_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='IN_PROGRESS'
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['student', 'exam'],
                name='unique_student_exam_attempt'
            )
        ]

    def __str__(self):
        return f"{self.student.username} - {self.exam.title}"


class Answer(models.Model):
    attempt = models.ForeignKey(
        Attempt,
        on_delete=models.CASCADE,
        related_name='answers'
    )
    question = models.ForeignKey(
        'questions.Question',
        on_delete=models.PROTECT
    )
    selected_option = models.ForeignKey(
        'questions.Option',
        on_delete=models.PROTECT,
        null=True,
        blank=True
    )

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=['attempt', 'question'],
                name='unique_question_per_attempt'
            )
        ]

    def __str__(self):
        return f"{self.attempt_id} - {self.question_id}"


class Result(models.Model):
    attempt = models.OneToOneField(
        Attempt,
        on_delete=models.CASCADE,
        related_name='result'
    )
    total_marks = models.PositiveIntegerField()
    obtained_marks = models.PositiveIntegerField()
    percentage = models.DecimalField(
        max_digits=5,
        decimal_places=2
    )
    is_passed = models.BooleanField(default=False)
    generated_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Result - {self.attempt.student.username}"
