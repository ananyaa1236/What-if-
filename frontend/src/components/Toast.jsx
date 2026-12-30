import React, { useEffect } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(onDismiss, 3200);
    return () => clearTimeout(timer);
  }, [toast, onDismiss]);

  if (!toast) return null;

  const styles = {
    success: 'border-emerald-200 bg-white text-[#111827] dark:border-emerald-500/30 dark:bg-slate-900 dark:text-white',
    error: 'border-rose-200 bg-white text-[#111827] dark:border-rose-500/30 dark:bg-slate-900 dark:text-white',
    info: 'border-[#E2E8F0] bg-white text-[#111827] dark:border-slate-700 dark:bg-slate-900 dark:text-white',
  };

  const Icon =
    toast.type === 'success' ? CheckCircle2 : toast.type === 'error' ? AlertCircle : Info;
  const iconColor =
    toast.type === 'success'
      ? 'text-[#16A34A]'
      : toast.type === 'error'
        ? 'text-rose-500'
        : 'text-[#635BFF]';

  return (
    <div className="fixed bottom-5 right-5 z-50 max-w-sm animate-soft-reveal" role="status">
      <div className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-panel ${styles[toast.type] || styles.info}`}>
        <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
        <p className="text-sm font-medium">{toast.message}</p>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
