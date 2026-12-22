import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  getToken,
  loginApi,
  customerLoginApi,
  customerRegisterApi,
  SESSION_INVALID_EVENT,
} from '../api/api';

const AuthContext = createContext();

const tokenHasExpired = (token) => {
  if (!token) return true;
  try {
    const payload = token.split('.')[1];
    if (!payload) return false;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(window.atob(normalized));
    return typeof decoded.exp === 'number' && decoded.exp * 1000 <= Date.now();
  } catch {
    return false;
  }
};

const readInitialUser = () => {
  const sessionType = sessionStorage.getItem('synpe_session_type');
  const hasScopedSession = localStorage.getItem('synpe_admin_token')
    || localStorage.getItem('synpe_customer_token');
  const saved = sessionType === 'admin' || sessionType === 'customer'
    ? localStorage.getItem(`synpe_${sessionType}_user`)
    : hasScopedSession ? null : localStorage.getItem('synpe_user');
  if (!saved) return null;
  try {
    return JSON.parse(saved);
  } catch (error) {
    console.error('Lỗi parse user từ localStorage', error);
    return null;
  }
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readInitialUser);
  const [authModal, setAuthModal] = useState({ open: false, mode: 'login' });

  useEffect(() => {
    const invalidateSession = (event) => {
      const accountType = event.detail?.accountType;
      setUser((current) => {
        if (!current || current.accountType !== accountType) return current;
        return null;
      });
      setAuthModal((current) => accountType === 'customer'
        ? { ...current, open: true, mode: 'login' }
        : current);
    };
    window.addEventListener(SESSION_INVALID_EVENT, invalidateSession);
    return () => window.removeEventListener(SESSION_INVALID_EVENT, invalidateSession);
  }, []);

  useEffect(() => {
    const token = getToken();
    if (token && tokenHasExpired(token)) {
      const accountType = sessionStorage.getItem('synpe_session_type');
      if (accountType === 'admin' || accountType === 'customer') {
        localStorage.removeItem(`synpe_${accountType}_token`);
        localStorage.removeItem(`synpe_${accountType}_user`);
        sessionStorage.removeItem('synpe_session_type');
      }
      setUser(null);
      if (accountType !== 'admin' && accountType !== 'customer') {
        localStorage.removeItem('synpe_user');
        localStorage.removeItem('synpe_token');
        localStorage.removeItem('token');
      }
    }
  }, []);

  const persistLogin = (result, email, accountType) => {
    const payload = result?.data || result?.payload || result?.customer || result?.user || result?.admin || result;
    const token = payload?.token || payload?.accessToken || payload?.access_token
      || result?.token || result?.accessToken || result?.access_token;
    if (!token) {
      return { ok: false, error: 'Không nhận được mã token từ hệ thống!' };
    }

    const name = String(payload.fullName || payload.name || payload.username || email.split('@')[0]);
    const avatarCandidate = payload.avatarUrl || payload.avatar || payload.profileImage;
    const avatarUrl = typeof avatarCandidate === 'string'
      && /^(https?:\/\/|data:image\/|\/|\.\/|[^ ]+\.(png|jpe?g|gif|webp|svg)(\?.*)?$)/i.test(avatarCandidate)
      && !/(placeholder|default-avatar|avatar-default)/i.test(avatarCandidate)
      ? avatarCandidate
      : null;
    const roleCandidate = payload.roleName || payload.position || payload.role || payload.roles;
    const role = typeof roleCandidate === 'string'
      ? roleCandidate
      : Array.isArray(roleCandidate)
        ? roleCandidate.map((item) => typeof item === 'string' ? item : item?.authority || item?.name).filter(Boolean).join(', ')
        : roleCandidate?.name || (accountType === 'customer' ? 'Khách hàng' : 'Quản trị viên');
    const safeUser = {
      email: payload.email || email,
      name,
      avatar: name.charAt(0).toUpperCase(),
      avatarUrl,
      role,
      accountType,
      adminId: payload.adminId ?? (accountType === 'admin' ? payload.id ?? null : null),
      customerId: payload.customerId ?? (accountType === 'customer' ? payload.id ?? null : null),
      phone: payload.phone ?? null,
      createdAt: payload.createdAt ?? payload.createdDate ?? payload.created_at ?? null,
    };

    setUser(safeUser);
    sessionStorage.setItem('synpe_session_type', accountType);
    localStorage.setItem(`synpe_${accountType}_user`, JSON.stringify(safeUser));
    localStorage.setItem(`synpe_${accountType}_token`, token);
    setAuthModal({ open: false, mode: 'login' });
    return { ok: true };
  };

  const login = async (email, password) => {
    try {
      const result = await loginApi(email, password);
      return persistLogin(result, email, 'admin');
    } catch (error) {
      const errorMsg = error.response?.data || error.message || 'Đăng nhập thất bại';
      return { ok: false, error: typeof errorMsg === 'string' ? errorMsg : 'Email hoặc mật khẩu không chính xác' };
    }
  };

  const customerLogin = async (email, password) => {
    try {
      const result = await customerLoginApi(email, password);
      return persistLogin(result, email, 'customer');
    } catch (error) {
      const errorMsg = error.response?.data || error.message || 'Đăng nhập thất bại';
      return { ok: false, error: typeof errorMsg === 'string' ? errorMsg : 'Email hoặc mật khẩu không chính xác' };
    }
  };

  const register = async (name, phone, email, password) => {
    try {
      await customerRegisterApi(name, phone, email, password);
      return await customerLogin(email, password);
    } catch (error) {
      const errorMsg = error.response?.data || error.message || 'Đăng ký thất bại';
      return { ok: false, error: typeof errorMsg === 'string' ? errorMsg : 'Đăng ký thất bại' };
    }
  };

  const logout = () => { 
    const accountType = user?.accountType;
    setUser(null); 
    if (accountType === 'admin' || accountType === 'customer') {
      localStorage.removeItem(`synpe_${accountType}_token`);
      localStorage.removeItem(`synpe_${accountType}_user`);
      if (sessionStorage.getItem('synpe_session_type') === accountType) {
        sessionStorage.removeItem('synpe_session_type');
      }
      try {
        const legacyUser = JSON.parse(localStorage.getItem('synpe_user') || 'null');
        if (legacyUser?.accountType === accountType) {
          localStorage.removeItem('synpe_user');
          localStorage.removeItem('synpe_token');
          localStorage.removeItem('token');
        }
      } catch {
        localStorage.removeItem('synpe_user');
      }
    } else {
      localStorage.removeItem('synpe_user');
      localStorage.removeItem('synpe_token');
      localStorage.removeItem('token');
    }
  };

  const updateUser = useCallback((updates) => {
    setUser((current) => {
      const next = { ...(current || {}), ...(updates || {}) };
      if (next.accountType === 'admin' || next.accountType === 'customer') {
        localStorage.setItem(`synpe_${next.accountType}_user`, JSON.stringify(next));
      }
      return next;
    });
  }, []);

  const openLogin = useCallback((redirect = null) => {
    setAuthModal({ open: true, mode: 'login', redirect });
  }, []);
  const openRegister = () => setAuthModal({ open: true, mode: 'register' });
  const closeAuth = () => setAuthModal(v => ({ ...v, open: false }));

  return (
    <AuthContext.Provider value={{ user, login, customerLogin, register, logout, updateUser, authModal, openLogin, openRegister, closeAuth }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);