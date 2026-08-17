from rest_framework import generics, status
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from django.db.models import Q
from .models import Hospital, Department
from .serializers import HospitalSerializer, DepartmentSerializer

class HospitalListView(generics.ListAPIView):
    """
    GET /api/hospitals/?search=&city=
    Retrieves hospitals filtered by search query or city.
    """
    permission_classes = [AllowAny]
    serializer_class = HospitalSerializer
    pagination_class = None  # Return list directly for snappy discovery

    def get_queryset(self):
        queryset = Hospital.objects.prefetch_related('departments').all()
        search_query = self.request.query_params.get('search', '').strip()
        city = self.request.query_params.get('city', '').strip()

        if city:
            queryset = queryset.filter(city__iexact=city)

        if search_query:
            queryset = queryset.filter(
                Q(name__icontains=search_query) |
                Q(city__icontains=search_query) |
                Q(address__icontains=search_query) |
                Q(departments__name__icontains=search_query)
            ).distinct()

        return queryset


class HospitalDetailView(generics.RetrieveAPIView):
    """
    GET /api/hospitals/{hospital_id}/
    """
    permission_classes = [AllowAny]
    serializer_class = HospitalSerializer
    queryset = Hospital.objects.prefetch_related('departments').all()
    lookup_url_kwarg = 'hospital_id'


class HospitalDepartmentListView(generics.ListAPIView):
    """
    GET /api/hospitals/{hospital_id}/departments/
    Lists departments for a specific hospital.
    """
    permission_classes = [AllowAny]
    serializer_class = DepartmentSerializer
    pagination_class = None

    def get_queryset(self):
        hospital_id = self.kwargs.get('hospital_id')
        return Department.objects.filter(hospital_id=hospital_id)
