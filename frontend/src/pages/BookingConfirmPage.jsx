import React, { useState } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { bookingsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { ShieldCheck, CreditCard, Clock, Calendar, Hospital, User, ArrowLeft, AlertCircle, CheckCircle2, Lock } from 'lucide-react';

export const BookingConfirmPage = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();

  const { doctor, slot, date } = location.state || {};

  const [paymentMethod, setPaymentMethod] = useState('razorpay_test');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  if (!doctor || !slot) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 bg-white rounded-2xl border border-slate-200 text-center shadow-card">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">No Active Slot Selected</h3>
        <p className="text-xs text-slate-500 mt-1">Please select a doctor and appointment time slot first.</p>
        <Link to="/" className="mt-4 inline-block px-4 py-2 bg-brand-600 text-white rounded-xl text-xs font-bold">
          Browse Hospitals
        </Link>
      </div>
    );
  }

  const formatSlotTime = (timeStr) => {
    try {
      const [h, m] = timeStr.split(':');
      const hour = parseInt(h, 10);
      const ampm = hour >= 12 ? 'PM' : 'AM';
      const formattedHour = hour % 12 || 12;
      return `${formattedHour}:${m} ${ampm}`;
    } catch {
      return timeStr;
    }
  };

  const handlePayAndConfirm = async () => {
    setError('');
    setProcessing(true);

    try {
      // 1. Get test Razorpay order
      const orderRes = await bookingsApi.createRazorpayOrder(slot.id);
      const orderData = orderRes.data;

      // 2. Mock payment confirmation / instant signature
      const paymentPayload = {
        slot_id: slot.id,
        payment_id: `PAY_RZP_TEST_${Date.now()}`,
        razorpay_order_id: orderData.order_id,
        razorpay_signature: `sig_mock_${Date.now()}`,
      };

      // 3. Dispatch atomic booking request (select_for_update locking)
      const bookingRes = await bookingsApi.create(paymentPayload);
      const confirmedBooking = bookingRes.data.booking;

      // 4. Navigate to success page
      navigate('/bookings/success', {
        state: { booking: confirmedBooking },
        replace: true,
      });

    } catch (err) {
      if (err.response?.status === 409) {
        setError('Slot Clash Detected: This slot was just booked by another patient. Please choose another slot.');
      } else {
        const msg = err.response?.data?.error?.message || 'Payment or booking confirmation failed. Please try again.';
        setError(msg);
      }
    } finally {
      setProcessing(false);
    }
  };

  const consultationFee = parseFloat(doctor.consultation_fee || 500);
  const platformFee = 0.00; // Free on Turna
  const totalAmount = consultationFee + platformFee;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        
        <Link
          to={`/doctors/${doctor.id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 transition-colors mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Change Slot Time</span>
        </Link>

        <div className="text-center sm:text-left mb-6">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Confirm Appointment & Booking Fee
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Review your booking details and complete the test fee checkout to lock your turn.
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-800 text-sm">
            <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Booking Unsuccessful</p>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          
          {/* Appointment Summary (2 cols) */}
          <div className="md:col-span-2 space-y-4">
            
            {/* Medical Facility & Doctor Card */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card">
              <div className="flex items-center gap-2 text-xs font-bold text-brand-700 uppercase tracking-wider mb-4">
                <Hospital className="w-4 h-4" />
                Appointment Allocation
              </div>

              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-700 font-bold text-xl flex-shrink-0">
                  {doctor.name[0]}
                </div>
                <div>
                  <h3 className="font-bold text-lg text-slate-900 leading-snug">
                    {doctor.name.startsWith('Dr.') ? doctor.name : `Dr. ${doctor.name}`}
                  </h3>
                  <p className="text-xs font-semibold text-brand-600">{doctor.specialization}</p>
                  <p className="text-xs text-slate-500 mt-1">
                    {doctor.hospital_name} ({doctor.hospital_city})
                  </p>
                </div>
              </div>

              {/* Time Details Grid */}
              <div className="mt-6 pt-4 border-t border-slate-100 grid grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Date</span>
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-brand-600" />
                    <span>{date}</span>
                  </div>
                </div>

                <div className="p-3 bg-slate-50 rounded-xl">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Allotted Slot</span>
                  <div className="font-bold text-slate-800 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-brand-600" />
                    <span>{formatSlotTime(slot.start_time)} - {formatSlotTime(slot.end_time)}</span>
                  </div>
                </div>
              </div>

              {/* Patient Details */}
              <div className="mt-4 p-3 bg-slate-50 rounded-xl flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-400" />
                  <div>
                    <span className="font-semibold text-slate-800">{user?.name || user?.username}</span>
                    <span className="text-slate-400 text-[11px] block">{user?.email}</span>
                  </div>
                </div>
                <span className="text-[11px] font-semibold text-brand-700 bg-brand-50 px-2 py-0.5 rounded-md">
                  Patient
                </span>
              </div>

            </div>

            {/* Payment Method Selector */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900 uppercase tracking-wider mb-4">
                <CreditCard className="w-4 h-4 text-brand-600" />
                Select Payment Method
              </div>

              <div className="space-y-3">
                <label className="flex items-center justify-between p-4 rounded-xl border-2 border-brand-600 bg-brand-50/40 cursor-pointer transition-all">
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      checked={paymentMethod === 'razorpay_test'}
                      onChange={() => setPaymentMethod('razorpay_test')}
                      className="text-brand-600 focus:ring-brand-500 h-4 w-4"
                    />
                    <div>
                      <p className="text-xs font-bold text-slate-900">Razorpay Test Sandbox (UPI / Cards / NetBanking)</p>
                      <p className="text-[11px] text-slate-500">Instant test transaction simulation</p>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    Test Mode
                  </span>
                </label>
              </div>

              <div className="mt-4 flex items-center gap-2 text-xs text-slate-400">
                <Lock className="w-3.5 h-3.5" />
                <span>256-bit encrypted secure transaction • Zero clash guarantee</span>
              </div>
            </div>

          </div>

          {/* Price Breakdown & CTA (1 col) */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-4">
              <h3 className="font-bold text-sm text-slate-900 uppercase tracking-wider pb-3 border-b border-slate-100">
                Price Breakdown
              </h3>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Doctor Consultation Fee</span>
                  <span className="font-semibold text-slate-900">₹{consultationFee.toFixed(2)}</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Turna Platform Fee</span>
                  <span className="font-semibold text-emerald-600">FREE</span>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Automated 30-Min Reminder</span>
                  <span className="font-semibold text-emerald-600">INCLUDED</span>
                </div>

                <div className="pt-3 border-t border-slate-100 flex justify-between text-sm font-extrabold text-slate-900">
                  <span>Total Payable</span>
                  <span className="text-brand-700 text-lg font-black">₹{totalAmount.toFixed(2)}</span>
                </div>
              </div>

              <button
                onClick={handlePayAndConfirm}
                disabled={processing}
                className="w-full mt-4 py-3.5 px-4 bg-brand-600 hover:bg-brand-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                {processing ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>Locking Slot & Processing...</span>
                  </div>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Pay ₹{totalAmount.toFixed(0)} & Book</span>
                  </>
                )}
              </button>

              <p className="text-[10px] text-center text-slate-400">
                Free cancellation up to 1 hour before appointment time with instant slot release.
              </p>
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};
