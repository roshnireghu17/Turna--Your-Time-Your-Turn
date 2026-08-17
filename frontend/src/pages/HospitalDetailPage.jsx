import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { hospitalsApi } from '../services/api';
import { Hospital, MapPin, Phone, Star, ArrowLeft, Activity, Heart, Brain, Bone, Baby, Sparkles, Stethoscope, ChevronRight } from 'lucide-react';

export const HospitalDetailPage = () => {
  const { hospitalId } = useParams();
  const [hospital, setHospital] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchHospitalData();
  }, [hospitalId]);

  const fetchHospitalData = async () => {
    setLoading(true);
    setError('');
    try {
      const [hospRes, deptRes] = await Promise.all([
        hospitalsApi.getDetail(hospitalId),
        hospitalsApi.getDepartments(hospitalId)
      ]);
      setHospital(hospRes.data);
      setDepartments(deptRes.data);
    } catch (err) {
      setError('Failed to load hospital details. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const getDeptIcon = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes('cardio') || lower.includes('heart')) return <Heart className="w-6 h-6 text-rose-500" />;
    if (lower.includes('neuro') || lower.includes('brain')) return <Brain className="w-6 h-6 text-indigo-500" />;
    if (lower.includes('ortho') || lower.includes('bone')) return <Bone className="w-6 h-6 text-amber-500" />;
    if (lower.includes('pediatric') || lower.includes('child')) return <Baby className="w-6 h-6 text-sky-500" />;
    if (lower.includes('derma') || lower.includes('skin')) return <Sparkles className="w-6 h-6 text-purple-500" />;
    return <Stethoscope className="w-6 h-6 text-brand-500" />;
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium">Loading hospital departments...</p>
      </div>
    );
  }

  if (error || !hospital) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-card">
          <p className="text-rose-600 font-medium mb-4">{error || 'Hospital not found'}</p>
          <Link to="/" className="inline-flex items-center gap-2 px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-semibold">
            <ArrowLeft className="w-4 h-4" /> Back to Hospital Search
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      
      {/* Header Banner */}
      <div className="bg-slate-900 text-white pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto">
          
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors mb-6">
            <ArrowLeft className="w-4 h-4" />
            <span>Back to All Hospitals</span>
          </Link>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-500/30">
                  {hospital.city}
                </span>
                <div className="flex items-center gap-1 text-xs font-bold text-amber-400">
                  <Star className="w-3.5 h-3.5 fill-amber-400" />
                  <span>{hospital.rating} Rating</span>
                </div>
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
                {hospital.name}
              </h1>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-300">
                <span className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-brand-400" />
                  {hospital.address}
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-brand-400" />
                  {hospital.phone || '+91 800-TURNA'}
                </span>
              </div>
            </div>

            <div className="bg-slate-800/80 backdrop-blur-sm p-4 rounded-2xl border border-slate-700/60 flex items-center gap-4 flex-shrink-0">
              <div className="w-12 h-12 rounded-xl bg-brand-600/20 border border-brand-500/30 flex items-center justify-center text-brand-400">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Available Facilities</p>
                <p className="text-lg font-extrabold text-white">{departments.length} Clinical Departments</p>
              </div>
            </div>
          </div>

        </div>
      </div>

      {/* Departments Section */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200 shadow-card">
          <div className="mb-6">
            <h2 className="text-xl font-bold text-slate-900">Select Clinical Department</h2>
            <p className="text-xs text-slate-500 mt-1">
              Choose a medical discipline below to view certified consulting doctors and their real-time schedules.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {departments.map((dept) => (
              <Link
                key={dept.id}
                to={`/departments/${dept.id}`}
                className="p-5 rounded-2xl border border-slate-200 hover:border-brand-500 bg-slate-50/50 hover:bg-white hover:shadow-premium transition-all flex items-center justify-between group"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform flex-shrink-0">
                    {getDeptIcon(dept.name)}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 group-hover:text-brand-600 transition-colors text-base">
                      {dept.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                      {dept.description || 'Specialized clinical diagnostic & surgical consultation.'}
                    </p>
                    <div className="mt-2 text-[11px] font-semibold text-brand-600">
                      {dept.doctors_count || 'Multiple'} Specialist Doctors Available
                    </div>
                  </div>
                </div>

                <div className="p-2 rounded-xl bg-slate-100 group-hover:bg-brand-600 group-hover:text-white text-slate-500 transition-colors ml-3 flex-shrink-0">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};
