from django.urls import path
from .views import (
    DepartmentDoctorListView,
    DoctorDetailView,
    DoctorSlotListView,
    DoctorScheduleCreateView,
    SlotBlockToggleView
)

urlpatterns = [
    path('departments/<int:department_id>/doctors/', DepartmentDoctorListView.as_view(), name='department-doctors'),
    path('doctors/<int:doctor_id>/', DoctorDetailView.as_view(), name='doctor-detail'),
    path('doctors/<int:doctor_id>/slots/', DoctorSlotListView.as_view(), name='doctor-slots'),
    path('doctors/<int:doctor_id>/schedule/', DoctorScheduleCreateView.as_view(), name='doctor-schedule-create'),
    path('slots/<int:slot_id>/block/', SlotBlockToggleView.as_view(), name='slot-block-toggle'),
]
