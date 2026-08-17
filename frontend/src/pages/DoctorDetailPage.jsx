import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { doctorsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { format, addDays, isSameDay, parseISO } from 'date-fns';
import { Clock, Calendar, Star, MapPin, Award, ArrowLeft, CheckCircle2, AlertCircle, ShieldAlert, ChevronRight, Lock } from 'lucide-react';

export const DoctorDetailPage = () => {
  const { doctorId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();

  const [doctor, setDoctor] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [slots, setSlots] = useState([]);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loadingDoctor, setLoadingDoctor] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [error, setError] = useState('');
  const [timeFilter, setTimeFilter] = useState('all'); // all, morning, afternoon, evening

  // Generate next 30 days for date picker
  const dates = Array.from({ length: 30 }, (_, i) => addDays(new Date(), i));

  useEffect(() => {
    fetchDoctor();
  }, [doctorId]);

  useEffect(() => {
    if (doctor) {
      fetchSlots(selectedDate);
    }
  }, [doctor, selectedDate]);

  const fetchDoctor = async () => {
    setLoadingDoctor(true);
    try {
      const res = await doctorsApi.getDetail(doctorId);
      setDoctor(res.data);
    } catch (err) {
      setError('Doctor profile not found.');
    } finally {
      setLoadingDoctor(false);
    }
  };

  const fetchSlots = async (targetDate) => {
    setLoadingSlots(true);
    setSelectedSlot(null);
    try {
      const dateStr = format(targetDate, 'yyyy-MM-dd');
      const res = await doctorsApi.getSlots(doctorId, dateStr);
      setSlots(res.data);
    } catch (err) {
      setError('Unable to fetch time slots for this date.');
    } finally {
      setLoadingSlots(false);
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

  const filterSlots = (slotList) => {
    if (timeFilter === 'all') return slotList;
    return slotList.filter((s) => {
      const hour = parseInt(s.start_time.split(':')[0], 10);
      if (timeFilter === 'morning') return hour < 12;
      if (timeFilter === 'afternoon') return hour >= 12 && hour < 17;
      if (timeFilter === 'evening') return hour >= 17;
      return true;
    });
  };

  const handleProceedBooking = () => {
    if (!selectedSlot) return;
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: `/doctors/${doctorId}` } } });
      return;
    }
    navigate('/bookings/confirm', {
      state: {
        doctor,
        slot: selectedSlot,
        date: format(selectedDate, 'yyyy-MM-dd'),
      },
    });
  };

  if (loadingDoctor) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium">Loading doctor schedule & real-time slots...</p>
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 bg-white rounded-2xl text-center shadow-card">
        <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-slate-800">Doctor Profile Not Found</h3>
        <Link to="/" className="mt-4 inline-block text-xs font-bold text-brand-600">Return to Hospitals</Link>
      </div>
    );
  }

  const filteredSlots = filterSlots(slots);
  const availableSlotsCount = slots.filter((s) => s.status === 'available').length;

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      
      {/* Header Profile Section */}
      <div className="bg-slate-900 text-white pt-8 pb-12 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto">
          
          <Link
            to={`/departments/${doctor.department}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors mb-4"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Department Doctors</span>
          </Link>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-6">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden bg-slate-800 border-2 border-slate-700 shadow-md flex-shrink-0">
              {doctor.profile_image ? (
                <img src={doctor.profile_image} alt={doctor.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-brand-50 text-brand-600 font-bold text-2xl">
                  {doctor.name[0]}
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-500/30">
                  {doctor.specialization}
                </span>
                <span className="text-xs text-slate-400 font-medium">
                  {doctor.hospital_name} • {doctor.hospital_city}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {doctor.name.startsWith('Dr.') ? doctor.name : `Dr. ${doctor.name}`}
              </h1>
              <p className="text-xs text-slate-300 mt-1">{doctor.qualification}</p>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                <span className="flex items-center gap-1 text-amber-400 font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  {doctor.rating || '4.9'}
                </span>
                <span className="text-slate-300 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-brand-400" />
                  {doctor.experience_years} Years Experience
                </span>
                <span className="text-slate-300">
                  Consultation: <strong className="text-white font-bold">₹{parseFloat(doctor.consultation_fee).toFixed(0)}</strong>
                </span>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Interactive Booking Calendar & Slot Matrix */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-6">
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card space-y-6">
          
          {/* Step Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-brand-600" />
                Select Appointment Date & Time
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Turna reserves your slot in real-time. Clash prevention guarantees no double bookings.
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold">
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-brand-50 text-brand-700">
                <span className="w-2 h-2 rounded-full bg-brand-600"></span> Available ({availableSlotsCount})
              </span>
              <span className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-slate-500">
                <span className="w-2 h-2 rounded-full bg-slate-400"></span> Booked
              </span>
            </div>
          </div>

          {/* 30-Day Date Scroll Carousel */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Available Dates (Next 30 Days)
            </label>

            <div className="flex gap-2 overflow-x-auto pb-2 scroll-smooth no-scrollbar">
              {dates.map((dateItem, idx) => {
                const isSelected = isSameDay(dateItem, selectedDate);
                const isTodayDate = isSameDay(dateItem, new Date());

                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedDate(dateItem)}
                    className={`flex-shrink-0 w-20 py-3 rounded-2xl flex flex-col items-center justify-center transition-all border ${
                      isSelected
                        ? 'bg-slate-900 text-white border-slate-900 shadow-md scale-105'
                        : 'bg-white text-slate-700 hover:bg-slate-50 border-slate-200'
                    }`}
                  >
                    <span className="text-[10px] uppercase font-bold tracking-wider opacity-80">
                      {isTodayDate ? 'Today' : format(dateItem, 'EEE')}
                    </span>
                    <span className="text-lg font-extrabold my-0.5">
                      {format(dateItem, 'dd')}
                    </span>
                    <span className="text-[10px] font-medium opacity-80">
                      {format(dateItem, 'MMM')}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Time Filter Tabs */}
          <div className="flex items-center gap-2 pt-2">
            {[
              { id: 'all', label: 'All Slots' },
              { id: 'morning', label: 'Morning (9AM - 12PM)' },
              { id: 'afternoon', label: 'Afternoon (12PM - 5PM)' },
              { id: 'evening', label: 'Evening (5PM+)' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTimeFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  timeFilter === tab.id
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Slots Grid */}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
              Slots for {format(selectedDate, 'EEEE, MMMM dd, yyyy')}
            </div>

            {loadingSlots ? (
              <div className="py-12 flex flex-col items-center justify-center gap-2">
                <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
                <p className="text-xs text-slate-500 font-medium">Checking live slot availability...</p>
              </div>
            ) : filteredSlots.length === 0 ? (
              <div className="p-8 bg-slate-50 rounded-2xl text-center border border-slate-200">
                <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-bold text-slate-700">No Slots Available for this Date / Filter</p>
                <p className="text-xs text-slate-500 mt-1">Please select another date on the calendar above.</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                {filteredSlots.map((slot) => {
                  const isAvailable = slot.status === 'available';
                  const isBooked = slot.status === 'booked';
                  const isBlocked = slot.status === 'blocked';
                  const isSelected = selectedSlot?.id === slot.id;

                  return (
                    <button
                      key={slot.id}
                      disabled={!isAvailable}
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-3.5 rounded-xl border text-center transition-all flex flex-col items-center justify-center relative ${
                        isSelected
                          ? 'bg-brand-600 text-white border-brand-600 ring-2 ring-brand-600 ring-offset-2 shadow-md'
                          : isAvailable
                          ? 'bg-white text-slate-800 border-slate-200 hover:border-brand-500 hover:shadow-sm cursor-pointer'
                          : isBooked
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed opacity-60'
                          : 'bg-rose-50 text-rose-400 border-rose-200 cursor-not-allowed opacity-60'
                      }`}
                    >
                      <div className="text-xs font-bold tracking-tight">
                        {formatSlotTime(slot.start_time)}
                      </div>
                      <div className="text-[10px] mt-0.5 opacity-80">
                        to {formatSlotTime(slot.end_time)}
                      </div>

                      {/* Status Tag */}
                      <span className="text-[9px] uppercase font-bold tracking-wider mt-1.5">
                        {isAvailable ? (isSelected ? 'Selected' : 'Available') : isBooked ? 'Booked' : 'Unavailable'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

        </div>
      </div>

      {/* Sticky Bottom Booking Action Bar */}
      {selectedSlot && (
        <div className="fixed bottom-0 inset-x-0 bg-white border-t border-slate-200 shadow-2xl p-4 z-40 animate-in slide-in-from-bottom-5">
          <div className="max-w-6xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            
            <div className="flex items-center gap-3">
              <div className="w-11 h-11 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 flex-shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900">
                  {format(selectedDate, 'EEEE, MMM dd')} at {formatSlotTime(selectedSlot.start_time)}
                </p>
                <p className="text-[11px] text-slate-500">
                  Dr. {doctor.name} • {doctor.hospital_name} • Fee: ₹{parseFloat(doctor.consultation_fee).toFixed(0)}
                </p>
              </div>
            </div>

            <button
              onClick={handleProceedBooking}
              className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold text-sm rounded-xl shadow-lg shadow-brand-500/25 flex items-center justify-center gap-2 transition-all flex-shrink-0"
            >
              <span>Confirm & Pay (₹{parseFloat(doctor.consultation_fee).toFixed(0)})</span>
              <ChevronRight className="w-4 h-4" />
            </button>

          </div>
        </div>
      )}

    </div>
  );
};
