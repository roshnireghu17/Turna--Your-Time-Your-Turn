import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../services/api';
import { Calendar, Clock, Hospital, User, Trash2, AlertCircle, CheckCircle2, ChevronRight, Bell, Shield, ArrowLeft } from 'lucide-react';
import { Toast } from '../components/Toast';

export const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming'); // upcoming, past
  const [cancellingId, setCancellingId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    fetchBookings();
  }, []);

  const fetchBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingsApi.listMyBookings();
      setBookings(res.data);
    } catch (err) {
      setError('Failed to load appointments.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment? Your slot will be released for other patients.')) {
      return;
    }

    setCancellingId(bookingId);
    try {
      await bookingsApi.cancel(bookingId);
      setToast({
        type: 'success',
        message: 'Appointment cancelled successfully. Slot reverted to available.'
      });
      // Refresh list
      fetchBookings();
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Failed to cancel appointment.';
      setToast({ type: 'error', message: msg });
    } finally {
      setCancellingId(null);
    }
  };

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

  const todayStr = new Date().toISOString().split('T')[0];

  const upcomingBookings = bookings.filter(
    (b) => b.status === 'confirmed' && b.slot.date >= todayStr
  );

  const pastOrCancelledBookings = bookings.filter(
    (b) => b.status === 'cancelled' || b.status === 'completed' || (b.status === 'confirmed' && b.slot.date < todayStr)
  );

  const displayedList = activeTab === 'upcoming' ? upcomingBookings : pastOrCancelledBookings;

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 pb-24">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="max-w-4xl mx-auto">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              My Appointments
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Manage your confirmed consultations, reminder statuses, and schedule changes.
            </p>
          </div>

          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all"
          >
            <Calendar className="w-4 h-4" />
            <span>Book New Appointment</span>
          </Link>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 mb-6 gap-2">
          <button
            onClick={() => setActiveTab('upcoming')}
            className={`pb-3 px-4 text-xs font-bold transition-all relative ${
              activeTab === 'upcoming'
                ? 'text-brand-600 border-b-2 border-brand-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Upcoming Appointments ({upcomingBookings.length})
          </button>
          <button
            onClick={() => setActiveTab('past')}
            className={`pb-3 px-4 text-xs font-bold transition-all relative ${
              activeTab === 'past'
                ? 'text-brand-600 border-b-2 border-brand-600'
                : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Past & Cancelled ({pastOrCancelledBookings.length})
          </button>
        </div>

        {/* List Content */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs text-slate-500 font-medium">Fetching appointment records...</p>
          </div>
        ) : displayedList.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-card">
            <Calendar className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-800">
              {activeTab === 'upcoming' ? 'No Upcoming Appointments' : 'No Past Appointments Found'}
            </h3>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {activeTab === 'upcoming'
                ? 'You do not have any pending doctor visits scheduled. Explore hospitals to book your slot.'
                : 'Any completed or cancelled consultations will appear here.'}
            </p>
            {activeTab === 'upcoming' && (
              <Link
                to="/"
                className="mt-4 inline-block px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-brand-600 transition-colors"
              >
                Find a Hospital Now
              </Link>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {displayedList.map((item) => {
              const isConfirmed = item.status === 'confirmed';
              const isCancelled = item.status === 'cancelled';
              const isCompleted = item.status === 'completed';

              return (
                <div
                  key={item.id}
                  className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card hover:shadow-premium transition-all flex flex-col md:flex-row md:items-center justify-between gap-6"
                >
                  <div className="flex items-start gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-700 font-bold text-xl flex-shrink-0">
                      {item.doctor.name[0]}
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span
                          className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-md ${
                            isConfirmed
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : isCancelled
                              ? 'bg-rose-50 text-rose-700 border border-rose-200'
                              : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {item.status.toUpperCase()}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">Ref #{item.id}</span>
                      </div>

                      <h3 className="font-bold text-base text-slate-900 leading-snug">
                        Dr. {item.doctor.name}
                      </h3>
                      <p className="text-xs font-semibold text-brand-600">{item.doctor.specialization}</p>

                      <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                        <Hospital className="w-3.5 h-3.5 text-slate-400" />
                        <span>{item.hospital.name} ({item.hospital.city})</span>
                      </p>
                    </div>
                  </div>

                  {/* Slot & Action Details */}
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-4 md:pt-0 border-t md:border-t-0 border-slate-100">
                    <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1 sm:min-w-[170px]">
                      <div className="flex items-center gap-1.5 font-bold text-slate-800">
                        <Calendar className="w-3.5 h-3.5 text-brand-600" />
                        <span>{item.slot.date}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Clock className="w-3.5 h-3.5 text-brand-600" />
                        <span>{formatSlotTime(item.slot.start_time)} - {formatSlotTime(item.slot.end_time)}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 pt-1 flex items-center gap-1">
                        <Bell className="w-3 h-3 text-sky-500" />
                        <span>Reminder: 30m before</span>
                      </div>
                    </div>

                    {isConfirmed && (
                      <button
                        onClick={() => handleCancelBooking(item.id)}
                        disabled={cancellingId === item.id}
                        className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50"
                      >
                        {cancellingId === item.id ? (
                          <span>Cancelling...</span>
                        ) : (
                          <>
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Cancel Turn</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </div>
    </div>
  );
};
