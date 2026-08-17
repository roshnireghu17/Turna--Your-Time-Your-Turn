import pytest
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient
from hospitals.models import Hospital, Department
from doctors.models import Doctor, Slot
import datetime

from django.conf import settings

# Celery test configuration: Execute tasks synchronously in memory
settings.CELERY_TASK_ALWAYS_EAGER = True
settings.CELERY_TASK_EAGER_PROPAGATES = True
settings.CELERY_BROKER_CONNECTION_TIMEOUT = 1

User = get_user_model()

@pytest.fixture
def api_client():
    return APIClient()

@pytest.fixture
def user1(db):
    return User.objects.create_user(
        username='user1',
        email='user1@example.com',
        password='password123',
        name='User One'
    )

@pytest.fixture
def user2(db):
    return User.objects.create_user(
        username='user2',
        email='user2@example.com',
        password='password123',
        name='User Two'
    )

@pytest.fixture
def setup_hospital_and_slot(db):
    hospital = Hospital.objects.create(
        name='City Care Hospital',
        city='Bengaluru',
        address='123 Health Ave',
        rating=4.8
    )
    department = Department.objects.create(
        hospital=hospital,
        name='Cardiology',
        icon='heart'
    )
    doctor = Doctor.objects.create(
        department=department,
        name='Dr. Test Cardiologist',
        specialization='Cardiologist',
        consultation_fee=500.00,
        experience_years=10
    )
    tomorrow = datetime.date.today() + datetime.timedelta(days=1)
    slot = Slot.objects.create(
        doctor=doctor,
        date=tomorrow,
        start_time=datetime.time(10, 0),
        end_time=datetime.time(10, 30),
        status='available'
    )
    return {
        'hospital': hospital,
        'department': department,
        'doctor': doctor,
        'slot': slot
    }
