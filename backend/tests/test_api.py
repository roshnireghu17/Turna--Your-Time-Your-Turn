import pytest
from rest_framework import status
from doctors.models import Slot
from bookings.models import Booking

@pytest.mark.django_db
def test_health_and_readiness_probes(api_client):
    # Liveness probe
    response = api_client.get('/healthz/')
    assert response.status_code == status.HTTP_200_OK
    assert response.json()['status'] == 'healthy'

    # Readiness probe
    response = api_client.get('/readyz/')
    assert response.status_code in [status.HTTP_200_OK, status.HTTP_503_SERVICE_UNAVAILABLE]


@pytest.mark.django_db
def test_auth_registration_and_login(api_client):
    # Register
    reg_data = {
        'email': 'newpatient@example.com',
        'name': 'New Patient',
        'phone': '1234567890',
        'password': 'patientpassword123',
        'confirm_password': 'patientpassword123'
    }
    response = api_client.post('/api/auth/register/', reg_data, format='json')
    assert response.status_code == status.HTTP_201_CREATED
    assert 'access' in response.json()
    assert response.json()['user']['email'] == 'newpatient@example.com'

    # Login
    login_data = {
        'email': 'newpatient@example.com',
        'password': 'patientpassword123'
    }
    login_resp = api_client.post('/api/auth/login/', login_data, format='json')
    assert login_resp.status_code == status.HTTP_200_OK
    assert 'access' in login_resp.json()


@pytest.mark.django_db
def test_hospital_discovery_and_slots(api_client, setup_hospital_and_slot):
    hospital = setup_hospital_and_slot['hospital']
    department = setup_hospital_and_slot['department']
    doctor = setup_hospital_and_slot['doctor']
    slot = setup_hospital_and_slot['slot']

    # Hospital search
    resp = api_client.get('/api/hospitals/?search=City')
    assert resp.status_code == status.HTTP_200_OK
    assert len(resp.json()) >= 1

    # Department list
    resp = api_client.get(f'/api/hospitals/{hospital.id}/departments/')
    assert resp.status_code == status.HTTP_200_OK
    assert len(resp.json()) == 1
    assert resp.json()[0]['name'] == 'Cardiology'

    # Doctors list
    resp = api_client.get(f'/api/departments/{department.id}/doctors/')
    assert resp.status_code == status.HTTP_200_OK
    assert len(resp.json()) == 1

    # Doctor slots
    resp = api_client.get(f'/api/doctors/{doctor.id}/slots/?date={slot.date}')
    assert resp.status_code == status.HTTP_200_OK
    slots = resp.json()
    assert any(s['id'] == slot.id for s in slots)


@pytest.mark.django_db
def test_booking_lifecycle_and_cancellation(api_client, setup_hospital_and_slot, user1):
    slot = setup_hospital_and_slot['slot']
    api_client.force_authenticate(user=user1)

    # 1. Book Slot
    booking_resp = api_client.post('/api/bookings/', {
        'slot_id': slot.id,
        'payment_id': 'PAY_TEST_LIFECYCLE_123'
    }, format='json')

    assert booking_resp.status_code == status.HTTP_201_CREATED
    booking_data = booking_resp.json()['booking']
    booking_id = booking_data['id']
    assert booking_data['status'] == 'confirmed'

    # Slot should now be booked
    slot.refresh_from_db()
    assert slot.status == 'booked'

    # 2. Get User Bookings
    my_bookings_resp = api_client.get('/api/users/me/bookings/')
    assert my_bookings_resp.status_code == status.HTTP_200_OK
    assert len(my_bookings_resp.json()) == 1

    # 3. Cancel Booking
    cancel_resp = api_client.delete(f'/api/bookings/{booking_id}/')
    assert cancel_resp.status_code == status.HTTP_200_OK

    # Slot should be reverted to available
    slot.refresh_from_db()
    assert slot.status == 'available'

    booking = Booking.objects.get(id=booking_id)
    assert booking.status == 'cancelled'
