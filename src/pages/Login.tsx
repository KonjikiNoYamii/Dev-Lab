import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Zap, Loader2 } from 'lucide-react'
import { useAuth } from '../api/auth'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => { emailRef.current?.focus() }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    })
    const data = await res.json()
    setSubmitting(false)
    if (res.ok) { login(data.user); navigate('/dashboard') }
    else { setError(data.error) }
  }

  return (
    <div className="auth-page">
      <form onSubmit={handleSubmit} className="auth-card">
        <Zap size={40} color="var(--yellow)" style={{ marginBottom: '0.5rem' }} />
        <h1>DevLab Academy</h1>
        <p className="subtitle">Masuk ke akun kamu untuk melanjutkan</p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="field"><label>Email</label><input ref={emailRef} type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={submitting} /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} required disabled={submitting} /></div>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? <><Loader2 size={16} className="spinner" /> Memproses...</> : 'Masuk'}
        </button>
        <p className="auth-link">Belum punya akun? <Link to="/register">Daftar</Link></p>
      </form>
    </div>
  )
}
