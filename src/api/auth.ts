import { useState, useEffect } from 'react'

export function useAuth() {
  const [user, setUser] = useState<{
    id: string; name: string; email: string; role: string; avatar: string; onboarded: boolean;
    companyMemberships?: Array<{ id: string; position: string; powerLevel: number; company: { id: string; name: string; logo: string; industry: string } }>
  } | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/auth/me')
      .then(r => {
        if (r.ok) return r.json()
        throw new Error('unauthorized')
      })
      .then((data) => {
        setUser(data)
        setLoading(false)
      })
      .catch(() => {
        setUser(null)
        setLoading(false)
      })
  }, [])

  return { user, loading }
}

export async function api(url: string, options?: RequestInit) {
  const res = await fetch(url, options)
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
