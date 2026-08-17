import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor: Attach JWT Token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('turna_access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Handle Refresh / Errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refresh = localStorage.getItem('turna_refresh_token');
      if (refresh) {
        try {
          const res = await axios.post(`${API_BASE_URL}/auth/refresh/`, { refresh });
          const newAccess = res.data.access;
          localStorage.setItem('turna_access_token', newAccess);
          originalRequest.headers.Authorization = `Bearer ${newAccess}`;
          return api(originalRequest);
        } catch (refreshErr) {
          localStorage.removeItem('turna_access_token');
          localStorage.removeItem('turna_refresh_token');
          localStorage.removeItem('turna_user');
          window.location.href = '/login';
        }
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authApi = {
  register: (data) => api.post('/auth/register/', data),
  login: (data) => api.post('/auth/login/', data),
  getMe: () => api.get('/auth/me/'),
};

// Hospitals API
export const hospitalsApi = {
  list: (params) => api.get('/hospitals/', { params }),
  getDetail: (id) => api.get(`/hospitals/${id}/`),
  getDepartments: (id) => api.get(`/hospitals/${id}/departments/`),
};

// Doctors API
export const doctorsApi = {
  getDepartmentDoctors: (departmentId) => api.get(`/departments/${departmentId}/doctors/`),
  getDetail: (doctorId) => api.get(`/doctors/${doctorId}/`),
  getSlots: (doctorId, date) => api.get(`/doctors/${doctorId}/slots/`, { params: { date } }),
  createSchedule: (doctorId, data) => api.post(`/doctors/${doctorId}/schedule/`, data),
  toggleBlockSlot: (slotId, action) => api.patch(`/slots/${slotId}/block/`, { action }),
};

// Bookings API
export const bookingsApi = {
  create: (data) => api.post('/bookings/', data),
  listMyBookings: () => api.get('/users/me/bookings/'),
  getDetail: (id) => api.get(`/bookings/${id}/`),
  cancel: (id) => api.delete(`/bookings/${id}/`),
  createRazorpayOrder: (slotId) => api.post('/bookings/create-razorpay-order/', { slot_id: slotId }),
};

// System Health API
export const healthApi = {
  checkLiveness: () => axios.get('/healthz/'),
  checkReadiness: () => axios.get('/readyz/'),
};

export default api;
