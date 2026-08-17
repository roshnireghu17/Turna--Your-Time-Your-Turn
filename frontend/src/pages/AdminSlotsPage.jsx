import React, { useState, useEffect } from 'react';
import { hospitalsApi, doctorsApi } from '../services/api';
import { Shield, Calendar, Clock, AlertTriangle, CheckCircle, Ban, RefreshCw, User } from 'lucide-react';
import { format, addDays } from 'date-fns';
import { Toast } from '../components/Toast';

export const AdminSlotsPage = () => {
  const [hospitals, setHospitals] = useState([]);
  const [selectedHospital, setSelectedHospital] = useState('');
  const [departments, setDepartments] = useState([]);
  const [selectedDept, setSelectedDept] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [selectedDoctor, setSelectedDoctor] = useState(null);
  
  const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [slots, setSlots] = useState([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [toast, setToast] = useState(null);

  useEffect(() => {
    loadHospitals();
  }, []);

  const loadHospitals = async () => {
    try {
      const res = await hospitalsApi.list();
      setHospitals(res.data);
      if (res.data.length > 0) {
        setSelectedHospital(res.data[0].id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedHospital) {
      loadDepartments(selectedHospital);
    }
  }, [selectedHospital]);

  const loadDepartments = async (hospId) => {
    try {
      const res = await hospitalsApi.getDepartments(hospId);
      setDepartments(res.data);
      if (res.data.length > 0) {
        setSelectedDept(res.data[0].id);
      } else {
        setDoctors([]);
        setSelectedDoctor(null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedDept) {
      loadDoctors(selectedDept);
    }
  }, [selectedDept]);

  const loadDoctors = async (deptId) => {
    try {
      const res = await doctorsApi.getDepartmentDoctors(deptId);
      setDoctors(res.data);
      if (res.data.length > 0) {
        setSelectedDoctor(res.data[0]);
      } else {
        setSelectedDoctor(null);
        setSlots([]);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (selectedDoctor) {
      loadSlots(selectedDoctor.id, selectedDate);
    }
  }, [selectedDoctor, selectedDate]);

  const loadSlots = async (docId, dateStr) => {
    setLoadingSlots(true);
    try {
      const res = await doctorsApi.getSlots(docId, dateStr);
      setSlots(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingSlots(false);
    }
  };

  const handleToggleBlock = async (slot) => {
    if (slot.status === 'booked') {
      setToast({ type: 'error', message: 'Cannot block an already-booked slot.' });
      return;
    }

    const newAction = slot.status === 'blocked' ? 'unblock' : 'block';
    try {
      await doctorsApi.toggleBlockSlot(slot.id, newAction);
      setToast({
        type: 'success',
        message: `Slot successfully marked as ${newAction === 'block' ? 'Blocked' : 'Available'}.`
      });
      loadSlots(selectedDoctor.id, selectedDate);
    } catch (err) {
      const msg = err.response?.data?.error?.message || 'Failed to update slot status.';
      setToast({ type: 'error', message: msg });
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

  return (
    <div className="min-h-screen bg-slate-50 py-10 px-4 sm:px-6 lg:px-8 pb-24">
      {toast && <Toast type={toast.type} message={toast.message} onClose={() => setToast(null)} />}

      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2 py-0.5 rounded bg-brand-100 text-brand-800 font-bold text-[10px] uppercase tracking-wider">
                Staff Control
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Shield className="w-7 h-7 text-brand-600" />
              Doctor Schedule & Slot Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Admin interface to manage doctor availability, mark leave blocks, and inspect generated slots.
            </p>
          </div>

          <a
            href="/admin/"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-bold transition-colors"
          >
            Django Admin Portal
          </a>
        </div>

        {/* Selection Filters */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              1. Select Hospital
            </label>
            <select
              value={selectedHospital}
              onChange={(e) => setSelectedHospital(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {hospitals.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name} ({h.city})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              2. Department
            </label>
            <select
              value={selectedDept}
              onChange={(e) => setSelectedDept(e.target.value)}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
              3. Consulting Doctor
            </label>
            <select
              value={selectedDoctor?.id || ''}
              onChange={(e) => {
                const doc = doctors.find((d) => d.id === parseInt(e.target.value, 10));
                setSelectedDoctor(doc || null);
              }}
              className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-500"
            >
              {doctors.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  Dr. {doc.name} ({doc.specialization})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Date Selector & Slot Blocking Grid */}
        {selectedDoctor && (
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-card space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-brand-50 border border-brand-200 flex items-center justify-center text-brand-600 font-bold">
                  {selectedDoctor.name[0]}
                </div>
                <div>
                  <h3 className="font-bold text-base text-slate-900">
                    Dr. {selectedDoctor.name}
                  </h3>
                  <p className="text-xs text-slate-500">{selectedDoctor.specialization}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-600">Target Date:</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>

            {/* Slots Grid */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Doctor Slots on {selectedDate} ({slots.length} total)
                </span>
                <span className="text-[11px] text-slate-500">
                  Click any available/blocked slot to toggle doctor unavailability
                </span>
              </div>

              {loadingSlots ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <div className="w-8 h-8 border-3 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
                  <p className="text-xs text-slate-500">Loading slots...</p>
                </div>
              ) : slots.length === 0 ? (
                <div className="p-8 bg-slate-50 rounded-2xl text-center border border-slate-200">
                  <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                  <p className="text-xs font-bold text-slate-700">No Slots Configured for this Date</p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
                  {slots.map((slot) => {
                    const isAvail = slot.status === 'available';
                    const isBooked = slot.status === 'booked';
                    const isBlocked = slot.status === 'blocked';

                    return (
                      <div
                        key={slot.id}
                        className={`p-3 rounded-xl border text-center flex flex-col items-center justify-between gap-2 transition-all ${
                          isAvail
                            ? 'bg-emerald-50/60 border-emerald-200'
                            : isBooked
                            ? 'bg-slate-100 border-slate-200 opacity-75'
                            : 'bg-rose-50 border-rose-200'
                        }`}
                      >
                        <div>
                          <div className="text-xs font-bold text-slate-900">
                            {formatSlotTime(slot.start_time)}
                          </div>
                          <span
                            className={`text-[9px] uppercase font-bold px-1.5 py-0.2 rounded mt-1 inline-block ${
                              isAvail
                                ? 'bg-emerald-100 text-emerald-800'
                                : isBooked
                                ? 'bg-slate-200 text-slate-700'
                                : 'bg-rose-200 text-rose-800'
                            }`}
                          >
                            {slot.status}
                          </span>
                        </div>

                        {!isBooked ? (
                          <button
                            onClick={() => handleToggleBlock(slot)}
                            className={`w-full py-1 px-2 rounded-lg text-[10px] font-bold transition-colors ${
                              isBlocked
                                ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                : 'bg-rose-600 hover:bg-rose-700 text-white'
                            }`}
                          >
                            {isBlocked ? 'Unblock' : 'Block Slot'}
                          </button>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">Booked by Patient</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
