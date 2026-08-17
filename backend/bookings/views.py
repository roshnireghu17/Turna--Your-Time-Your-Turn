from rest_framework import views, generics, status
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db import transaction, OperationalError, DatabaseError
from django.utils import timezone
from django.conf import settings
from datetime import datetime, timedelta
import logging

from doctors.models import Slot
from .models import Booking, Notification
from .serializers import BookingSerializer, CreateBookingSerializer
from core.exceptions import ResourceConflictException
from core.notifications import get_notification_service
from turna.celery import app as celery_app

logger = logging.getLogger(__name__)

class BookingListCreateView(views.APIView):
    """
    POST /api/bookings/ - Books a doctor appointment slot with row-level locking (select_for_update).
    GET /api/bookings/ - Lists user's bookings.
    """
    permission_classes = [IsAuthenticated]
    throttle_scope = 'booking'

    def get(self, request):
        bookings = Booking.objects.filter(user=request.user).select_related(
            'doctor__department__hospital', 'hospital', 'slot'
        ).prefetch_related('notifications').order_by('-created_at')
        serializer = BookingSerializer(bookings, many=True)
        return Response({
            'success': True,
            'count': bookings.count(),
            'bookings': serializer.data
        }, status=status.HTTP_200_OK)

    def post(self, request):
        serializer = CreateBookingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        slot_id = serializer.validated_data['slot_id']
        payment_id = serializer.validated_data.get('payment_id') or 'TEST_PAY_' + timezone.now().strftime('%Y%m%d%H%M%S')
        razorpay_order_id = serializer.validated_data.get('razorpay_order_id', '')

        # CLASH PREVENTION & ROW-LEVEL LOCKING via select_for_update() inside atomic transaction
        try:
            with transaction.atomic():
                slot = Slot.objects.select_for_update().select_related(
                    'doctor__department__hospital'
                ).filter(id=slot_id).first()

                if not slot:
                    return Response({
                        'success': False,
                        'error': {
                            'code': 'slot_not_found',
                            'message': 'Requested appointment slot does not exist.'
                        }
                    }, status=status.HTTP_404_NOT_FOUND)

                # Strict status check - Clash Prevention
                if slot.status != 'available':
                    raise ResourceConflictException(
                        detail=f"This time slot ({slot.date} {slot.start_time}) is already {slot.status}. Please select another time."
                    )

                # Lock the slot by marking it booked
                slot.status = 'booked'
                slot.save(update_fields=['status', 'updated_at'])

                doctor = slot.doctor
                hospital = doctor.department.hospital

                booking = Booking.objects.create(
                    user=request.user,
                    slot=slot,
                    doctor=doctor,
                    hospital=hospital,
                    status='confirmed',
                    payment_id=payment_id,
                    razorpay_order_id=razorpay_order_id,
                    amount_paid=doctor.consultation_fee
                )

                # Calculate reminder time (30 minutes prior to appointment)
                try:
                    appointment_naive = datetime.combine(slot.date, slot.start_time)
                    if timezone.is_naive(appointment_naive):
                        appointment_dt = timezone.make_aware(appointment_naive)
                    else:
                        appointment_dt = appointment_naive
                    
                    reminder_dt = appointment_dt - timedelta(minutes=30)
                except Exception as e:
                    logger.warning(f"Timezone conversion note: {e}")
                    reminder_dt = timezone.now() + timedelta(minutes=5)

                # Schedule Celery Reminder Task
                celery_task_id = None
                if not getattr(settings, 'CELERY_TASK_ALWAYS_EAGER', False):
                    try:
                        from .tasks import send_appointment_reminder_task
                        if reminder_dt > timezone.now():
                            async_res = send_appointment_reminder_task.apply_async(
                                args=[booking.id],
                                eta=reminder_dt
                            )
                            celery_task_id = async_res.id
                        else:
                            # If appointment is in less than 30 mins, enqueue right away
                            async_res = send_appointment_reminder_task.delay(booking.id)
                            celery_task_id = async_res.id
                    except Exception as celery_err:
                        logger.warning(f"Celery task dispatch warning (Redis may not be running locally): {celery_err}")
                        celery_task_id = f"mock-task-{booking.id}"
                else:
                    celery_task_id = f"eager-task-{booking.id}"

                # Create Notification Record
                Notification.objects.create(
                    booking=booking,
                    type='reminder',
                    scheduled_at=reminder_dt,
                    status='pending',
                    task_id=celery_task_id
                )

                # Dispatch immediate Booking Confirmation Email
                try:
                    notification_svc = get_notification_service()
                    notification_svc.send_booking_confirmation(
                        user_email=request.user.email,
                        booking_details={
                            'booking_id': booking.id,
                            'user_name': request.user.name or request.user.username,
                            'doctor_name': doctor.name,
                            'specialization': doctor.specialization,
                            'hospital_name': hospital.name,
                            'department_name': doctor.department.name,
                            'date': str(slot.date),
                            'start_time': str(slot.start_time),
                            'end_time': str(slot.end_time),
                            'payment_id': payment_id
                        }
                    )
                except Exception as email_err:
                    logger.error(f"Failed to trigger confirmation email: {email_err}")

        except (OperationalError, DatabaseError) as db_err:
            logger.warning(f"Concurrent lock contention caught: {db_err}")
            raise ResourceConflictException(
                detail="This time slot is currently being locked or booked by another patient. Please choose another time."
            )

        # Return full booking response
        full_booking = Booking.objects.select_related('doctor__department__hospital', 'hospital', 'slot', 'user').prefetch_related('notifications').get(id=booking.id)
        return Response({
            'success': True,
            'message': 'Appointment confirmed successfully!',
            'booking': BookingSerializer(full_booking).data
        }, status=status.HTTP_201_CREATED)


class BookingDetailView(views.APIView):
    """
    DELETE /api/bookings/{booking_id}/ - Cancels a booking, reverts slot to 'available', and revokes reminder.
    GET /api/bookings/{booking_id}/ - Gets details of a specific booking.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request, booking_id):
        booking = generics.get_object_or_404(
            Booking.objects.select_related('doctor__department__hospital', 'hospital', 'slot', 'user').prefetch_related('notifications'),
            id=booking_id
        )
        if booking.user != request.user and not request.user.is_staff:
            return Response({'success': False, 'error': {'message': 'Permission denied.'}}, status=status.HTTP_403_FORBIDDEN)

        return Response({
            'success': True,
            'booking': BookingSerializer(booking).data
        }, status=status.HTTP_200_OK)

    def delete(self, request, booking_id):
        booking = generics.get_object_or_404(Booking, id=booking_id)

        if booking.user != request.user and not request.user.is_staff:
            return Response({'success': False, 'error': {'message': 'Permission denied.'}}, status=status.HTTP_403_FORBIDDEN)

        if booking.status == 'cancelled':
            return Response({
                'success': False,
                'error': {
                    'code': 'already_cancelled',
                    'message': 'This booking has already been cancelled.'
                }
            }, status=status.HTTP_400_BAD_REQUEST)

        with transaction.atomic():
            # Revert Slot status to 'available'
            slot = Slot.objects.select_for_update().get(id=booking.slot_id)
            slot.status = 'available'
            slot.save(update_fields=['status', 'updated_at'])

            # Mark booking cancelled
            booking.status = 'cancelled'
            booking.save(update_fields=['status', 'updated_at'])

            # Revoke pending Celery reminder tasks
            pending_notifications = Notification.objects.filter(booking=booking, status='pending')
            for notif in pending_notifications:
                if notif.task_id:
                    try:
                        celery_app.control.revoke(notif.task_id, terminate=True)
                    except Exception as e:
                        logger.warning(f"Could not revoke Celery task {notif.task_id}: {e}")
                notif.status = 'cancelled'
                notif.save(update_fields=['status'])

        return Response({
            'success': True,
            'message': 'Booking cancelled successfully. Slot is now available for others.',
            'booking_id': booking_id
        }, status=status.HTTP_200_OK)


class UserBookingsView(generics.ListAPIView):
    """
    GET /api/users/me/bookings/
    Returns authenticated user's bookings.
    """
    permission_classes = [IsAuthenticated]
    serializer_class = BookingSerializer
    pagination_class = None

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related(
            'doctor__department__hospital', 'hospital', 'slot', 'user'
        ).prefetch_related('notifications').order_by('-created_at')


class CreateRazorpayOrderView(views.APIView):
    """
    POST /api/bookings/create-razorpay-order/
    Generates a Razorpay Order ID for the frontend checkout.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request):
        slot_id = request.data.get('slot_id')
        if not slot_id:
            return Response({'success': False, 'error': {'message': 'slot_id is required'}}, status=status.HTTP_400_BAD_REQUEST)

        slot = generics.get_object_or_404(Slot, id=slot_id)
        amount = int(slot.doctor.consultation_fee * 100) # amount in paise

        # Test Mode Mock / SDK Order
        order_id = f"order_mock_{slot_id}_{int(timezone.now().timestamp())}"
        
        return Response({
            'success': True,
            'order_id': order_id,
            'amount': amount,
            'currency': 'INR',
            'key_id': 'rzp_test_turna_mock_key',
            'doctor_name': slot.doctor.name,
            'fee': str(slot.doctor.consultation_fee)
        }, status=status.HTTP_200_OK)
