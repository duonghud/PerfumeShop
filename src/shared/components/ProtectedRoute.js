import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { apiRequest, getToken } from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute() {
  const location = useLocation();
  const token = getToken();
  const { user } = useAuth();

  useEffect(() => {
    if (!token || user?.accountType !== 'admin') return;
    apiRequest('/auth/personal').catch(error => {
      if (error.status !== 401 && error.status !== 423) {
        console.error('Không thể xác minh phiên quản trị viên:', error);
      }
    });
  }, [location.pathname, token, user]);

  if (!token || user?.accountType !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}