from datetime import date, datetime, timedelta, time
from django.db import transaction
import logging
from .models import Doctor, DoctorSchedule, Slot

logger = logging.getLogger(__name__)

def generate_slots_for_doctor(doctor: Doctor, days_ahead: int = 30) -> int:
    """
    Generates available Slot entries for a specific Doctor for the upcoming `days_ahead` days,
    based on their configured DoctorSchedule entries.
    Avoids duplicate creation or overwriting already booked/blocked slots.
    """
    today = date.today()
    schedules = doctor.schedules.filter(is_active=True)
    if not schedules.exists():
        return 0

    slots_created = 0

    # Group schedules by day of week
    schedule_map = {}
    for sched in schedules:
        schedule_map.setdefault(sched.day_of_week, []).append(sched)

    for offset in range(days_ahead):
        current_date = today + timedelta(days=offset)
        day_of_week = current_date.weekday()  # 0 = Monday, 6 = Sunday

        if day_of_week in schedule_map:
            for sched in schedule_map[day_of_week]:
                slot_duration = timedelta(minutes=sched.slot_duration_mins)
                
                # Combine date and time
                start_dt = datetime.combine(current_date, sched.start_time)
                end_dt = datetime.combine(current_date, sched.end_time)

                current_slot_start = start_dt
                while current_slot_start + slot_duration <= end_dt:
                    current_slot_end = current_slot_start + slot_duration
                    
                    slot_start_time = current_slot_start.time()
                    slot_end_time = current_slot_end.time()

                    # Use get_or_create to preserve existing slots (especially if already booked or blocked)
                    obj, created = Slot.objects.get_or_create(
                        doctor=doctor,
                        date=current_date,
                        start_time=slot_start_time,
                        defaults={
                            'end_time': slot_end_time,
                            'status': 'available'
                        }
                    )
                    if created:
                        slots_created += 1

                    current_slot_start = current_slot_end

    return slots_created


def generate_all_doctor_slots(days_ahead: int = 30) -> dict:
    """
    Periodic task runner that loops through all active doctors and ensures slots are generated.
    """
    active_doctors = Doctor.objects.filter(is_active=True)
    summary = {
        "doctors_processed": 0,
        "total_slots_created": 0
    }

    for doctor in active_doctors:
        created = generate_slots_for_doctor(doctor, days_ahead=days_ahead)
        summary["doctors_processed"] += 1
        summary["total_slots_created"] += created

    logger.info(f"Slot generation completed: {summary}")
    return summary
