import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { auth } from '../lib/api'

type User = { id: number; name: string; email: string }

type AuthCtx = {
  user: User | null
  loading: boolean
  login: (email: string, password: string) => Promise<void>
  register: (data: { name: string; email: string; password: string; password_confirmation: string }) => Promise<void>
  logout: () => void
}

const Ctx = createContext<AuthCtx | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const t = localStorage.getItem('token')
    if (!t) { setLoading(false); return }
    auth.me().then(u => setUser(u)).catch(() => localStorage.removeItem('token')).finally(() => setLoading(false))
  }, [])

  const login = async (email: string, password: string) => {
    const r = await auth.login({ email, password })
    localStorage.setItem('token', r.access_token)
    setUser(r.user)
  }

  const register = async (data: Parameters<AuthCtx['register']>[0]) => {
    const r = await auth.register(data)
    localStorage.setItem('token', r.access_token)
    setUser(r.user)
  }

  const logout = () => { localStorage.removeItem('token'); setUser(null) }

  return <Ctx.Provider value={{ user, loading, login, register, logout }}>{children}</Ctx.Provider>
}

export function useAuth() {
  const c = useContext(Ctx)
  if (!c) throw new Error('useAuth must be inside AuthProvider')
  return c
}