import pytest
from concurrent.futures import ThreadPoolExecutor
from rest_framework.test import APIClient
from django.db import connection
from doctors.models import Slot
from bookings.models import Booking

@pytest.mark.django_db(transaction=True)
def test_concurrent_slot_booking_clash_prevention(setup_hospital_and_slot, user1, user2):
    """
    Simulates two concurrent booking requests hitting the API for the EXACT same slot.
    Verifies that row-level locking (select_for_update inside transaction.atomic)
    allows precisely ONE request to succeed (201 Created) while the other receives
    a 409 Conflict error.
    """
    slot = setup_hospital_and_slot['slot']
    slot_id = slot.id

    results = []

    def make_booking_request(user, client_id):
        # Close connection to ensure each thread uses a fresh database connection
        connection.close()
        client = APIClient()
        client.force_authenticate(user=user)
        response = client.post(
            '/api/bookings/',
            {
                'slot_id': slot_id,
                'payment_id': f'PAY_CONCURRENT_THREAD_{client_id}'
            },
            format='json'
        )
        return {
            'client_id': client_id,
            'status_code': response.status_code,
            'data': response.json()
        }

    # Execute concurrent requests in parallel threads
    with ThreadPoolExecutor(max_workers=2) as executor:
        future1 = executor.submit(make_booking_request, user1, 1)
        future2 = executor.submit(make_booking_request, user2, 2)
        results = [future1.result(), future2.result()]

    status_codes = [r['status_code'] for r in results]
    
    # Assertions
    # Exactly one request must succeed with 201 Created
    assert status_codes.count(201) == 1, f"Expected exactly 1 success (201), got: {status_codes}"
    
    # Exactly one request must be rejected with 409 Conflict
    assert status_codes.count(409) == 1, f"Expected exactly 1 conflict (409), got: {status_codes}"

    # Verify database state integrity
    slot.refresh_from_db()
    assert slot.status == 'booked'
    assert Booking.objects.filter(slot=slot).count() == 1
