import React from 'react';
import { Toaster as SonnerToaster, toast as sonnerToast } from 'sonner';
import { CheckCircle2, AlertTriangle, AlertCircle, Info } from 'lucide-react';

export function Toaster(props) {
  return (
    <SonnerToaster
      theme="dark"
      position="bottom-right"
      richColors={false}
      closeButton
      toastOptions={{
        style: {
          background: 'rgba(18, 18, 21, 0.92)',
          border: '1px solid rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(16px)',
          color: '#fafafa',
          borderRadius: '0.875rem',
          boxShadow: '0 20px 40px -10px rgba(0, 0, 0, 0.8), inset 0 1px 0 0 rgba(255, 255, 255, 0.08)',
          fontSize: '0.875rem',
          fontFamily: 'var(--font-body)',
          padding: '0.875rem 1rem',
        },
      }}
      {...props}
    />
  );
}

// Universal toast helper wrapping sonner with semantic variants
export const toast = Object.assign(
  (message, options) => {
    return sonnerToast(message, options);
  },
  {
    success: (message, options) =>
      sonnerToast.success(message, {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />,
        ...options,
      }),
    error: (message, options) =>
      sonnerToast.error(message, {
        icon: <AlertCircle className="w-4 h-4 text-rose-500 shrink-0" />,
        ...options,
      }),
    warning: (message, options) =>
      sonnerToast.warning(message, {
        icon: <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />,
        ...options,
      }),
    info: (message, options) =>
      sonnerToast.info(message, {
        icon: <Info className="w-4 h-4 text-sky-400 shrink-0" />,
        ...options,
      }),
    loading: sonnerToast.loading,
    promise: sonnerToast.promise,
    dismiss: sonnerToast.dismiss,
    custom: sonnerToast.custom,
  }
);

// Backward compatible provider & hook for existing imports
export function ToastProvider({ children }) {
  return (
    <>
      {children}
      <Toaster />
    </>
  );
}

export function useToast() {
  return {
    toast: (message, type = 'info') => {
      if (type === 'success') toast.success(message);
      else if (type === 'error') toast.error(message);
      else if (type === 'warning') toast.warning(message);
      else toast.info(message);
    },
    removeToast: toast.dismiss,
  };
}

export default toast;
