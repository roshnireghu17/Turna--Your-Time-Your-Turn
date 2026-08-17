import React from 'react';
import { useLocation, Link, Navigate } from 'react-router-dom';
import { CheckCircle2, Clock, Calendar, Hospital, User, Bell, ArrowRight, Download, QrCode } from 'lucide-react';

export const BookingSuccessPage = () => {
  const location = useLocation();
  const booking = location.state?.booking;

  if (!booking) {
    return <Navigate to="/my-bookings" replace />;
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

  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 flex items-center justify-center">
      <div className="max-w-xl w-full">
        
        {/* Success Card */}
        <div className="bg-white rounded-3xl p-8 border border-slate-200 shadow-premium text-center relative overflow-hidden">
          
          {/* Decorative Background Glow */}
          <div className="absolute top-0 inset-x-0 h-2 bg-gradient-to-r from-teal-400 to-brand-600"></div>

          <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-4 animate-in zoom-in">
            <CheckCircle2 className="w-9 h-9" />
          </div>

          <span className="text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            Booking Confirmed & Guaranteed
          </span>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 mt-3 tracking-tight">
            Your Turn is Reserved!
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-sm mx-auto">
            Your consultation has been locked in the Turna system. No long hospital queues.
          </p>

          {/* Allotted Time Highlight Box */}
          <div className="mt-6 p-5 bg-gradient-to-br from-brand-50 to-teal-50/60 rounded-2xl border border-brand-200/80 text-left space-y-3">
            <div className="flex items-center justify-between pb-3 border-b border-brand-200/60">
              <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-800">
                Allotted Appointment Window
              </span>
              <span className="text-xs font-bold text-brand-700">Ref #{booking.id}</span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-brand-600 text-white flex items-center justify-center flex-shrink-0 shadow-sm">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-lg font-black text-slate-900 leading-tight">
                  {formatSlotTime(booking.slot.start_time)} - {formatSlotTime(booking.slot.end_time)}
                </p>
                <p className="text-xs font-semibold text-brand-700">
                  {booking.slot.date}
                </p>
              </div>
            </div>
          </div>

          {/* Doctor & Hospital Details */}
          <div className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100 text-left text-xs space-y-2">
            <div className="flex justify-between">
              <span className="text-slate-500">Consulting Doctor:</span>
              <span className="font-bold text-slate-900">Dr. {booking.doctor.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Specialization:</span>
              <span className="font-semibold text-brand-600">{booking.doctor.specialization}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Hospital:</span>
              <span className="font-semibold text-slate-900">{booking.hospital.name} ({booking.hospital.city})</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Payment ID:</span>
              <span className="font-mono text-slate-600 text-[11px]">{booking.payment_id || 'PAY_SUCCESS'}</span>
            </div>
          </div>

          {/* Automated Reminder Alert Notice */}
          <div className="mt-5 p-3.5 bg-sky-50 border border-sky-200 rounded-2xl flex items-start gap-3 text-left">
            <Bell className="w-5 h-5 text-sky-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-sky-950">Automated Reminder Scheduled</p>
              <p className="text-[11px] text-sky-800 mt-0.5 leading-snug">
                Turna's background notification engine will send a reminder to <strong>{booking.user.email}</strong> 30 minutes before your scheduled appointment time.
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 pt-6 border-t border-slate-100 flex flex-col sm:flex-row gap-3">
            <Link
              to="/my-bookings"
              className="flex-1 py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-md"
            >
              <span>View My Appointments</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/"
              className="py-3 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors"
            >
              Book Another
            </Link>
          </div>

        </div>

      </div>
    </div>
  );
};
