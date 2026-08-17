import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { hospitalsApi } from '../services/api';
import { Search, MapPin, Star, Hospital, ChevronRight, Phone, ShieldCheck, Clock, Sparkles } from 'lucide-react';

export const HospitalSearchPage = () => {
  const [hospitals, setHospitals] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const cities = ['All Cities', 'Bengaluru', 'Gurugram', 'Delhi', 'Mumbai'];

  useEffect(() => {
    fetchHospitals();
  }, [selectedCity]);

  const fetchHospitals = async (query = searchQuery) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (query.trim()) params.search = query.trim();
      if (selectedCity && selectedCity !== 'All Cities') params.city = selectedCity;

      const res = await hospitalsApi.list(params);
      setHospitals(res.data);
    } catch (err) {
      setError('Unable to load hospitals. Please ensure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    fetchHospitals(searchQuery);
  };

  return (
    <div className="min-h-screen pb-16">
      
      {/* Hero Section */}
      <div className="relative bg-gradient-to-b from-slate-900 via-slate-900 to-slate-800 text-white pt-16 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden">
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#0d9488_1px,transparent_1px)] [background-size:16px_16px]"></div>
        
        <div className="relative max-w-5xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-500/10 border border-brand-400/30 text-brand-300 text-xs font-semibold uppercase tracking-wider mb-5">
            <Sparkles className="w-3.5 h-3.5 text-brand-400" />
            Turna Healthcare Scheduling
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white mb-4 leading-tight">
            Your Time. <span className="text-transparent bg-clip-text bg-gradient-to-r from-brand-400 to-teal-200">Your Turn.</span>
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-slate-300 font-normal leading-relaxed mb-8">
            Zero queue waiting. Instant guaranteed appointment slots at premier hospitals with atomic clash prevention.
          </p>

          {/* Search & City Filter Bar */}
          <form onSubmit={handleSearchSubmit} className="max-w-3xl mx-auto bg-white p-2 sm:p-2.5 rounded-2xl shadow-2xl flex flex-col sm:flex-row gap-2 border border-slate-100">
            <div className="relative flex-1">
              <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                <Search className="w-5 h-5" />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search hospital name, department, or specialist..."
                className="w-full pl-10 pr-4 py-3 bg-transparent text-slate-900 text-sm focus:outline-none placeholder-slate-400"
              />
            </div>

            <div className="sm:border-l sm:border-slate-200 pl-1 pr-1 flex items-center">
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                aria-label="Filter by City"
                className="w-full sm:w-auto py-3 px-3 bg-transparent text-slate-700 text-sm font-medium focus:outline-none cursor-pointer"
              >
                {cities.map((c) => (
                  <option key={c} value={c} className="text-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="px-6 py-3 bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm rounded-xl shadow-md shadow-brand-500/25 transition-all flex items-center justify-center gap-2 flex-shrink-0"
            >
              <span>Search</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </form>

          {/* Quick Value Props */}
          <div className="mt-8 flex flex-wrap justify-center items-center gap-6 text-xs text-slate-300">
            <span className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-brand-400" /> Guaranteed Slot Locks</span>
            <span className="flex items-center gap-1.5"><Clock className="w-4 h-4 text-brand-400" /> 30-Min Real-time Alerts</span>
            <span className="flex items-center gap-1.5"><Hospital className="w-4 h-4 text-brand-400" /> Verified Medical Centers</span>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8">
        
        {/* City Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 no-scrollbar">
          {cities.map((city) => (
            <button
              key={city}
              onClick={() => setSelectedCity(city)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shadow-sm ${
                (selectedCity === city || (!selectedCity && city === 'All Cities'))
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {city}
            </button>
          ))}
        </div>

        {/* Status Messages */}
        {error && (
          <div className="my-6 p-4 bg-rose-50 border border-rose-200 text-rose-800 text-sm rounded-xl">
            {error}
          </div>
        )}

        {/* Hospitals Grid */}
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center gap-3">
            <div className="w-10 h-10 border-4 border-brand-600 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-sm font-medium text-slate-500">Searching partner medical centers...</p>
          </div>
        ) : hospitals.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 text-center border border-slate-200 mt-4 shadow-sm">
            <Hospital className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-lg font-bold text-slate-800">No Hospitals Found</h3>
            <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">
              No matching medical facilities found for "{searchQuery}". Try selecting a different city or clearing search filters.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-4">
            {hospitals.map((hospital) => (
              <div
                key={hospital.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-card hover:shadow-premium hover:-translate-y-0.5 transition-all flex flex-col overflow-hidden group"
              >
                {/* Hospital Header Image */}
                <div className="relative h-44 bg-slate-100 overflow-hidden">
                  <img
                    src={hospital.image_url || 'https://images.unsplash.com/photo-1587351021759-3e566b6af7cc?auto=format&fit=crop&w=800&q=80'}
                    alt={hospital.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent"></div>
                  
                  {/* Rating Badge */}
                  <div className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-white/95 backdrop-blur-md shadow-sm flex items-center gap-1 text-xs font-bold text-slate-900">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                    <span>{hospital.rating || '4.8'}</span>
                  </div>

                  {/* City Pill */}
                  <div className="absolute bottom-3 left-3 px-2.5 py-1 rounded-md bg-black/50 backdrop-blur-md text-white text-xs font-medium flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-brand-400" />
                    <span>{hospital.city}</span>
                  </div>
                </div>

                {/* Details */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h3 className="font-bold text-lg text-slate-900 group-hover:text-brand-600 transition-colors leading-snug">
                      {hospital.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">
                      {hospital.address}
                    </p>
                  </div>

                  {/* Departments Tag Cloud */}
                  <div>
                    <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                      Key Departments ({hospital.departments?.length || 0})
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {hospital.departments?.slice(0, 3).map((dept) => (
                        <span
                          key={dept.id}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium"
                        >
                          {dept.name}
                        </span>
                      ))}
                      {(hospital.departments?.length || 0) > 3 && (
                        <span className="px-2 py-0.5 rounded-md bg-brand-50 text-brand-700 text-[11px] font-semibold">
                          +{hospital.departments.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>

                  {/* CTA Action */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div className="text-xs text-slate-500 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-slate-400" />
                      <span>{hospital.phone || '24/7 Helpline'}</span>
                    </div>

                    <Link
                      to={`/hospitals/${hospital.id}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-brand-600 text-white text-xs font-bold transition-all shadow-sm"
                    >
                      <span>View Hospital</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

    </div>
  );
};
