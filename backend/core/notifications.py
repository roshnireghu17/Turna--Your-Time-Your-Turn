from abc import ABC, abstractmethod
import logging
from django.core.mail import send_mail
from django.conf import settings

logger = logging.getLogger(__name__)

class BaseNotificationService(ABC):
    """
    Abstract Notification Service Interface.
    Allows swappable notification backends (Console, SMTP, SendGrid, Twilio, etc.)
    without changing booking and appointment reminder business logic.
    """

    @abstractmethod
    def send_booking_confirmation(self, user_email: str, booking_details: dict) -> bool:
        """Send appointment booking confirmation notification."""
        pass

    @abstractmethod
    def send_appointment_reminder(self, user_email: str, reminder_details: dict) -> bool:
        """Send upcoming appointment reminder (e.g. 30 minutes before)."""
        pass


class DjangoEmailNotificationService(BaseNotificationService):
    """
    Standard Django Email Backend implementation.
    Supports console logging backend for dev/sandbox and SMTP/SES/SendGrid for production.
    """

    def __init__(self):
        self.from_email = getattr(settings, 'DEFAULT_FROM_EMAIL', 'turnayourtimeyourturn@gmail.com')

    def send_booking_confirmation(self, user_email: str, booking_details: dict) -> bool:
        subject = f"Appointment Confirmed: {booking_details.get('doctor_name')} at {booking_details.get('hospital_name')}"
        message = (
            f"Hello {booking_details.get('user_name', 'Valued Patient')},\n\n"
            f"Your appointment with Turna ('Your Time. Your Turn') is confirmed!\n\n"
            f"--- APPOINTMENT DETAILS ---\n"
            f"Hospital: {booking_details.get('hospital_name')}\n"
            f"Department: {booking_details.get('department_name')}\n"
            f"Doctor: {booking_details.get('doctor_name')} ({booking_details.get('specialization')})\n"
            f"Date: {booking_details.get('date')}\n"
            f"Allotted Time: {booking_details.get('start_time')} - {booking_details.get('end_time')}\n"
            f"Booking Reference: #{booking_details.get('booking_id')}\n"
            f"Payment ID: {booking_details.get('payment_id', 'N/A')}\n\n"
            f"You will receive an automated reminder 30 minutes prior to your time.\n\n"
            f"Thank you for choosing Turna!"
        )
        try:
            send_mail(
                subject=subject,
                message=message,
                from_email=self.from_email,
                recipient_list=[user_email],
                fail_silently=False
            )
            logger.info(f"Booking confirmation email successfully dispatched to {user_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send booking confirmation email to {user_email}: {e}")
            return False

    def send_appointment_reminder(self, user_email: str, reminder_details: dict) -> bool:
        subject = f"⏰ REMINDER: Your Turna Appointment in 30 Minutes with {reminder_details.get('doctor_name')}"
        message = (
            f"Hello {reminder_details.get('user_name', 'Valued Patient')},\n\n"
            f"This is a gentle reminder that your appointment is scheduled in approximately 30 minutes!\n\n"
            f"--- APPOINTMENT SUMMARY ---\n"
            f"Doctor: {reminder_details.get('doctor_name')}\n"
            f"Hospital: {reminder_details.get('hospital_name')}\n"
            f"Address: {reminder_details.get('hospital_address')}\n"
            f"Time: {reminder_details.get('start_time')}\n\n"
            f"Please arrive 10 minutes early to complete check-in.\n"
            f"Turna — Your Time. Your Turn."
        )
        try:
            send_mail(
                subject=subject,
                message=message,
                from_email=self.from_email,
                recipient_list=[user_email],
                fail_silently=False
            )
            logger.info(f"Appointment reminder email successfully dispatched to {user_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send appointment reminder email to {user_email}: {e}")
            return False


def get_notification_service() -> BaseNotificationService:
    """Factory function returning active notification service provider."""
    return DjangoEmailNotificationService()
