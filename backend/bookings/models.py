from django.db import models
from django.conf import settings
from hospitals.models import Hospital
from doctors.models import Doctor, Slot

class Booking(models.Model):
    STATUS_CHOICES = (
        ('confirmed', 'Confirmed'),
        ('cancelled', 'Cancelled'),
        ('completed', 'Completed'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='bookings')
    slot = models.OneToOneField(Slot, on_delete=models.CASCADE, related_name='booking')
    doctor = models.ForeignKey(Doctor, on_delete=models.CASCADE, related_name='bookings')
    hospital = models.ForeignKey(Hospital, on_delete=models.CASCADE, related_name='bookings')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='confirmed', db_index=True)
    payment_id = models.CharField(max_length=150, blank=True, null=True)
    razorpay_order_id = models.CharField(max_length=150, blank=True, null=True)
    amount_paid = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = 'turna_bookings'
        ordering = ['-created_at']
        verbose_name = 'Booking'
        verbose_name_plural = 'Bookings'

    def __str__(self):
        return f"Booking #{self.id} - {self.user.email} with Dr. {self.doctor.name} on {self.slot.date} ({self.status})"


class Notification(models.Model):
    TYPE_CHOICES = (
        ('confirmation', 'Booking Confirmation'),
        ('reminder', '30-Minute Reminder'),
    )
    STATUS_CHOICES = (
        ('pending', 'Pending'),
        ('sent', 'Sent'),
        ('cancelled', 'Cancelled'),
        ('failed', 'Failed'),
    )

    booking = models.ForeignKey(Booking, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=30, choices=TYPE_CHOICES, default='reminder')
    scheduled_at = models.DateTimeField(db_index=True)
    sent_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending', db_index=True)
    task_id = models.CharField(max_length=255, blank=True, null=True, help_text="Celery async task ID for cancellation")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'turna_notifications'
        ordering = ['-created_at']
        verbose_name = 'Notification'
        verbose_name_plural = 'Notifications'

    def __str__(self):
        return f"Notification #{self.id} ({self.type}) for Booking #{self.booking.id} - [{self.status.upper()}]"
