import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircleFill, ExclamationTriangleFill, X, XCircleFill } from 'react-bootstrap-icons';
import './ToastProvider.css';
import { SESSION_INVALID_EVENT } from '../api/api';

const ToastContext = createContext(null);

const TOAST_ICONS = {
  success: CheckCircleFill,
  error: XCircleFill,
  warning: ExclamationTriangleFill,
};

const TOAST_LABELS = {
  success: 'Thành công',
  error: 'Lỗi',
  warning: 'Cảnh báo',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(0);
  const dismissTimers = useRef(new Map());
  const removeTimers = useRef(new Map());

  const dismiss = useCallback((id) => {
    if (removeTimers.current.has(id)) return;

    const dismissTimer = dismissTimers.current.get(id);
    if (dismissTimer) window.clearTimeout(dismissTimer);
    dismissTimers.current.delete(id);

    setToasts((current) => current.map((toast) => (
      toast.id === id ? { ...toast, closing: true } : toast
    )));

    const removeTimer = window.setTimeout(() => {
      setToasts((current) => current.filter((toast) => toast.id !== id));
      removeTimers.current.delete(id);
    }, 240);
    removeTimers.current.set(id, removeTimer);
  }, []);

  const notify = useCallback((message, type = 'success') => {
    if (!message) return;
    const safeType = TOAST_ICONS[type] ? type : 'success';
    const id = nextId.current++;

    setToasts((current) => [...current.slice(-3), {
      id,
      type: safeType,
      message: String(message),
      closing: false,
    }]);

    dismissTimers.current.set(id, window.setTimeout(() => dismiss(id), 3600));
  }, [dismiss]);

  const success = useCallback((message) => notify(message, 'success'), [notify]);
  const error = useCallback((message) => notify(message, 'error'), [notify]);
  const warning = useCallback((message) => notify(message, 'warning'), [notify]);
  const toast = useMemo(() => ({ notify, success, error, warning }), [notify, success, error, warning]);

  useEffect(() => () => {
    dismissTimers.current.forEach((timer) => window.clearTimeout(timer));
    removeTimers.current.forEach((timer) => window.clearTimeout(timer));
  }, []);

  useEffect(() => {
    const notifyInvalidSession = () => {
      warning('Tài khoản không còn tồn tại hoặc đã bị vô hiệu hóa. Vui lòng đăng nhập lại.');
    };
    window.addEventListener(SESSION_INVALID_EVENT, notifyInvalidSession);
    return () => window.removeEventListener(SESSION_INVALID_EVENT, notifyInvalidSession);
  }, [warning]);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="toast-stack" aria-live="polite" aria-relevant="additions">
        {toasts.map(({ id, type, message, closing }) => {
          const Icon = TOAST_ICONS[type];
          return (
            <div
              className={`app-toast app-toast--${type}${closing ? ' app-toast--closing' : ''}`}
              key={id}
              role={type === 'error' ? 'alert' : 'status'}
            >
              <Icon className="app-toast__icon" aria-hidden="true" />
              <div className="app-toast__content">
                <strong>{TOAST_LABELS[type]}</strong>
                <span>{message}</span>
              </div>
              <button
                type="button"
                className="app-toast__close"
                aria-label="Đóng thông báo"
                onClick={() => dismiss(id)}
              >
                <X aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast phải được sử dụng bên trong ToastProvider.');
  return context;
}
