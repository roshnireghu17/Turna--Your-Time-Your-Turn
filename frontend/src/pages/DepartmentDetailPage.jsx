import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doctorsApi } from '../services/api';
import { User, Star, Award, Calendar, ArrowLeft, ChevronRight, Stethoscope, Clock } from 'lucide-react';

export const DepartmentDetailPage = () => {
  const { departmentId } = useParams();
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchDoctors();
  }, [departmentId]);

  const fetchDoctors = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await doctorsApi.getDepartmentDoctors(departmentId);
      setDoctors(res.data);
    } catch (err) {
      setError('Unable to load doctors for this department.');
    } finally {
      setLoading(false);
    }
  };

  const firstDoctor = doctors[0];

  if (loading) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm text-slate-500 font-medium">Loading department specialists...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      
      {/* Header */}
      <div className="bg-slate-900 text-white pt-10 pb-16 px-4 sm:px-6 lg:px-8 border-b border-slate-800">
        <div className="max-w-6xl mx-auto">
          
          <Link
            to={firstDoctor ? `/hospitals/${firstDoctor.hospital_id}` : '/'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-white transition-colors mb-6"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Hospital</span>
          </Link>

          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-brand-500/20 text-brand-300 text-xs font-bold border border-brand-500/30">
                {firstDoctor?.hospital_name || 'Hospital Department'}
              </span>
              <span className="text-slate-400 text-xs">• {firstDoctor?.hospital_city}</span>
            </div>

            <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
              {firstDoctor?.department_name || 'Department Doctors'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-2">
              Choose your doctor to view open slots, consult fees, and secure guaranteed appointment time.
            </p>
          </div>

        </div>
      </div>

      {/* Doctors List */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        {error ? (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl">
            {error}
          </div>
        ) : doctors.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 shadow-card">
            <Stethoscope className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-800">No Doctors Listed Yet</h3>
            <p className="text-xs text-slate-500 mt-1">Please check back shortly or choose another department.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {doctors.map((doc) => (
              <div
                key={doc.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-card hover:shadow-premium transition-all p-6 flex flex-col justify-between"
              >
                <div>
                  {/* Doctor Profile Header */}
                  <div className="flex items-start gap-4">
                    <div className="relative w-16 h-16 rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 flex-shrink-0">
                      {doc.profile_image ? (
                        <img src={doc.profile_image} alt={doc.name} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-brand-50 text-brand-600 font-bold text-xl">
                          {doc.name[0]}
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-lg text-slate-900 truncate">
                          {doc.name.startsWith('Dr.') ? doc.name : `Dr. ${doc.name}`}
                        </h3>
                        <div className="flex items-center gap-1 text-xs font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md flex-shrink-0">
                          <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                          <span>{doc.rating || '4.9'}</span>
                        </div>
                      </div>

                      <p className="text-xs font-semibold text-brand-600 mt-0.5">{doc.specialization}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">{doc.qualification}</p>
                    </div>
                  </div>

                  {/* Highlights */}
                  <div className="grid grid-cols-2 gap-2 my-4 py-3 border-y border-slate-100 text-xs">
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Award className="w-4 h-4 text-slate-400" />
                      <span>{doc.experience_years} Years Exp</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-slate-600">
                      <Clock className="w-4 h-4 text-slate-400" />
                      <span>30 Mins / Slot</span>
                    </div>
                  </div>

                  {/* Bio */}
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {doc.bio || 'Expert clinical consultant dedicated to patient safety and evidence-based care.'}
                  </p>
                </div>

                {/* Footer & CTA */}
                <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-slate-400 block">Consultation Fee</span>
                    <span className="text-base font-extrabold text-slate-900">
                      ₹{parseFloat(doc.consultation_fee).toFixed(0)}
                    </span>
                  </div>

                  <Link
                    to={`/doctors/${doc.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white text-xs font-bold shadow-md shadow-brand-500/20 transition-all"
                  >
                    <Calendar className="w-4 h-4" />
                    <span>View Available Slots</span>
                  </Link>
                </div>

              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
