import logging
from celery import shared_task
from django.utils import timezone
from core.notifications import get_notification_service

logger = logging.getLogger(__name__)

@shared_task(name='bookings.tasks.send_appointment_reminder_task')
def send_appointment_reminder_task(booking_id: int):
    """
    Celery task executed 30 minutes prior to the appointment.
    Dispatches reminder email/notification and updates Notification record status.
    """
    from .models import Booking, Notification

    try:
        booking = Booking.objects.select_related('user', 'doctor', 'hospital', 'slot').get(id=booking_id)
        if booking.status != 'confirmed':
            logger.info(f"Skipping reminder for Booking #{booking_id} because status is {booking.status}.")
            return f"Skipped (status: {booking.status})"

        notification_service = get_notification_service()
        reminder_details = {
            'booking_id': booking.id,
            'user_name': booking.user.name or booking.user.username,
            'doctor_name': f"Dr. {booking.doctor.name}",
            'hospital_name': booking.hospital.name,
            'hospital_address': booking.hospital.address,
            'date': str(booking.slot.date),
            'start_time': str(booking.slot.start_time),
        }

        sent = notification_service.send_appointment_reminder(
            user_email=booking.user.email,
            reminder_details=reminder_details
        )

        # Update notification record
        Notification.objects.filter(booking=booking, type='reminder').update(
            status='sent' if sent else 'failed',
            sent_at=timezone.now()
        )

        return f"Reminder sent successfully for Booking #{booking_id}"
    except Booking.DoesNotExist:
        logger.error(f"Booking #{booking_id} does not exist.")
        return f"Booking #{booking_id} not found"
    except Exception as e:
        logger.error(f"Error executing reminder task for Booking #{booking_id}: {e}")
        return f"Error: {str(e)}"


@shared_task(name='bookings.tasks.generate_recurring_slots_task')
def generate_recurring_slots_task():
    """
    Celery Beat periodic task that automatically generates doctor slots 30 days ahead.
    """
    from doctors.services import generate_all_doctor_slots
    logger.info("Executing recurring doctor slots generation...")
    result = generate_all_doctor_slots(days_ahead=30)
    return result
