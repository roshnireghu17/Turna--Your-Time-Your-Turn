from rest_framework import serializers
from .models import Doctor, DoctorSchedule, Slot

class DoctorScheduleSerializer(serializers.ModelSerializer):
    day_name = serializers.CharField(source='get_day_of_week_display', read_only=True)

    class Meta:
        model = DoctorSchedule
        fields = ('id', 'doctor', 'day_of_week', 'day_name', 'start_time', 'end_time', 'slot_duration_mins', 'is_active')


class DoctorSerializer(serializers.ModelSerializer):
    hospital_name = serializers.CharField(source='department.hospital.name', read_only=True)
    hospital_id = serializers.IntegerField(source='department.hospital.id', read_only=True)
    hospital_city = serializers.CharField(source='department.hospital.city', read_only=True)
    department_name = serializers.CharField(source='department.name', read_only=True)
    schedules = DoctorScheduleSerializer(many=True, read_only=True)

    class Meta:
        model = Doctor
        fields = (
            'id', 'department', 'department_name', 'hospital_id', 'hospital_name', 'hospital_city',
            'name', 'specialization', 'experience_years', 'qualification', 'consultation_fee',
            'bio', 'profile_image', 'rating', 'is_active', 'schedules'
        )


class SlotSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.name', read_only=True)
    specialization = serializers.CharField(source='doctor.specialization', read_only=True)
    consultation_fee = serializers.DecimalField(source='doctor.consultation_fee', max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = Slot
        fields = ('id', 'doctor', 'doctor_name', 'specialization', 'consultation_fee', 'date', 'start_time', 'end_time', 'status')
