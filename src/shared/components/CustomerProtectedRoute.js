import React, { useEffect } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { apiRequest, getToken } from '../api/api';
import { useAuth } from '../context/AuthContext';

export default function CustomerProtectedRoute() {
  const location = useLocation();
  const token = getToken();
  const { user, openLogin } = useAuth();

  useEffect(() => {
    if (!token || user?.accountType !== 'customer') {
      openLogin(location.pathname);
      return;
    }
    apiRequest('/customers/me').catch(error => {
      if (error.status !== 401 && error.status !== 423) {
        console.error('Không thể xác minh phiên khách hàng:', error);
      }
    });
  }, [location.pathname, openLogin, token, user]);

  if (!token || user?.accountType !== 'customer') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
