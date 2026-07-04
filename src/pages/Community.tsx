import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Zap, BookOpen, Terminal, FileQuestion, Award, Search, Users, Eye, Heart, ArrowLeft, Sun, Moon, Loader2, Plus, Flame } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../api/auth'
import { browseCommunity, type CommunityScenario, type BrowseResult } from '../api/community'
import { EmptyState } from '../components/EmptyState'

const typeLabels: Record<string, string> = {
  lesson: 'Materi', 'terminal-lab': 'Lab', 'lesson-lab': 'Materi + Lab', 'multiple-choice': 'Kuis', exam: 'Ujian Akhir',
}
const typeIcons: Record<string, typeof BookOpen> = {
  lesson: BookOpen, 'terminal-lab': Terminal, 'lesson-lab': Terminal, 'multiple-choice': FileQuestion, exam: Award,
}
const typeBadge: Record<string, string> = {
  lesson: 'lesson', 'terminal-lab': 'lab', 'lesson-lab': 'lab', 'multiple-choice': 'quiz', exam: 'quiz',
}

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

export default function Community() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { theme, toggle: toggleTheme } = useTheme()
  const { user } = useAuth()

  const [data, setData] = useState<BrowseResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQ, setSearchQ] = useState(searchParams.get('q') || '')

  const type = searchParams.get('type') || ''
  const sort = searchParams.get('sort') || 'newest'
  const page = parseInt(searchParams.get('page') || '1')

  useEffect(() => {
    setLoading(true)
    browseCommunity({ type: type || undefined, sort, page, limit: 24 })
      .then(setData)
      .catch(() => setData(null))
      .finally(() => setLoading(false))
  }, [type, sort, page])

  function setParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    if (key !== 'page') next.delete('page')
    setSearchParams(next)
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    if (searchQ.trim()) navigate(`/community?q=${encodeURIComponent(searchQ.trim())}`)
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
          {user && (
            <button className="btn-primary" onClick={() => navigate('/community/create')} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}>
              <Plus size={14} /> Buat
            </button>
          )}
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <div className="container">
        <div className="track-header">
          <div>
            <h1><Users size={24} style={{ verticalAlign: 'middle', marginRight: '0.5rem' }} /> Community</h1>
            <p>Belajar dari materi, lab, dan kuis buatan komunitas</p>
          </div>
        </div>

        <form className="community-search-bar" onSubmit={handleSearch}>
          <Search size={16} color="var(--muted)" style={{ flexShrink: 0 }} />
          <input
            className="community-search-input"
            placeholder="Cari judul atau deskripsi..."
            value={searchQ}
            onChange={e => setSearchQ(e.target.value)}
          />
          <button type="submit" className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8125rem' }}>
            Cari
          </button>
        </form>

        <div className="filter-bar">
          <div className={`filter-btn ${!type ? 'active' : ''}`} onClick={() => setParam('type', '')}>
            Semua
          </div>
          {['lesson', 'terminal-lab', 'multiple-choice', 'exam'].map(t => {
            const Icon = typeIcons[t] || BookOpen
            return (
              <div key={t} className={`filter-btn ${type === t ? 'active' : ''}`} onClick={() => setParam('type', type === t ? '' : t)}>
                <Icon size={12} /> {typeLabels[t]}
              </div>
            )
          })}
          <div style={{ flex: 1 }} />
          <div className={`filter-btn ${sort === 'hot' ? 'active' : ''}`} onClick={() => setParam('sort', sort === 'hot' ? 'newest' : 'hot')}>
            <Flame size={12} /> {sort === 'hot' ? 'Trending' : 'Hot'}
          </div>
          <div className={`filter-btn ${sort === 'popular' ? 'active' : ''}`} onClick={() => setParam('sort', sort === 'popular' ? 'newest' : 'popular')}>
            {sort === 'popular' ? 'Terpopuler' : 'Terbaru'}
          </div>
        </div>

        {loading ? (
          <div style={{ marginTop: '1.5rem' }}>
            <div className="community-grid">
              {Array.from({ length: 6 }, (_, i) => (
                <div key={i} className="community-card" style={{ pointerEvents: 'none' }}>
                  <div className="community-card-top">
                    <div className="skeleton" style={{ width: '80px', height: '1.25rem', borderRadius: '999px' }} />
                  </div>
                  <div className="skeleton skeleton-title" style={{ width: '70%', margin: '0.75rem 0 0.5rem' }} />
                  <div className="skeleton skeleton-text" style={{ marginBottom: '0.375rem' }} />
                  <div className="skeleton skeleton-text" style={{ width: '60%', marginBottom: '0.75rem' }} />
                  <div className="community-card-meta">
                    <div className="skeleton" style={{ width: '30%', height: '0.75rem' }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : data && data.results.length > 0 ? (
          <>
            <div className="community-grid">
              {data.results.map(s => {
                const Icon = typeIcons[s.type] || BookOpen
                return (
                  <div key={s.id} className="community-card" onClick={() => navigate(`/community/${s.id}`)}>
                    <div className="community-card-top">
                      <span className={`scenario-badge ${typeBadge[s.type] || ''}`}>
                        <Icon size={12} /> {typeLabels[s.type] || s.type}
                      </span>
                      <span className="community-card-lang">{s.language === 'en' ? 'EN' : 'ID'}</span>
                    </div>
                    <h3 className="community-card-title">{s.title}</h3>
                    <p className="community-card-desc">{s.desc}</p>
                    <div className="community-card-meta">
                      <span className="community-card-author" onClick={e => { e.stopPropagation(); navigate(`/profile/${s.userId}`) }}>
                        {s.user.name}
                      </span>
                      <span><Eye size={12} /> {s.viewCount}</span>
                      <span><Heart size={12} /> {s.likeCount}</span>
                      <span>{timeAgo(s.createdAt)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
            {data.pagination.totalPages > 1 && (
              <div className="pagination">
                {Array.from({ length: data.pagination.totalPages }, (_, i) => i + 1).map(p => (
                  <button
                    key={p}
                    className={`pagination-btn ${p === page ? 'active' : ''}`}
                    onClick={() => setParam('page', String(p))}
                  >
                    {p}
                  </button>
                ))}
              </div>
            )}
          </>
        ) : (
          <div style={{ marginTop: '3rem' }}>
            <EmptyState
              icon={<Users size={40} />}
              title="Belum ada konten komunitas"
              description="Jadilah yang pertama membuat materi, lab, atau kuis!"
              action={user ? (
                <button className="btn-primary" onClick={() => navigate('/community/create')} style={{ width: 'auto' }}>
                  <Plus size={16} /> Buat Konten
                </button>
              ) : undefined}
            />
          </div>
        )}
      </div>
    </div>
  )
}
