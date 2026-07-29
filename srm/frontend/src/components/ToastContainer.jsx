import { useNotifications } from '../contexts/NotificationContext'
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react'

const typeStyles = {
  success: 'border-l-4 border-oracle-green bg-green-50',
  error: 'border-l-4 border-oracle-red bg-red-50',
  warning: 'border-l-4 border-oracle-amber bg-amber-50',
  info: 'border-l-4 border-apex-600 bg-blue-50',
}

const typeIcons = {
  success: <CheckCircle size={16} className="text-oracle-green" />,
  error: <AlertCircle size={16} className="text-oracle-red" />,
  warning: <AlertTriangle size={16} className="text-oracle-amber" />,
  info: <Info size={16} className="text-apex-600" />,
}

const typeLabels = {
  success: 'Succès',
  error: 'Erreur',
  warning: 'Avertissement',
  info: 'Information',
}

export default function ToastContainer() {
  const { toasts, removeToast } = useNotifications()

  if (toasts.length === 0) return null

  return (
    <div className="fixed top-16 right-6 z-[9999] flex flex-col gap-2 max-w-sm w-full pointer-events-none">
      {toasts.map(toast => (
        <div
          key={toast.id}
          className={`pointer-events-auto flex items-start gap-3 p-3 shadow-apex-md transition-all animate-slide-in ${typeStyles[toast.type] || typeStyles.info}`}
        >
          <div className="shrink-0 mt-0.5">
            {typeIcons[toast.type] || typeIcons.info}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-bold text-oracle-text">{toast.title}</p>
            {toast.description && (
              <p className="text-xs text-oracle-muted mt-0.5">{toast.description}</p>
            )}
            <span className="text-[9px] font-bold text-oracle-muted uppercase tracking-wider mt-1 inline-block">
              {typeLabels[toast.type] || 'Information'}
            </span>
          </div>
          <button
            onClick={() => removeToast(toast.id)}
            className="shrink-0 w-5 h-5 flex items-center justify-center text-oracle-muted hover:text-oracle-text transition-colors"
          >
            <X size={12} />
          </button>
        </div>
      ))}
    </div>
  )
}
