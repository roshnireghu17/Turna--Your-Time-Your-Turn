from rest_framework import generics, status, views
from rest_framework.response import Response
from rest_framework.permissions import AllowAny, IsAuthenticated, IsAdminUser
from datetime import date
from .models import Doctor, DoctorSchedule, Slot
from .serializers import DoctorSerializer, DoctorScheduleSerializer, SlotSerializer
from .services import generate_slots_for_doctor

class DepartmentDoctorListView(generics.ListAPIView):
    """
    GET /api/departments/{department_id}/doctors/
    Lists doctors within a specific department.
    """
    permission_classes = [AllowAny]
    serializer_class = DoctorSerializer
    pagination_class = None

    def get_queryset(self):
        department_id = self.kwargs.get('department_id')
        return Doctor.objects.filter(department_id=department_id, is_active=True).select_related('department__hospital')


class DoctorDetailView(generics.RetrieveAPIView):
    """
    GET /api/doctors/{doctor_id}/
    """
    permission_classes = [AllowAny]
    serializer_class = DoctorSerializer
    queryset = Doctor.objects.select_related('department__hospital').prefetch_related('schedules').all()
    lookup_url_kwarg = 'doctor_id'


class DoctorSlotListView(generics.ListAPIView):
    """
    GET /api/doctors/{doctor_id}/slots/?date=YYYY-MM-DD
    Returns slots for a doctor on a given date (defaults to today).
    """
    permission_classes = [AllowAny]
    serializer_class = SlotSerializer
    pagination_class = None

    def get_queryset(self):
        doctor_id = self.kwargs.get('doctor_id')
        date_str = self.request.query_params.get('date')

        if date_str:
            try:
                target_date = date.fromisoformat(date_str)
            except ValueError:
                target_date = date.today()
        else:
            target_date = date.today()

        doctor = generics.get_object_or_404(Doctor, id=doctor_id)
        
        # Ensure slots are generated for this doctor
        if not Slot.objects.filter(doctor=doctor, date=target_date).exists():
            generate_slots_for_doctor(doctor, days_ahead=30)

        status_filter = self.request.query_params.get('status')
        queryset = Slot.objects.filter(doctor=doctor, date=target_date)
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        return queryset.order_by('start_time')


class DoctorScheduleCreateView(views.APIView):
    """
    POST /api/doctors/{doctor_id}/schedule/
    Admin/Staff endpoint to configure a doctor's weekly schedule.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request, doctor_id):
        doctor = generics.get_object_or_404(Doctor, id=doctor_id)
        data = request.data.copy()
        data['doctor'] = doctor.id

        serializer = DoctorScheduleSerializer(data=data)
        serializer.is_valid(raise_exception=True)
        schedule = serializer.save()

        # Regenerate slots with new schedule
        generate_slots_for_doctor(doctor, days_ahead=30)

        return Response({
            'success': True,
            'message': 'Doctor schedule created and slots generated.',
            'schedule': DoctorScheduleSerializer(schedule).data
        }, status=status.HTTP_201_CREATED)


class SlotBlockToggleView(views.APIView):
    """
    PATCH /api/slots/{slot_id}/block/
    Admin endpoint to mark specific slots as 'blocked' or unblock to 'available'.
    """
    permission_classes = [IsAuthenticated]

    def patch(self, request, slot_id):
        slot = generics.get_object_or_404(Slot, id=slot_id)
        
        # Check if already booked
        if slot.status == 'booked':
            return Response({
                'success': False,
                'error': {
                    'code': 'slot_already_booked',
                    'message': 'Cannot block a slot that has already been booked.'
                }
            }, status=status.HTTP_400_BAD_REQUEST)

        action = request.data.get('action', 'block')
        if action == 'unblock':
            slot.status = 'available'
        else:
            slot.status = 'blocked'
        
        slot.save()

        return Response({
            'success': True,
            'message': f'Slot marked as {slot.status}.',
            'slot': SlotSerializer(slot).data
        }, status=status.HTTP_200_OK)
