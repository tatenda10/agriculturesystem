import { createContext, useContext, useState, useEffect, useCallback } from 'react'

// Use the real API
import { auth as authApi } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  const setTokens = useCallback((access, refresh) => {
    if (access) localStorage.setItem('access', access)
    if (refresh) localStorage.setItem('refresh', refresh)
  }, [])

  const clearTokens = useCallback(() => {
    localStorage.removeItem('access')
    localStorage.removeItem('refresh')
    setUser(null)
  }, [])

  const loadUser = useCallback(async () => {
    const access = localStorage.getItem('access')
    if (!access) {
      setLoading(false)
      return
    }
    
    try {
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Timeout')), 3000)
      )

      const data = await Promise.race([authApi.me(), timeoutPromise])
      setUser(data)
    } catch (e) {
      console.log('Auth loading failed:', e.message)
      clearTokens()
    } finally {
      setLoading(false)
    }
  }, [clearTokens])

  useEffect(() => {
    loadUser()
  }, [loadUser])

  const login = useCallback(async (emailOrPhone, password) => {
    const payload = emailOrPhone.includes('@')
      ? { email: emailOrPhone, password }
      : { phone: emailOrPhone, password }
    const data = await authApi.login(payload)
    setTokens(data.access, data.refresh)
    setUser(data.user)
    return data.user
  }, [setTokens])

  const register = useCallback(async (payload) => {
    const data = await authApi.register(payload)
    setTokens(data.access, data.refresh)
    setUser(data.user)
    return data.user
  }, [setTokens])

  const logout = useCallback(() => {
    clearTokens()
  }, [clearTokens])

  const updateUser = useCallback((updated) => {
    setUser((u) => (u ? { ...u, ...updated } : null))
  }, [])

  const value = {
    user,
    loading,
    login,
    register,
    logout,
    updateUser,
    loadUser,
    isAuthenticated: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
