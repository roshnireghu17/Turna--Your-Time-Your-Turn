from django.urls import path
from .views import HospitalListView, HospitalDetailView, HospitalDepartmentListView

urlpatterns = [
    path('hospitals/', HospitalListView.as_view(), name='hospital-list'),
    path('hospitals/<int:hospital_id>/', HospitalDetailView.as_view(), name='hospital-detail'),
    path('hospitals/<int:hospital_id>/departments/', HospitalDepartmentListView.as_view(), name='hospital-departments'),
]
