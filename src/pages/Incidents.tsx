import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Zap, Shield, Server, Globe, Terminal, AlertTriangle, Clock, BarChart3, Loader2, Search, Sun, Moon, ArrowLeft } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { getIncidents } from '../api/incident'
import type { IncidentSummary } from '../api/incident'

const trackIcons: Record<string, typeof Shield> = {
  devops: Server,
  networking: Globe,
  security: Shield,
}

const difficultyOrder: Record<string, number> = {
  beginner: 0, intermediate: 1, advanced: 2,
}

export default function Incidents() {
  const navigate = useNavigate()
  const { theme, toggle } = useTheme()
  const [scenarios, setScenarios] = useState<IncidentSummary[]>([])
  const [loading, setLoading] = useState(true)
  const [trackFilter, setTrackFilter] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    getIncidents()
      .then(res => setScenarios(res.results || []))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [])

  const tracks = [...new Set(scenarios.map(s => s.track))]
  const filtered = scenarios
    .filter(s => !trackFilter || s.track === trackFilter)
    .filter(s => !search || s.title.toLowerCase().includes(search.toLowerCase()) || s.description.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => (difficultyOrder[a.difficulty] || 0) - (difficultyOrder[b.difficulty] || 0))

  const diffLabel: Record<string, string> = {
    beginner: 'Pemula',
    intermediate: 'Menengah',
    advanced: 'Lanjutan',
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
        <div className="app-header-right">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
          <button className="theme-toggle" onClick={toggle} title="Toggle theme">{theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}</button>
        </div>
      </header>

      <div className="container" style={{ paddingTop: '0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
          <div style={{ position: 'relative', flex: 1, maxWidth: '400px' }}>
            <Search size={14} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
            <input
              className="input"
              placeholder="Cari skenario..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          <div className="filter-bar" style={{ flexWrap: 'wrap' }}>
            <button
              className={`filter-btn ${!trackFilter ? 'active' : ''}`}
              onClick={() => setTrackFilter('')}
            >Semua</button>
            {tracks.map(t => (
              <button
                key={t}
                className={`filter-btn ${trackFilter === t ? 'active' : ''}`}
                onClick={() => setTrackFilter(trackFilter === t ? '' : t)}
              >{t}</button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="loading-state"><Loader2 size={32} className="spinner" /><p>Memuat skenario...</p></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <Terminal size={40} />
            <h3>Tidak ada skenario</h3>
            <p className="subtitle">{search ? 'Coba kata kunci lain' : 'Belum ada skenario yang tersedia'}</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1rem' }}>
            {filtered.map(s => {
              const TrackIcon = trackIcons[s.track] || Terminal
              return (
                <div
                  key={s.slug}
                  className="card"
                  style={{ padding: '1.25rem', cursor: 'pointer', transition: 'all 0.15s' }}
                  onClick={() => navigate(`/incidents/${s.slug}`)}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--blue)')}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.75rem' }}>
                    <div style={{ width: 32, height: 32, borderRadius: 'var(--radius-sm)', background: 'var(--surface-2)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <TrackIcon size={16} color="var(--blue-bright)" />
                    </div>
                    <div>
                      <span className={`difficulty-badge ${s.difficulty}`}>{diffLabel[s.difficulty] || s.difficulty}</span>
                    </div>
                    {s.track && <span className="subtitle" style={{ fontSize: '0.6875rem', marginLeft: 'auto' }}>{s.track}</span>}
                  </div>
                  <h4 style={{ margin: '0 0 0.375rem', fontSize: '0.9375rem' }}>{s.title}</h4>
                  <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: 0, lineHeight: 1.5 }}>
                    {s.description.length > 120 ? s.description.slice(0, 120) + '...' : s.description}
                  </p>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.75rem', fontSize: '0.6875rem', color: 'var(--muted)' }}>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <Clock size={12} /> {s.timeLimit ? `${Math.floor(s.timeLimit / 60)} menit` : 'Tanpa batas'}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                      <BarChart3 size={12} /> {s.xpReward} XP
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
