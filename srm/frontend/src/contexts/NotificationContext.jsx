import { createContext, useContext, useState, useCallback, useRef } from 'react'

const NotificationContext = createContext(null)

let toastIdCounter = 0

export function NotificationProvider({ children }) {
  const [notifications, setNotifications] = useState([])
  const [toasts, setToasts] = useState([])
  const toastTimers = useRef({})

  const addNotification = useCallback(({ title, description, type = 'info', important = false }) => {
    const notification = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title,
      description,
      type,
      important,
      read: false,
      createdAt: new Date().toISOString(),
    }
    setNotifications(prev => [notification, ...prev])
    return notification
  }, [])

  const addToast = useCallback(({ title, description, type = 'info', duration = 3000, important = false }) => {
    const id = ++toastIdCounter
    const toast = { id, title, description, type, duration, important }
    setToasts(prev => [...prev, toast])

    if (duration > 0) {
      toastTimers.current[id] = setTimeout(() => {
        setToasts(prev => prev.filter(t => t.id !== id))
      }, duration)
    }
    return id
  }, [])

  const notify = useCallback(({ title, description, type = 'info', duration = 3000, important = false }) => {
    addNotification({ title, description, type, important })
    addToast({ title, description, type, duration, important })
  }, [addNotification, addToast])

  const removeToast = useCallback((id) => {
    clearTimeout(toastTimers.current[id])
    delete toastTimers.current[id]
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  const markAsRead = useCallback((id) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
  }, [])

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
  }, [])

  const removeNotification = useCallback((id) => {
    setNotifications(prev => prev.filter(n => n.id !== id))
  }, [])

  const clearAll = useCallback(() => {
    setNotifications([])
  }, [])

  const unreadCount = notifications.filter(n => !n.read).length

  return (
    <NotificationContext.Provider value={{
      notifications,
      toasts,
      unreadCount,
      notify,
      addNotification,
      addToast,
      removeToast,
      markAsRead,
      markAllAsRead,
      removeNotification,
      clearAll,
    }}>
      {children}
    </NotificationContext.Provider>
  )
}

export const useNotifications = () => useContext(NotificationContext)
