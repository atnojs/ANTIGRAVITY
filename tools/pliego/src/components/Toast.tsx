import { X } from 'lucide-react';

export interface ToastItem {
  id: string;
  message: string;
  variant: 'info' | 'success' | 'error';
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div className="toast-stack" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.variant === 'error' ? 'toast--error' : t.variant === 'success' ? 'toast--success' : ''}`}
          role="status"
        >
          <span>{t.message}</span>
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            style={{ color: 'inherit', minHeight: '28px', padding: '0 4px' }}
            onClick={() => onDismiss(t.id)}
            aria-label="Cerrar notificación"
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
