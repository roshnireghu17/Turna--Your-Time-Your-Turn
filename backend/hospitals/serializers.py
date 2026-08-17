from rest_framework import serializers
from .models import Hospital, Department

class DepartmentSerializer(serializers.ModelSerializer):
    doctors_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = ('id', 'hospital', 'name', 'description', 'icon', 'doctors_count')

    def get_doctors_count(self, obj):
        return obj.doctors.count()


class HospitalSerializer(serializers.ModelSerializer):
    departments_count = serializers.SerializerMethodField()
    departments = DepartmentSerializer(many=True, read_only=True)

    class Meta:
        model = Hospital
        fields = ('id', 'name', 'address', 'city', 'lat', 'lng', 'phone', 'rating', 'image_url', 'departments_count', 'departments')

    def get_departments_count(self, obj):
        return obj.departments.count()
