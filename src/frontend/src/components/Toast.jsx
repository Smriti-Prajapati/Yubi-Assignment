import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { IconCheckCircle, IconInfo, IconWarning, IconX } from '../components/Icons.jsx';
const ToastContext = createContext(null);

const ICONS = {
  success: <IconCheckCircle size={18} />,
  error: <IconX size={18} />,
  warning: <IconWarning size={18} />,
  info: <IconInfo size={18} />,
};

const COLORS = {
  success: { bg: 'var(--color-soft-green)', color: '#2E7D32', border: '#A5D6A7' },
  error:   { bg: '#FDE8E8', color: '#C62828', border: '#EF9A9A' },
  warning: { bg: 'var(--color-coral-light)', color: '#E65100', border: '#FFCC80' },
  info:    { bg: '#E3F2FD', color: '#1565C0', border: '#90CAF9' },
};

let toastId = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type, duration }]);
    return id;
  }, []);

  const removeToast = useCallback((id) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error:   (msg, dur) => addToast(msg, 'error', dur),
    warning: (msg, dur) => addToast(msg, 'warning', dur),
    info:    (msg, dur) => addToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

function ToastItem({ toast, onRemove }) {
  const { id, message, type, duration } = toast;
  const c = COLORS[type] || COLORS.info;

  useEffect(() => {
    if (duration <= 0) return;
    const t = setTimeout(() => onRemove(id), duration);
    return () => clearTimeout(t);
  }, [id, duration, onRemove]);

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-start',
        gap: 10,
        padding: '12px 16px',
        background: c.bg,
        color: c.color,
        border: `1px solid ${c.border}`,
        borderRadius: 'var(--radius-md)',
        boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
        minWidth: 280,
        maxWidth: 400,
        animation: 'fadeIn 0.2s ease forwards',
        fontWeight: 500,
        fontSize: '0.875rem',
        lineHeight: 1.5,
      }}
    >
      <span style={{ flexShrink: 0, marginTop: 1 }}>{ICONS[type]}</span>
      <span style={{ flex: 1 }}>{message}</span>
      <button
        onClick={() => onRemove(id)}
        style={{
          background: 'none',
          border: 'none',
          cursor: 'pointer',
          color: c.color,
          opacity: 0.7,
          padding: 0,
          display: 'flex',
          alignItems: 'center',
          flexShrink: 0,
        }}
      >
        <IconX size={15} />
      </button>
    </div>
  );
}

export function ToastContainer({ toasts, onRemove }) {
  if (!toasts.length) return null;
  return (
    <div
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        zIndex: 9999,
      }}
    >
      {toasts.map(t => (
        <ToastItem key={t.id} toast={t} onRemove={onRemove} />
      ))}
    </div>
  );
}

