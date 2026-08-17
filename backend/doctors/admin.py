from django.contrib import admin
from .models import Doctor, DoctorSchedule, Slot

class DoctorScheduleInline(admin.TabularInline):
    model = DoctorSchedule
    extra = 1

@admin.register(Doctor)
class DoctorAdmin(admin.ModelAdmin):
    list_display = ('id', 'name', 'specialization', 'department', 'experience_years', 'consultation_fee', 'is_active')
    list_filter = ('department__hospital', 'specialization', 'is_active')
    search_fields = ('name', 'specialization', 'department__name')
    inlines = [DoctorScheduleInline]

@admin.register(DoctorSchedule)
class DoctorScheduleAdmin(admin.ModelAdmin):
    list_display = ('id', 'doctor', 'day_of_week', 'start_time', 'end_time', 'slot_duration_mins', 'is_active')
    list_filter = ('day_of_week', 'is_active')
    search_fields = ('doctor__name',)

@admin.register(Slot)
class SlotAdmin(admin.ModelAdmin):
    list_display = ('id', 'doctor', 'date', 'start_time', 'end_time', 'status')
    list_filter = ('status', 'date', 'doctor__department__hospital')
    search_fields = ('doctor__name', 'date')
    actions = ['mark_as_blocked', 'mark_as_available']

    @admin.action(description='Mark selected slots as Blocked')
    def mark_as_blocked(self, request, queryset):
        updated = queryset.exclude(status='booked').update(status='blocked')
        self.message_user(request, f"{updated} slots marked as Blocked.")

    @admin.action(description='Mark selected slots as Available')
    def mark_as_available(self, request, queryset):
        updated = queryset.exclude(status='booked').update(status='available')
        self.message_user(request, f"{updated} slots marked as Available.")
