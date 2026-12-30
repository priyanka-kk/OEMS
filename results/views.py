from django.shortcuts import get_object_or_404
from django.http import Http404
import logging
from django.utils import timezone
from django.db import transaction
from django.db.models import Sum,Count,Q,Avg
from accounts.models import CustomUser
from datetime import timedelta

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated 
from .permissions import IsStudent,IsExaminer,IsAdmin

from exams.models import Exam,ExamQuestion
from questions.models import Question,Option
from .models import Attempt,Answer,Result
from .serializers import(
    AttemptSerializer,AnswerSerializer,ResultSerializer,ExaminerResultSerializer
) 
from questions.serializers import StudentQuestionSerializer

logger = logging.getLogger(__name__)


class StartExamView(APIView):

    permission_classes = [IsStudent]

    def post(self, request, exam_id):
        try:
            exam = get_object_or_404(Exam, id=exam_id)
            now = timezone.now()

            if not exam.is_published:
                return Response(
                    {"error": "This Exam is not published."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if now < exam.start_time or now > exam.end_time:
                return Response(
                    {"error": "This exam is not currently available."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            if not ExamQuestion.objects.filter(exam=exam).exists():
                return Response(
                    {"error": "This exam has no questions."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            attempt, created = Attempt.objects.get_or_create(
                student=request.user,
                exam=exam
            )

            serializer = AttemptSerializer(attempt)

            if created:
                return Response(
                    serializer.data,
                    status=status.HTTP_201_CREATED
                )

            if attempt.status == 'IN_PROGRESS':
                return Response(
                    serializer.data,
                    status=status.HTTP_200_OK
                )

            return Response(
                {"error": "You have already submitted this exam."},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Http404:
            return Response(
                {"error": "Examination not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception("Unexpected error while starting exam.")
            return Response(
                {"error": "Unable to start examination. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class AttemptQuestionsView(APIView):
    permission_classes = [IsStudent]

    
    def get(self, request, attempt_id):
        try:
            attempt = get_object_or_404(
                Attempt,
                id=attempt_id,
                student=request.user
            )

            if attempt.status != 'IN_PROGRESS':
                return Response(
                    {"error": "This exam is not in progress."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            deadline = min(
                attempt.started_at + timedelta(
                    minutes=attempt.exam.duration
                ),
                attempt.exam.end_time
            )

            if timezone.now() > deadline:
                return Response(
                    {"error": "Exam time has expired."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            exam_questions = ExamQuestion.objects.filter(
                exam=attempt.exam
            ).select_related('question').order_by('question_order')

            questions = [item.question for item in exam_questions]

            serializer = StudentQuestionSerializer(
                questions,
                many=True
            )

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        except Http404:
            return Response(
                {"error": "Examination attempt not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception(
                "Unexpected error while retrieving attempt questions."
            )
            return Response(
                {"error": "Unable to retrieve examination questions. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

       
class SaveAnswerView(APIView):

    permission_classes = [IsStudent]

    def post(self, request):
        try:
            attempt_id = request.data.get('attempt')
            question_id = request.data.get('question')
            option_id = request.data.get('selected_option')

            if not attempt_id or not question_id:
                return Response(
                    {"error": "Attempt ID and Question ID are required."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            attempt = get_object_or_404(
                Attempt,
                id=attempt_id,
                student=request.user
            )

            if attempt.status != 'IN_PROGRESS':
                return Response(
                    {"error": "This attempt is already submitted."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            deadline = min(
                attempt.started_at + timedelta(
                    minutes=attempt.exam.duration
                ),
                attempt.exam.end_time
            )

            if timezone.now() > deadline:
                return Response(
                    {"error": "Exam time has expired. Submit your exam."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            question = get_object_or_404(
                Question,
                id=question_id
            )

            if not ExamQuestion.objects.filter(
                exam=attempt.exam,
                question=question
            ).exists():
                return Response(
                    {"error": "This question does not belong to this exam."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            option = None

            if option_id is not None:
                option = get_object_or_404(
                    Option,
                    id=option_id,
                    question=question
                )

            answer, created = Answer.objects.update_or_create(
                attempt=attempt,
                question=question,
                defaults={
                    'selected_option': option
                }
            )

            serializer = AnswerSerializer(answer)

            return Response(
                serializer.data,
                status=(
                    status.HTTP_201_CREATED
                    if created
                    else status.HTTP_200_OK
                )
            )

        except Http404:
            return Response(
                {"error": "Requested examination data not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception("Unexpected error while saving exam answer.")
            return Response(
                {"error": "Unable to save answer. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            ) 
           

class SubmitExamView(APIView):

    permission_classes = [IsStudent]

    @transaction.atomic
    def post(self, request, attempt_id):
        try:
            attempt = get_object_or_404(
                Attempt.objects.select_for_update(),
                id=attempt_id,
                student=request.user
            )

            if attempt.status != 'IN_PROGRESS':
                return Response(
                    {"error": "This exam has already been submitted."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            now = timezone.now()

            deadline = min(
                attempt.started_at + timedelta(
                    minutes=attempt.exam.duration
                ),
                attempt.exam.end_time
            )

            auto_submitted = now > deadline

            exam_questions = ExamQuestion.objects.filter(
                exam=attempt.exam
            ).select_related('question')

            if not exam_questions.exists():
                return Response(
                    {"error": "This exam has no questions."},
                    status=status.HTTP_400_BAD_REQUEST
                )

            total_marks = exam_questions.aggregate(
                total=Sum('marks')
            )['total'] or 0

            obtained_marks = 0

            for exam_question in exam_questions:
                answer = Answer.objects.filter(
                    attempt=attempt,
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

            attempt.status = (
                'AUTO_SUBMITTED'
                if auto_submitted
                else 'SUBMITTED'
            )

            attempt.submitted_at = now
            attempt.save()

            result = Result.objects.create(
                attempt=attempt,
                total_marks=total_marks,
                obtained_marks=obtained_marks,
                percentage=percentage,
                is_passed=is_passed
            )

            serializer = ResultSerializer(result)

            return Response(
                serializer.data,
                status=status.HTTP_201_CREATED
            )

        except Http404:
            return Response(
                {"error": "Examination attempt not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception("Unexpected error while submitting exam.")
            return Response(
                {"error": "Unable to submit examination. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class ResultDetailView(APIView):
    permission_classes=[IsStudent]

    
    def get(self, request, attempt_id):
        try:
            result = get_object_or_404(
                Result.objects.select_related('attempt__exam'),
                attempt_id=attempt_id,
                attempt__student=request.user
            )

            serializer = ResultSerializer(result)

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        except Http404:
            return Response(
                {"error": "Examination result not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception(
                "Unexpected error while retrieving student result."
            )
            return Response(
                {"error": "Unable to retrieve examination result. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class StudentResultsView(APIView):
    permission_classes = [IsStudent]

    def get(self, request):
        try:
            results = Result.objects.filter(
                attempt__student=request.user
            ).select_related(
                'attempt__exam'
            ).order_by('-generated_at')

            serializer = ResultSerializer(
                results,
                many=True
            )

            return Response(
                serializer.data,
                status=status.HTTP_200_OK
            )

        except Exception:
            logger.exception(
                "Unexpected error while retrieving student results."
            )

            return Response(
                {"error": "Unable to retrieve examination results. Please try again."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class ExaminerResultsView(APIView):

    permission_classes = [IsExaminer]

    def get(self, request):

        try:
            results = Result.objects.filter(
                attempt__exam__created_by=request.user
            ).select_related(
                'attempt__exam',
                'attempt__student'
            ).order_by('-generated_at')

            serializer = ExaminerResultSerializer(
                results,
                many=True
            )

            return Response(serializer.data)

        except Exception:
            logger.exception(
                "Unexpected error while retrieving examiner results."
            )

            return Response(
                {
                    'error': 'Unable to retrieve examination results. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class ExaminerExamPerformanceView(APIView):

    permission_classes = [IsExaminer]

    def get(self, request):

        try:
            exams = Exam.objects.filter(
                created_by=request.user
            ).annotate(
                total_attempts=Count(
                'attempts__result',
                distinct=True
           ),

                passed=Count(
                    'attempts__result',
                    filter=Q(attempts__result__is_passed=True),
                    distinct=True
                ),

                failed=Count(
                    'attempts__result',
                    filter=Q(attempts__result__is_passed=False),
                    distinct=True
                ),

                average_percentage=Avg(
                    'attempts__result__percentage'
                )
            ).order_by('-created_at')

            performance_data = []

            for exam in exams:

                performance_data.append({
                    'exam_id': exam.id,
                    'exam_title': exam.title,
                    'total_attempts': exam.total_attempts,
                    'passed': exam.passed,
                    'failed': exam.failed,
                    'average_percentage': (
                        round(float(exam.average_percentage), 2)
                        if exam.average_percentage is not None
                        else None
                    )
                })

            return Response(performance_data)

        except Exception:
            logger.exception(
                "Unexpected error while retrieving examiner exam performance."
            )

            return Response(
                {
                    'error': 'Unable to retrieve exam performance. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

        
class AdminReportsView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        try:
            total_students = CustomUser.objects.filter(
                role='STUDENT'
            ).count()

            total_examiners = CustomUser.objects.filter(
                role='EXAMINER'
            ).count()

            total_exams = Exam.objects.count()

            total_attempts = Attempt.objects.count()

            total_passed = Result.objects.filter(
                is_passed=True
            ).count()

            total_failed = Result.objects.filter(
                is_passed=False
            ).count()

            average_percentage = Result.objects.aggregate(
                average=Avg('percentage')
            )['average']

            return Response(
                {
                    'total_students': total_students,
                    'total_examiners': total_examiners,
                    'total_exams': total_exams,
                    'total_attempts': total_attempts,
                    'total_passed': total_passed,
                    'total_failed': total_failed,
                    'average_percentage': (
                        round(float(average_percentage), 2)
                        if average_percentage is not None
                        else 0
                    )
                }
            )

        
        except Exception:
            logger.exception(
                "Unexpected error while generating admin reports."
            )

            return Response(
                {
                    'error': 'Unable to generate admin reports. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class AdminExamPerformanceView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        try:
            exams = Exam.objects.select_related(
                'created_by'
            ).annotate(

                total_attempts=Count(
                    'attempts',
                    distinct=True
                ),

                passed=Count(
                    'attempts__result',
                    filter=Q(attempts__result__is_passed=True),
                    distinct=True
                ),

                failed=Count(
                    'attempts__result',
                    filter=Q(attempts__result__is_passed=False),
                    distinct=True
                ),

                average_percentage=Avg(
                    'attempts__result__percentage'
                )

            ).order_by('-created_at')

            performance_data = []

            for exam in exams:

                performance_data.append({

                    'exam_id': exam.id,

                    'exam_title': exam.title,

                    'examiner': exam.created_by.username,

                    'total_attempts': exam.total_attempts,

                    'passed': exam.passed,

                    'failed': exam.failed,

                    'average_percentage': (
                        round(float(exam.average_percentage), 2)
                        if exam.average_percentage is not None
                        else None
                    )

                })

            return Response(performance_data)

        except Exception:
            logger.exception(
                "Unexpected error while retrieving admin exam performance."
            )

            return Response(
                {
                    'error': 'Unable to retrieve overall exam performance. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

class AdminStudentPerformanceView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request):

        try:
            students = CustomUser.objects.filter(
                role='STUDENT'
            ).annotate(

                total_attempts=Count(
                    'exam_attempts',
                    filter=Q(
                        exam_attempts__result__isnull=False
                    ),
                    distinct=True
                ),

                passed=Count(
                    'exam_attempts__result',
                    filter=Q(
                        exam_attempts__result__is_passed=True
                    ),
                    distinct=True
                ),

                failed=Count(
                    'exam_attempts__result',
                    filter=Q(
                        exam_attempts__result__is_passed=False
                    ),
                    distinct=True
                ),

                average_percentage=Avg(
                    'exam_attempts__result__percentage'
                )

            ).order_by('username')

            performance_data = []

            for student in students:

                performance_data.append({

                    'student_id': student.id,

                    'student_username': student.username,

                    'first_name': student.first_name,

                    'last_name': student.last_name,

                    'total_attempts': student.total_attempts,

                    'passed': student.passed,

                    'failed': student.failed,

                    'average_percentage': (
                        round(float(student.average_percentage), 2)
                        if student.average_percentage is not None
                        else None
                    )

                })

            return Response(performance_data)

        
        except Exception:
            logger.exception(
                "Unexpected error while retrieving admin student performance."
            )

            return Response(
                {
                    'error': 'Unable to retrieve student performance. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )    

class AdminStudentPerformanceHistoryView(APIView):

    permission_classes = [IsAdmin]

    def get(self, request, student_id):

        try:
            # Retrieve the selected student
            student = get_object_or_404(
                CustomUser,
                id=student_id,
                role='STUDENT'
            )

            # Retrieve completed examination results
            results = Result.objects.filter(
                attempt__student=student
            ).select_related(
                'attempt__exam',
                'attempt'
            ).order_by('-generated_at')

            history_data = []

            for result in results:

                history_data.append({

                    'exam_id': result.attempt.exam.id,

                    'exam_title': result.attempt.exam.title,

                    'total_marks': result.total_marks,

                    'obtained_marks': result.obtained_marks,

                    'percentage': round(
                        float(result.percentage), 2
                    ),

                    'is_passed': result.is_passed,

                    'generated_at': result.generated_at,

                    'started_at': result.attempt.started_at,

                    'submitted_at': result.attempt.submitted_at

                })

            return Response({

                'student_id': student.id,

                'student_username': student.username,

                'student_name': (
                    f'{student.first_name} {student.last_name}'
                ).strip(),

                'total_completed_exams': len(history_data),

                'exam_history': history_data

            }, status=status.HTTP_200_OK)

        
        except Http404:
            return Response(
                {
                    'error': 'Student not found.'
                },
                status=status.HTTP_404_NOT_FOUND
            )

        except Exception:
            logger.exception(
                "Unexpected error while retrieving student performance history."
            )

            return Response(
                {
                    'error': 'Unable to retrieve student performance history. Please try again.'
                },
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )



