from django.contrib import admin
from .models import Booking, Notification

class NotificationInline(admin.TabularInline):
    model = Notification
    extra = 0
    readonly_fields = ('created_at',)

@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'doctor', 'hospital', 'get_slot_date', 'get_slot_time', 'status', 'payment_id', 'amount_paid', 'created_at')
    list_filter = ('status', 'hospital', 'doctor', 'created_at')
    search_fields = ('user__email', 'user__name', 'doctor__name', 'payment_id')
    inlines = [NotificationInline]

    @admin.display(description='Appointment Date')
    def get_slot_date(self, obj):
        return obj.slot.date

    @admin.display(description='Slot Time')
    def get_slot_time(self, obj):
        return f"{obj.slot.start_time} - {obj.slot.end_time}"


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ('id', 'booking', 'type', 'scheduled_at', 'sent_at', 'status', 'task_id')
    list_filter = ('type', 'status', 'scheduled_at')
    search_fields = ('booking__user__email', 'task_id')
