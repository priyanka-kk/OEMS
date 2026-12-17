from django.db import transaction
from django.db.models import Sum
from django.utils import timezone

from exams.models import ExamQuestion
from results.models import Attempt, Result


@transaction.atomic
def evaluate_exam_attempt(attempt_id):

    try:
        attempt = Attempt.objects.select_for_update().select_related(
            'exam'
        ).get(id=attempt_id)

        # Prevent duplicate evaluation
        if attempt.status != 'IN_PROGRESS':
            return None

        now = timezone.now()

        # Calculate examination deadline
        from datetime import timedelta

        deadline = min(
            attempt.started_at + timedelta(
                minutes=attempt.exam.duration
            ),
            attempt.exam.end_time
        )

        if now < deadline:
            return None

        exam_questions = ExamQuestion.objects.filter(
            exam=attempt.exam
        ).select_related('question')

        if not exam_questions.exists():
            return None

        total_marks = exam_questions.aggregate(
            total=Sum('marks')
        )['total'] or 0

        obtained_marks = 0

        for exam_question in exam_questions:

            answer = attempt.answers.filter(
                question=exam_question.question
            ).select_related('selected_option').first()

            if (
                answer
                and answer.selected_option
                and answer.selected_option.is_correct
            ):
                obtained_marks += exam_question.marks

        percentage = (
            (obtained_marks / total_marks) * 100
            if total_marks > 0
            else 0
        )

        is_passed = percentage >= 40

        attempt.status = 'AUTO_SUBMITTED'
        attempt.submitted_at = now
        attempt.save(
            update_fields=['status', 'submitted_at']
        )

        result = Result.objects.create(
            attempt=attempt,
            total_marks=total_marks,
            obtained_marks=obtained_marks,
            percentage=percentage,
            is_passed=is_passed
        )

        return result

    except Attempt.DoesNotExist:
        return None