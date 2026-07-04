import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { useTheme } from '../hooks/useTheme'
import { showToast } from '../components/Toast'
import { getMyAssignments, startAssignment, type CommunityAssignment } from '../api/community'
import { Zap, ArrowLeft, Sun, Moon, FileQuestion, Terminal, Award, Clock, User, CheckCircle, Loader2, Play, Eye, Star } from 'lucide-react'

const typeLabels: Record<string, string> = {
  lesson: 'Materi', 'terminal-lab': 'Lab', 'lesson-lab': 'Lab', 'multiple-choice': 'Kuis', exam: 'Ujian Akhir',
}

const typeIcons: Record<string, typeof Terminal> = {
  lesson: FileQuestion, 'terminal-lab': Terminal, 'lesson-lab': Terminal, 'multiple-choice': FileQuestion, exam: Award,
}

const typeBadge: Record<string, string> = {
  lesson: 'lesson', 'terminal-lab': 'lab', 'lesson-lab': 'lab', 'multiple-choice': 'quiz', exam: 'quiz',
}

const statusLabels: Record<string, string> = {
  pending: 'Menunggu', in_progress: 'Dikerjakan', completed: 'Selesai', reviewed: 'Dinilai',
}

const statusColors: Record<string, string> = {
  pending: 'var(--muted)',
  in_progress: 'var(--blue)',
  completed: 'var(--green)',
  reviewed: 'var(--purple)',
}

function getLevel(xp: number) { return Math.floor(xp / 500) + 1 }

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'baru saja'
  if (mins < 60) return `${mins}m lalu`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}j lalu`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days}h lalu`
  return `${Math.floor(days / 30)}bln lalu`
}

export default function MyAssignments() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const [assignments, setAssignments] = useState<CommunityAssignment[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({ totalXp: 0 })

  useEffect(() => {
    fetch('/api/profile')
      .then(r => r.json())
      .then(d => setStats(d))
      .catch(() => {})
    getMyAssignments()
      .then(data => setAssignments(data.assignments || []))
      .catch(() => showToast('Gagal memuat tugas', 'info'))
      .finally(() => setLoading(false))
  }, [])

  const level = getLevel(stats.totalXp)
  const [filter, setFilter] = useState<string>('all')
  const filtered = filter === 'all' ? assignments : assignments.filter(a => a.status === filter)
  const counts: Record<string, number> = { all: assignments.length }
  for (const a of assignments) { counts[a.status] = (counts[a.status] || 0) + 1 }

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
          <button className="btn-text" onClick={() => navigate(-1)}><ArrowLeft size={14} /> Kembali</button>
          <span className="header-level">Level {level}</span>
          <span className="header-xp"><Star size={14} /> {stats.totalXp} XP</span>
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <div className="container" style={{ maxWidth: 800 }}>
        <div style={{ marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Tugas Saya</h1>
          <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)', fontSize: '0.875rem' }}>Test yang diberikan ke Anda</p>
        </div>

        {/* Filter tabs */}
        <div className="type-selector" style={{ marginBottom: '1.25rem' }}>
          {['all', 'pending', 'in_progress', 'completed', 'reviewed'].map(s => (
            <div
              key={s}
              className={`type-option ${filter === s ? 'active' : ''}`}
              onClick={() => setFilter(s)}
              style={{ fontSize: '0.8125rem', padding: '0.375rem 0.75rem' }}
            >
              {s === 'all' ? 'Semua' : statusLabels[s] || s}
              {counts[s] > 0 && <span style={{ marginLeft: '0.25rem', opacity: 0.6 }}>({counts[s]})</span>}
            </div>
          ))}
        </div>

        {loading ? (
          <div className="loading-state" style={{ marginTop: '3rem' }}>
            <Loader2 size={32} className="spinner" />
            <p>Memuat tugas...</p>
          </div>
        ) : assignments.length === 0 ? (
          <div className="empty-state" style={{ marginTop: '3rem' }}>
            <div className="empty-icon">
              <CheckCircle size={40} />
            </div>
            <h3>Belum ada tugas</h3>
            <p>Anda belum memiliki tugas dari komunitas saat ini.</p>
            <button className="btn-primary" onClick={() => navigate('/community')} style={{ width: 'auto', marginTop: '0.75rem' }}>
              <Eye size={16} /> Jelajahi Community
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {filtered.map(a => {
              const Icon = typeIcons[a.scenario.type] || FileQuestion
              const badgeClass = typeBadge[a.scenario.type] || ''
              const statusColor = statusColors[a.status] || 'var(--muted)'
              const StatusIcon = a.status === 'completed' || a.status === 'reviewed' ? CheckCircle : a.status === 'in_progress' ? Play : Clock
              const scorePct = a.score != null && a.maxScore != null && a.maxScore > 0 ? Math.round(a.score / a.maxScore * 100) : null

              return (
                <div
                  key={a.id}
                  className="activity-item"
                  style={{ cursor: 'pointer', borderRadius: '0.5rem' }}
                  onClick={() => navigate(`/community/${a.scenario.id}`)}
                >
                  <div className={`activity-icon ${badgeClass}`}>
                    <Icon size={16} />
                  </div>
                  <div className="activity-text" style={{ flex: 1 }}>
                    <div className="title">{a.scenario.title}</div>
                    <div className="meta" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                      <span className={`scenario-badge ${badgeClass}`} style={{ fontSize: '0.6875rem' }}>
                        <Icon size={10} /> {typeLabels[a.scenario.type] || a.scenario.type}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', color: 'var(--muted)', fontSize: '0.75rem' }}>
                        <User size={10} /> {a.creator.name}
                      </span>
                      <span
                        className="scenario-badge"
                        style={{
                          background: `${statusColor}1a`,
                          color: statusColor,
                          border: `1px solid ${statusColor}33`,
                          fontSize: '0.6875rem',
                        }}
                      >
                        <StatusIcon size={10} /> {statusLabels[a.status] || a.status}
                      </span>
                      {scorePct != null && (
                        <span style={{ color: 'var(--green)', fontSize: '0.75rem', fontWeight: 600 }}>
                          Skor: {scorePct}%
                        </span>
                      )}
                      <span style={{ color: 'var(--muted)', fontSize: '0.6875rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={10} /> {timeAgo(a.createdAt)}
                      </span>
                    </div>
                  </div>
                  <Eye size={14} color="var(--muted)" style={{ flexShrink: 0 }} />
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
