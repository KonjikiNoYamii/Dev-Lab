import { useState, useRef, useEffect } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Zap, Loader2 } from 'lucide-react'

export default function Register() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const nameRef = useRef<HTMLInputElement>(null)

  useEffect(() => { nameRef.current?.focus() }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setSubmitting(true)
    setError('')
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password }),
    })
    setSubmitting(false)
    if (res.ok) navigate('/dashboard')
    else { const d = await res.json(); setError(d.error) }
  }

  return (
    <div className="auth-page">
      <form onSubmit={handleSubmit} className="auth-card">
        <Zap size={40} color="var(--yellow)" style={{ marginBottom: '0.5rem' }} />
        <h1>Buat Akun</h1>
        <p className="subtitle">Mulai perjalanan belajar DevOps, Networking, dan Cyber Security</p>
        {error && <div className="alert alert-error">{error}</div>}
        <div className="field"><label>Nama</label><input ref={nameRef} type="text" value={name} onChange={e => setName(e.target.value)} required disabled={submitting} /></div>
        <div className="field"><label>Email</label><input type="email" value={email} onChange={e => setEmail(e.target.value)} required disabled={submitting} /></div>
        <div className="field"><label>Password</label><input type="password" value={password} onChange={e => setPassword(e.target.value)} required disabled={submitting} /></div>
        <button type="submit" className="btn-primary" disabled={submitting}>
          {submitting ? <><Loader2 size={16} className="spinner" /> Memproses...</> : 'Daftar'}
        </button>
        <p className="auth-link">Sudah punya akun? <Link to="/login">Masuk</Link></p>
      </form>
    </div>
  )
}
