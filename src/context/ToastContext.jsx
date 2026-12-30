import React, { createContext, useCallback, useMemo, useState } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

export const ToastContext = createContext(null);

const ICONS = {
  success: CheckCircle2,
  danger: AlertCircle,
  warning: AlertTriangle,
  info: Info,
};

const COLORS = {
  success: '#34d399',
  danger: '#f87171',
  warning: '#fbbf24',
  info: '#38bdf8',
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = 'info', title, message, duration = 4200 }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev, { id, type, title, message }]);
      if (duration > 0) {
        setTimeout(() => dismiss(id), duration);
      }
    },
    [dismiss]
  );

  const api = useMemo(
    () => ({
      show: showToast,
      success: (message, title = 'Success') => showToast({ type: 'success', title, message }),
      error: (message, title = 'Error') => showToast({ type: 'danger', title, message, duration: 5500 }),
      warning: (message, title = 'Notice') => showToast({ type: 'warning', title, message }),
      info: (message, title = 'Info') => showToast({ type: 'info', title, message }),
      dismiss,
    }),
    [showToast, dismiss]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => {
          const Icon = ICONS[toast.type] || Info;
          return (
            <div key={toast.id} className={`toast toast-${toast.type}`} role="status">
              <Icon size={18} style={{ color: COLORS[toast.type], flexShrink: 0, marginTop: 1 }} />
              <div className="toast-body">
                {toast.title && <div className="toast-title">{toast.title}</div>}
                {toast.message && <div className="toast-message">{toast.message}</div>}
              </div>
              <button
                type="button"
                className="btn-ghost btn-icon"
                onClick={() => dismiss(toast.id)}
                aria-label="Dismiss notification"
                style={{ padding: 2 }}
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
