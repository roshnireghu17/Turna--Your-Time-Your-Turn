from django.contrib import admin
from .models import Hospital, Department

class DepartmentInline(admin.TabularInline):
    model = Department
    extra = 1

@admin.register(Hospital)
class HospitalAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'city', 'phone', 'rating', 'created_at')
    search_fields = ('name', 'city', 'address')
    list_filter = ('city',)
    inlines = [DepartmentInline]

@admin.register(Department)
class DepartmentAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'hospital', 'created_at')
    list_filter = ('hospital', 'name')
    search_fields = ('name', 'hospital__name')
