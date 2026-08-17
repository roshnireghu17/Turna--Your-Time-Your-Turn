import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('turna_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('turna_access_token');
    if (token) {
      authApi.getMe()
        .then((res) => {
          setUser(res.data.user);
          localStorage.setItem('turna_user', JSON.stringify(res.data.user));
        })
        .catch(() => {
          logout();
        })
        .finally(() => {
          setLoading(false);
        });
    } else {
      setLoading(false);
    }
  }, []);

  const login = async (email, password) => {
    const response = await authApi.login({ email, password });
    const { access, refresh, user: userData } = response.data;
    localStorage.setItem('turna_access_token', access);
    localStorage.setItem('turna_refresh_token', refresh);
    localStorage.setItem('turna_user', JSON.stringify(userData));
    setUser(userData);
    return response.data;
  };

  const register = async (formData) => {
    const response = await authApi.register(formData);
    const { access, refresh, user: userData } = response.data;
    localStorage.setItem('turna_access_token', access);
    localStorage.setItem('turna_refresh_token', refresh);
    localStorage.setItem('turna_user', JSON.stringify(userData));
    setUser(userData);
    return response.data;
  };

  const logout = () => {
    localStorage.removeItem('turna_access_token');
    localStorage.removeItem('turna_refresh_token');
    localStorage.removeItem('turna_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
