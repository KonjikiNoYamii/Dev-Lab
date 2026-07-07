import { useState, useEffect, createContext, useContext, type ReactNode } from 'react'

interface User {
  id: string; name: string; email: string; role: string; avatar: string; onboarded: boolean;
  companyMemberships?: Array<{ id: string; position: string; powerLevel: number; company: { id: string; name: string; logo: string; industry: string } }>
}

interface AuthContextValue {
  user: User | null
  loading: boolean
  login: (data: User) => void
  logout: () => void
}

const AuthContext = createContext<AuthContextValue>({ user: null, loading: true, login: () => {}, logout: () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    fetch('/api/auth/me', { credentials: 'include' })
      .then(r => {
        if (r.ok) return r.json()
        throw new Error('unauthorized')
      })
      .then((data) => { setUser(data); setLoading(false) })
      .catch(() => { setUser(null); setLoading(false) })
  }, [])

  return (
    <AuthContext.Provider value={{ user, loading, login: setUser, logout: () => setUser(null) }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}

export async function api(url: string, options?: RequestInit) {
  const res = await fetch(url, { credentials: 'include', ...options })
  if (!res.ok) {
    if (res.status === 401) {
      window.location.href = '/login'
      return null
    }
    const data = await res.json()
    throw new Error(data.error || 'Request failed')
  }
  return res.json()
}
