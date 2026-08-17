from django.urls import path
from .views import (
    BookingListCreateView,
    BookingDetailView,
    UserBookingsView,
    CreateRazorpayOrderView
)

urlpatterns = [
    path('bookings/', BookingListCreateView.as_view(), name='booking-list-create'),
    path('bookings/<int:booking_id>/', BookingDetailView.as_view(), name='booking-detail'),
    path('bookings/create-razorpay-order/', CreateRazorpayOrderView.as_view(), name='booking-razorpay-order'),
    path('users/me/bookings/', UserBookingsView.as_view(), name='user-bookings'),
]
