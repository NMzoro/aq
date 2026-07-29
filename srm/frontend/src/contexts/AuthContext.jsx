import { createContext, useContext, useState, useEffect, useCallback } from 'react'

const HARDCODED_EMAIL = 'medbouhaddou@srm.ma'
const HARDCODED_PASSWORD = 'med989'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const stored = localStorage.getItem('user')
    if (stored) {
      try {
        setUser(JSON.parse(stored))
      } catch {
        localStorage.removeItem('user')
      }
    }
    setLoading(false)
  }, [])

  const login = useCallback(async (email, password) => {
    if (email !== HARDCODED_EMAIL || password !== HARDCODED_PASSWORD) {
      throw new Error('Email ou mot de passe incorrect')
    }
    const userData = { email: HARDCODED_EMAIL, name: 'Mohammed Bouhaddou' }
    localStorage.setItem('user', JSON.stringify(userData))
    setUser(userData)
    return userData
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem('user')
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAuthenticated: !!user }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
