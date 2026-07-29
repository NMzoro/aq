import { useRef, useEffect } from 'react'
import { useNotifications } from '../contexts/NotificationContext'
import {
  CheckCircle, AlertCircle, AlertTriangle, Info,
  CheckCheck, Trash2, Trash, X, Clock,
} from 'lucide-react'

const typeIcon = {
  success: <CheckCircle size={14} className="text-oracle-green" />,
  error: <AlertCircle size={14} className="text-oracle-red" />,
  warning: <AlertTriangle size={14} className="text-oracle-amber" />,
  info: <Info size={14} className="text-apex-600" />,
}

function formatDate(iso) {
  const d = new Date(iso)
  const now = new Date()
  const diff = now - d
  const minutes = Math.floor(diff / 60000)
  if (minutes < 1) return "À l'instant"
  if (minutes < 60) return `Il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Il y a ${hours}h`
  return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })
}

export default function NotificationCenter({ open, onClose }) {
  const {
    notifications, unreadCount,
    markAsRead, markAllAsRead, removeNotification, clearAll,
  } = useNotifications()

  if (!open) return null

  return (
    <div className="absolute right-0 top-full mt-1 w-[380px] bg-white border border-oracle-border shadow-apex-lg z-50 flex flex-col max-h-[500px]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-oracle-border bg-oracle-lightgray">
        <div>
          <h3 className="text-sm font-bold text-oracle-text">Notifications</h3>
          <p className="text-[11px] text-oracle-muted">
            {unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? 's' : ''}` : 'Tout est à jour'}
          </p>
        </div>
        <div className="flex items-center gap-1">
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-oracle-green hover:bg-green-50 transition-colors"
            >
              <CheckCheck size={12} />
              Tout lu
            </button>
          )}
          <button
            onClick={onClose}
            className="w-6 h-6 flex items-center justify-center text-oracle-muted hover:text-oracle-text hover:bg-oracle-lightgray transition-colors"
          >
            <X size={14} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-oracle-muted">
            <CheckCircle size={32} className="mb-2 text-oracle-border" />
            <p className="text-sm font-medium">Aucune notification</p>
            <p className="text-xs mt-1">Les notifications apparaîtront ici</p>
          </div>
        ) : (
          notifications.map(n => (
            <div
              key={n.id}
              className={`group flex items-start gap-3 px-4 py-3 border-b border-oracle-border hover:bg-oracle-lightgray transition-all cursor-pointer ${
                !n.read ? 'bg-blue-50/50' : ''
              }`}
              onClick={() => markAsRead(n.id)}
            >
              <div className="shrink-0 mt-0.5">
                {typeIcon[n.type] || typeIcon.info}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <p className={`text-xs ${!n.read ? 'font-bold text-oracle-text' : 'font-medium text-oracle-muted'}`}>
                    {n.title}
                  </p>
                  {!n.read && (
                    <span className="shrink-0 w-1.5 h-1.5 bg-apex-600 mt-1" />
                  )}
                </div>
                {n.description && (
                  <p className="text-[11px] text-oracle-muted mt-0.5 line-clamp-2">{n.description}</p>
                )}
                <div className="flex items-center gap-2 mt-1">
                  <Clock size={10} className="text-oracle-muted" />
                  <span className="text-[9px] text-oracle-muted">{formatDate(n.createdAt)}</span>
                  {n.important && (
                    <span className="text-[9px] font-bold text-oracle-red uppercase">Important</span>
                  )}
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); removeNotification(n.id) }}
                className="shrink-0 w-6 h-6 flex items-center justify-center text-oracle-border hover:text-oracle-red opacity-0 group-hover:opacity-100 transition-all"
                title="Supprimer"
              >
                <Trash2 size={11} />
              </button>
            </div>
          ))
        )}
      </div>

      {notifications.length > 0 && (
        <div className="px-4 py-2 border-t border-oracle-border flex justify-between items-center bg-oracle-lightgray">
          <span className="text-[10px] text-oracle-muted">{notifications.length} notification{notifications.length > 1 ? 's' : ''}</span>
          <button
            onClick={clearAll}
            className="flex items-center gap-1 text-[11px] font-semibold text-oracle-red hover:text-oracle-darkred px-2 py-1 transition-colors"
          >
            <Trash size={11} />
            Tout effacer
          </button>
        </div>
      )}
    </div>
  )
}
