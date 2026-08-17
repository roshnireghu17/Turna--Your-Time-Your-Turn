from rest_framework import serializers
from .models import Booking, Notification
from doctors.serializers import DoctorSerializer, SlotSerializer
from hospitals.serializers import HospitalSerializer
from accounts.serializers import UserSerializer

class NotificationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Notification
        fields = ('id', 'type', 'scheduled_at', 'sent_at', 'status', 'task_id')


class BookingSerializer(serializers.ModelSerializer):
    doctor = DoctorSerializer(read_only=True)
    slot = SlotSerializer(read_only=True)
    hospital = HospitalSerializer(read_only=True)
    user = UserSerializer(read_only=True)
    notifications = NotificationSerializer(many=True, read_only=True)

    class Meta:
        model = Booking
        fields = (
            'id', 'user', 'doctor', 'hospital', 'slot', 'status',
            'payment_id', 'razorpay_order_id', 'amount_paid',
            'created_at', 'updated_at', 'notifications'
        )


class CreateBookingSerializer(serializers.Serializer):
    slot_id = serializers.IntegerField(required=True)
    payment_id = serializers.CharField(required=False, allow_blank=True, default='TEST_PAYMENT_SUCCESS')
    razorpay_order_id = serializers.CharField(required=False, allow_blank=True, default='')
    razorpay_signature = serializers.CharField(required=False, allow_blank=True, default='')
