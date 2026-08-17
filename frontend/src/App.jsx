import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { ProtectedRoute } from './components/ProtectedRoute';

import { HospitalSearchPage } from './pages/HospitalSearchPage';
import { HospitalDetailPage } from './pages/HospitalDetailPage';
import { DepartmentDetailPage } from './pages/DepartmentDetailPage';
import { DoctorDetailPage } from './pages/DoctorDetailPage';
import { BookingConfirmPage } from './pages/BookingConfirmPage';
import { BookingSuccessPage } from './pages/BookingSuccessPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { AdminSlotsPage } from './pages/AdminSlotsPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans selection:bg-brand-500 selection:text-white">
          <Navbar />
          <main className="flex-1">
            <Routes>
              {/* Public Discovery Routes */}
              <Route path="/" element={<HospitalSearchPage />} />
              <Route path="/hospitals/:hospitalId" element={<HospitalDetailPage />} />
              <Route path="/departments/:departmentId" element={<DepartmentDetailPage />} />
              <Route path="/doctors/:doctorId" element={<DoctorDetailPage />} />
              
              {/* Auth Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Protected Patient Booking Routes */}
              <Route
                path="/bookings/confirm"
                element={
                  <ProtectedRoute>
                    <BookingConfirmPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/bookings/success"
                element={
                  <ProtectedRoute>
                    <BookingSuccessPage />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute>
                    <MyBookingsPage />
                  </ProtectedRoute>
                }
              />

              {/* Admin & Staff Routes */}
              <Route
                path="/admin/slots"
                element={
                  <ProtectedRoute>
                    <AdminSlotsPage />
                  </ProtectedRoute>
                }
              />

              {/* Fallback route */}
              <Route path="*" element={<HospitalSearchPage />} />
            </Routes>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
