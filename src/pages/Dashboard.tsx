import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { useTheme } from '../hooks/useTheme'
import { showToast } from '../components/Toast'
import { BookOpen, CheckCircle, Flame, Star, Trophy, Zap, Activity, Award, BarChart3, Shield, Globe, Settings, Terminal, Play, X, Search, Sun, Moon, Share2, Clock, Link2, Users, FileQuestion, Sparkles, Briefcase, ArrowRight, Eye, Heart } from 'lucide-react'
import { markOnboarded } from '../api/user'
import { getTrendingCommunity, type CommunityScenario } from '../api/community'
type Track = { id: string; slug: string; name: string; desc: string; icon: string; totalScenarios: number; completedScenarios: number }
type Activity = { type: string; title: string; meta: string; xp: number; scenarioId: string }
type XpEvent = { id: string; source: string; label: string; amount: number; createdAt: string }
type Quest = { id: string; type: string; progress: number; target: number; completed: boolean; claimed: boolean; reward: number }

const questLabels: Record<string, string> = {
  complete_labs: 'Selesaikan Lab',
  earn_xp: 'Kumpulkan XP',
  complete_quizzes: 'Selesaikan Kuis',
  complete_lessons: 'Baca Materi',
  streak_maintain: 'Pertahankan Streak',
}

const questIcons: Record<string, typeof Terminal> = {
  complete_labs: Terminal,
  earn_xp: Zap,
  complete_quizzes: Star,
  complete_lessons: BookOpen,
  streak_maintain: Flame,
}

function getLevel(xp: number) { return Math.floor(xp / 500) + 1 }
function getLevelProgress(xp: number) { return (xp % 500) / 500 * 100 }
function getLevelTitle(level: number) {
  if (level >= 15) return 'Grandmaster'
  if (level >= 10) return 'Master'
  if (level >= 7) return 'Expert'
  if (level >= 4) return 'Practitioner'
  return 'Newbie'
}

const trackIcons: Record<string, typeof Settings> = { devops: Settings, networking: Globe, security: Shield, fundamentals: Terminal }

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

function CircularProgress({ pct, size = 56, stroke = 4, slug }: { pct: number; size?: number; stroke?: number; slug: string }) {
  const r = (size - stroke) / 2
  const circ = 2 * Math.PI * r
  const offset = circ - (pct / 100) * circ
  const colors: Record<string, string> = { devops: '#3b82f6', networking: '#10b981', security: '#8b5cf6', fundamentals: '#f97316' }
  const Icon = trackIcons[slug] || Settings
  return (
    <div style={{ position: 'relative', width: size, height: size, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width={size} height={size} style={{ position: 'absolute', transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors[slug] || '#3b82f6'} strokeWidth={stroke}
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <Icon size={18} color={colors[slug] || 'var(--muted)'} />
    </div>
  )
}

export default function Dashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const [tracks, setTracks] = useState<Track[]>([])
  const [activities, setActivities] = useState<Activity[]>([])
  const [totalXp, setTotalXp] = useState(0)
  const [streak, setStreak] = useState(0)
  const [xpHistory, setXpHistory] = useState<XpEvent[]>([])
  const [quests, setQuests] = useState<Quest[]>([])
  const [showOnboarding, setShowOnboarding] = useState(false)
  const [trending, setTrending] = useState<CommunityScenario[]>([])

  const [avatar, setAvatar] = useState('')

  useEffect(() => {
    if (user) {
      setShowOnboarding(!user.onboarded)
      setAvatar(user.avatar || localStorage.getItem(`avatar_${user.email}`) || '')
    }
  }, [user])

  useEffect(() => {
    const handleAvatarChange = () => {
      if (user?.email) {
        setAvatar(user.avatar || localStorage.getItem(`avatar_${user.email}`) || '')
      }
    }
    window.addEventListener('avatarChanged', handleAvatarChange)
    return () => window.removeEventListener('avatarChanged', handleAvatarChange)
  }, [user])

  function dismissOnboarding() {
    localStorage.setItem('devlab-onboarded', 'true')
    setShowOnboarding(false)
    if (user) {
      user.onboarded = true
      markOnboarded().catch(err => console.error('Failed to sync onboarding to database:', err))
    }
  }

  useEffect(() => {
    fetch('/api/tracks')
      .then(r => r.json())
      .then((d: Track[]) => {
        setTracks(d)
        const xp = d.reduce((sum, t) => sum + t.completedScenarios * 100, 0)
        setTotalXp(xp)
      })
      .catch(() => navigate('/login'))
    fetch('/api/progress/activity')
      .then(r => r.json())
      .then(setActivities)
      .catch(() => {})
    fetch('/api/streak')
      .then(r => r.json())
      .then(d => setStreak(d.currentStreak || 0))
      .catch(() => {})
    fetch('/api/xp-history')
      .then(r => r.json())
      .then(setXpHistory)
      .catch(() => {})
    fetch('/api/quests')
      .then(r => r.json())
      .then(setQuests)
      .catch(() => {})
    getTrendingCommunity()
      .then(d => setTrending(d.results))
      .catch(() => {})
  }, [navigate])

  async function handleShare() {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'DevLab Academy', text: `Saya sudah mencapai Level ${level} (${getLevelTitle(level)}) di DevLab Academy!`, url: window.location.href })
      } catch {}
    } else {
      await navigator.clipboard.writeText(window.location.href)
      showToast('Link disalin ke clipboard!', 'success')
    }
  }

  async function handleClaimQuest(questId: string, reward: number) {
    try {
      await fetch(`/api/quests/${questId}/claim`, { method: 'POST' })
      showToast(`+${reward} XP berhasil diklaim!`, 'xp', reward, 'xp')
      const res = await fetch('/api/quests')
      setQuests(await res.json())
    } catch {}
  }

  const level = getLevel(totalXp)
  const levelPct = getLevelProgress(totalXp)
  const levelTitle = getLevelTitle(level)
  const completed = tracks.reduce((s, t) => s + t.completedScenarios, 0)
  const total = tracks.reduce((s, t) => s + t.totalScenarios, 0)
  const isNewUser = completed === 0

  function handleMulaiBelajar() {
    const firstTrack = tracks[0]
    if (firstTrack) navigate(`/modules/${firstTrack.slug}`)
  }

  function handleLanjutkan() {
    const incomplete = tracks.find(t => t.completedScenarios < t.totalScenarios)
    navigate(`/modules/${incomplete?.slug || tracks[0]?.slug || 'devops'}`)
  }

  return (
    <div className="page-content">
      {showOnboarding && (
        <div className="onboarding-overlay">
          <div className="onboarding-card">
            <button className="onboarding-close" onClick={dismissOnboarding}><X size={18} /></button>
            <Zap size={40} color="var(--yellow)" />
            <h2>Selamat datang di DevLab Academy!</h2>
            <p>Platform belajar interaktif untuk DevOps, Networking, dan Cyber Security.</p>
            <div className="onboarding-steps">
              <div className="onboarding-step">
                <div className="onboarding-num">1</div>
                <div><strong>Pilih Track</strong> — Pilih jalur belajar yang ingin kamu kuasai.</div>
              </div>
              <div className="onboarding-step">
                <div className="onboarding-num">2</div>
                <div><strong>Baca Materi</strong> — Pelajari konsep dengan penjelasan mendalam.</div>
              </div>
              <div className="onboarding-step">
                <div className="onboarding-num">3</div>
                <div><strong>Praktek Langsung</strong> — Coba perintah di Terminal Lab bawaan.</div>
              </div>
              <div className="onboarding-step">
                <div className="onboarding-num">4</div>
                <div><strong>Uji Pemahaman</strong> — Kerjakan kuis untuk menguji kemampuan.</div>
              </div>
            </div>
            <button className="btn-primary" onClick={dismissOnboarding}>Mulai Belajar!</button>
          </div>
        </div>
      )}

      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
        <div className="app-header-right">
          <div className="header-level">Level {level}</div>
          <span style={{ fontSize: '0.6875rem', color: 'var(--muted)', marginLeft: '-0.375rem' }}>{levelTitle}</span>
          <div className="header-xp"><Star size={14} /> {totalXp} XP</div>
          <div className="header-streak"><Flame size={14} /> {streak}</div>
          <button className="btn-text" onClick={() => navigate('/terminal')} style={{ fontSize: '0.75rem' }}><Terminal size={14} /> Terminal</button>
          <button className="btn-text" onClick={() => navigate('/assignments')} style={{ fontSize: '0.75rem' }}><FileQuestion size={14} /> Tugas</button>
          <button className="btn-text" onClick={() => navigate('/community')} style={{ fontSize: '0.75rem' }}><Users size={14} /> Komunitas</button>
          <button className="btn-primary" onClick={() => navigate('/community/create')} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.75rem', background: 'var(--purple-dark, #5b21b6)' }}><Zap size={14} /> Buat Konten</button>
          <button className="btn-text" onClick={() => navigate('/leaderboard')} style={{ fontSize: '0.75rem' }}><Trophy size={14} /> Peringkat</button>
          <button className="btn-text" onClick={() => navigate('/tech-hub')} style={{ fontSize: '0.75rem', color: 'var(--purple)' }}><Sparkles size={14} /> Tech Hub</button>
          <button className="btn-text" onClick={() => navigate('/jobs')} style={{ fontSize: '0.75rem', color: 'var(--green)' }}><Briefcase size={14} /> Lowongan</button>
          {(user?.companyMemberships?.length ?? 0) > 0 ? (
            <button className="btn-text" onClick={() => navigate('/company/manage')} style={{ fontSize: '0.75rem', color: 'var(--blue-bright, #60a5fa)' }}>
              <Briefcase size={14} /> {user!.companyMemberships![0].company.name}
            </button>
          ) : (
            <button className="btn-text" onClick={() => navigate('/recruiter')} style={{ fontSize: '0.75rem', color: 'var(--blue-bright, #60a5fa)' }}><Briefcase size={14} /> Perusahaan</button>
          )}
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <div className="header-avatar" onClick={() => navigate('/profile')} style={{ cursor: 'pointer', overflow: 'hidden', padding: 0 }}>
            {avatar ? <img src={avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (user?.name?.[0] || 'U')}
          </div>
        </div>
      </header>

      <div className="container">
        <div className="dashboard-grid">
          <div className="welcome-section">
            <div className="welcome-text">
              <h2>{isNewUser ? `Halo, ${user?.name || 'User'}! Siap belajar?` : `Selamat datang kembali, ${user?.name || 'User'}!`}</h2>
              <p>Kuasai DevOps, Networking, dan Cyber Security dengan lab interaktif</p>
            </div>
            <div className="welcome-cta">
              {isNewUser ? (
                <button className="btn-primary" onClick={handleMulaiBelajar} style={{ width: 'auto' }}><Play size={16} /> Mulai Belajar</button>
              ) : (
                <button className="btn-primary" onClick={handleLanjutkan} style={{ width: 'auto' }}><Play size={16} /> Lanjutkan</button>
              )}
            </div>
          </div>

          {trending.length > 0 && (
            <div className="activity-section">
              <div style={{
                background: 'linear-gradient(135deg, rgba(255,107,53,0.08), rgba(255,165,0,0.06))',
                border: '1px solid rgba(255,107,53,0.2)',
                borderRadius: 'var(--radius-lg, 12px)',
                padding: '1rem',
                position: 'relative',
                overflow: 'hidden',
              }}>
                {/* Decorative glow */}
                <div style={{
                  position: 'absolute', top: '-40%', right: '-10%',
                  width: '200px', height: '200px',
                  background: 'radial-gradient(circle, rgba(255,107,53,0.12) 0%, transparent 70%)',
                  borderRadius: '50%', pointerEvents: 'none',
                }} />
                {/* Header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div style={{
                      width: '32px', height: '32px', borderRadius: '8px',
                      background: 'linear-gradient(135deg, rgba(255,107,53,0.15), rgba(255,165,0,0.15))',
                      border: '1px solid rgba(255,107,53,0.25)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Flame size={16} color="var(--orange, #f97316)" />
                    </div>
                    <h3 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 700 }}>Trending di Komunitas</h3>
                  </div>
                  <button className="btn-text" onClick={() => navigate('/community?sort=hot')}
                    style={{ fontSize: '0.75rem', color: 'var(--orange, #f97316)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    Jelajahi <ArrowRight size={12} />
                  </button>
                </div>
                <p style={{ margin: '-0.5rem 0 1rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
                  Konten buatan komunitas yang paling ramai saat ini — berdasarkan interaksi terbaru
                </p>
                {/* Grid of cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: '0.75rem' }}>
                  {trending.map(s => {
                    const Icon = s.type === 'multiple-choice' ? Star : s.type === 'terminal-lab' ? Terminal : BookOpen
                    return (
                      <div key={s.id} onClick={() => navigate(`/community/${s.id}`)} style={{
                        padding: '0.875rem', borderRadius: 'var(--radius-md, 8px)',
                        border: '1px solid var(--border)', cursor: 'pointer',
                        background: 'var(--card-bg, var(--bg))',
                        transition: 'all 0.2s',
                      }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--orange, #f97316)'; e.currentTarget.style.transform = 'translateY(-2px)' }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', marginBottom: '0.5rem' }}>
                          <div style={{
                            width: '22px', height: '22px', borderRadius: '5px',
                            background: s.type === 'multiple-choice' ? 'rgba(234,179,8,0.12)' : s.type === 'terminal-lab' ? 'rgba(16,185,129,0.12)' : 'rgba(59,130,246,0.12)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                          }}>
                            <Icon size={12} color={s.type === 'multiple-choice' ? 'var(--yellow)' : s.type === 'terminal-lab' ? 'var(--green)' : 'var(--blue-bright)'} />
                          </div>
                          <span style={{ fontSize: '0.625rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.04em', fontWeight: 600 }}>
                            {s.type === 'multiple-choice' ? 'Kuis' : s.type === 'terminal-lab' ? 'Lab' : 'Materi'}
                          </span>
                        </div>
                        <h4 style={{ margin: '0 0 0.25rem', fontSize: '0.8125rem', fontWeight: 700, lineHeight: 1.3 }}>{s.title}</h4>
                        <p style={{ margin: '0 0 0.5rem', fontSize: '0.6875rem', color: 'var(--muted)', lineHeight: 1.4, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{s.desc}</p>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.625rem', color: 'var(--muted)' }}>
                          <span style={{ fontWeight: 600, color: 'var(--fg)' }}>{s.user.name}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Eye size={10} /> {s.viewCount}</span>
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Heart size={10} /> {s.likeCount}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )}

          <div className="xp-bar-container">
            <div className="xp-bar-header">
              <span className="label"><BarChart3 size={14} /> Level {level} &mdash; {levelTitle} &rarr; {level + 1}</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <span className="value">{totalXp % 500} / 500 XP</span>
                <button className="share-btn" onClick={handleShare} title="Bagikan Progress"><Share2 size={14} /></button>
              </div>
            </div>
            <div className="xp-bar-track">
              <div className="xp-bar-fill" style={{ width: `${levelPct}%` }} />
            </div>
          </div>

          <div className="stats-row">
            <div className="stat-card">
              <BookOpen size={20} color="var(--blue-bright)" style={{ margin: '0 auto 0.375rem' }} />
              <div className="stat-value">{completed}</div>
              <div className="stat-label">Selesai</div>
            </div>
            <div className="stat-card">
              <CheckCircle size={20} color="var(--green)" style={{ margin: '0 auto 0.375rem' }} />
              <div className="stat-value">{total}</div>
              <div className="stat-label">Total Skenario</div>
            </div>
            <div className="stat-card">
              <Flame size={20} color="var(--orange)" style={{ margin: '0 auto 0.375rem' }} />
              <div className="stat-value">{streak}</div>
              <div className="stat-label">Streak (hari)</div>
            </div>
            <div className="stat-card">
              <Star size={20} color="var(--yellow)" style={{ margin: '0 auto 0.375rem' }} />
              <div className="stat-value">{totalXp}</div>
              <div className="stat-label">Total XP &mdash; {levelTitle}</div>
            </div>
          </div>

          {quests.length > 0 && (
            <div className="activity-section">
              <h3><Zap size={16} /> Misi Harian</h3>
              <div className="quests-grid">
                {quests.slice(0, 3).map(q => {
                  const Icon = questIcons[q.type] || Zap
                  const pct = q.target > 0 ? Math.min(100, Math.round(q.progress / q.target * 100)) : 0
                  const isComplete = q.completed && !q.claimed
                  const isClaimed = q.claimed
                  return (
                    <div key={q.id} className="quest-card">
                      <div className="quest-card-header">
                        <div className={`quest-card-icon ${q.type}`}><Icon size={16} /></div>
                        <div className="quest-card-desc">{questLabels[q.type] || q.type}</div>
                      </div>
                      <div className="quest-card-progress">
                        <div className="quest-bar-bg">
                          <div className={`quest-bar-fill ${pct >= 100 ? 'done' : ''}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="quest-bar-label">{q.progress}/{q.target}</span>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                        {isClaimed ? (
                          <button className="quest-claim-btn claimed" disabled>Di Klaim</button>
                        ) : isComplete ? (
                          <button className="quest-claim-btn" onClick={() => handleClaimQuest(q.id, q.reward)}>Klaim</button>
                        ) : (
                          <button className="quest-claim-btn" disabled style={{ background: 'var(--border)', color: 'var(--muted)' }}>Belum</button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          <div className="search-hint-bar" onClick={() => {
            window.dispatchEvent(new KeyboardEvent('keydown', { ctrlKey: true, key: 'k', bubbles: true }))
          }}>
            <Search size={14} color="var(--muted)" />
            <span>Cari skenario, modul, atau topik...</span>
            <span className="search-hint-kbd">Ctrl+K</span>
          </div>

          <div className="activity-section">
            <h3><BarChart3 size={16} /> Progress Track</h3>
            {tracks.length === 0 ? (
              <div className="empty-card">
                <BookOpen size={32} color="var(--muted)" />
                <p>Belum ada track tersedia.</p>
              </div>
            ) : (
              <div className="track-grid">
                {tracks.map(t => {
                  const Icon = trackIcons[t.slug] || Settings
                  const pct = t.totalScenarios > 0 ? Math.round(t.completedScenarios / t.totalScenarios * 100) : 0
                  const allDone = t.completedScenarios === t.totalScenarios
                  const slugClass = t.slug
                  return (
                    <div key={t.id} className={`track-card ${allDone ? 'track-done' : ''}`} onClick={() => navigate(`/modules/${t.slug}`)}>
                      <div className="track-card-top">
                        <CircularProgress pct={pct} slug={t.slug} />
                        <div className="track-card-pct">{pct}%</div>
                      </div>
                      <div className="track-card-info">
                        <div className="track-card-name">{t.name}</div>
                        <div className="track-card-desc">{t.desc}</div>
                      </div>
                      <div className="track-card-bar">
                        <div className="track-bar-bg">
                          <div className={`track-bar-fill ${slugClass}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="track-bar-label">{t.completedScenarios}/{t.totalScenarios}</span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="activity-section">
            <h3><Activity size={16} /> Aktivitas Terbaru</h3>
            <div className="activity-list">
              {activities.length === 0 ? (
                <div className="empty-state">
                  <div className="empty-icon">
                    <Activity size={32} />
                  </div>
                  <h3>{isNewUser ? 'Belum ada aktivitas' : 'Tidak ada aktivitas baru'}</h3>
                  <p>{isNewUser ? 'Mulai petualangan belajar kamu dengan memilih track di atas!' : 'Selesaikan skenario untuk melihat aktivitas terbaru.'}</p>
                  {isNewUser && tracks.length > 0 && (
                    <button className="btn-primary" onClick={handleMulaiBelajar} style={{ width: 'auto', marginTop: '0.75rem' }}>
                      <Play size={16} /> Mulai Belajar
                    </button>
                  )}
                </div>
              ) : (
                activities.map((a, i) => (
                  <div key={i} className="activity-item" onClick={() => navigate(`/lab/${a.scenarioId}`)} style={{ cursor: 'pointer' }}>
                    <div className={`activity-icon ${a.type === 'lesson' || a.type === 'lesson-lab' ? 'lesson' : a.type === 'multiple-choice' ? 'quiz' : 'lab'}`}>
                      {a.type === 'multiple-choice' ? <Star size={16} /> : <Terminal size={16} />}
                    </div>
                    <div className="activity-text">
                      <div className="title">{a.title}</div>
                      <div className="meta">{a.meta}</div>
                    </div>
                    <div className="activity-xp">+{a.xp} XP</div>
                  </div>
                ))
              )}
            </div>
          </div>

          {xpHistory.length > 0 && (
            <div className="activity-section">
              <h3><Clock size={16} /> XP History</h3>
              <div className="xp-history-list">
                {xpHistory.slice(0, 10).map((item) => (
                  <div key={item.id} className="xp-history-item">
                    <div className="xp-history-dot" />
                    <div className="xp-history-body">
                      <div className="xp-history-label">{item.label}</div>
                      <div className="xp-history-source">{item.source}</div>
                      <div className="xp-history-time">{timeAgo(item.createdAt)}</div>
                    </div>
                    <div className="xp-history-amount">+{item.amount} XP</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="activity-section">
            <h3><Award size={16} /> Pencapaian</h3>
            {completed === 0 && totalXp === 0 ? (
              <div className="empty-state small">
                <div className="empty-icon"><Award size={24} /></div>
                <h3>Belum ada pencapaian</h3>
                <p>Selesaikan skenario untuk membuka badge dan pencapaian.</p>
              </div>
            ) : (
              <div className="badges-row">
                <div className="badge-wrap">
                  <div className={`badge-item ${completed > 0 ? 'badge-unlock' : 'locked'}`} title="Pertama Selesai"><CheckCircle size={18} color={completed > 0 ? 'var(--green)' : undefined} /></div>
                  {completed === 0 && <span className="badge-progress">0/1 lab</span>}
                </div>
                <div className="badge-wrap">
                  <div className={`badge-item ${streak >= 3 ? 'badge-unlock' : 'locked'}`} title="Streak 3 Hari"><Flame size={18} color={streak >= 3 ? 'var(--orange)' : undefined} /></div>
                  {streak < 3 && <span className="badge-progress">{streak}/3 streak</span>}
                </div>
                <div className="badge-wrap">
                  <div className="badge-item locked" title="Streak 7 Hari"><Flame size={18} /></div>
                  <span className="badge-progress">{streak}/7 streak</span>
                </div>
                <div className="badge-wrap">
                  <div className={`badge-item ${completed > 0 ? 'badge-unlock' : 'locked'}`} title="DevOps Beginner"><Settings size={18} color={completed > 0 ? 'var(--blue)' : undefined} /></div>
                  {completed === 0 && <span className="badge-progress">0/1 lab</span>}
                </div>
                <div className="badge-wrap">
                  <div className="badge-item locked" title="Networking Beginner"><Globe size={18} /></div>
                  <span className="badge-progress">0/1 lab</span>
                </div>
                <div className="badge-wrap">
                  <div className="badge-item locked" title="Security Beginner"><Shield size={18} /></div>
                  <span className="badge-progress">0/1 lab</span>
                </div>
                <div className="badge-wrap">
                  <div className={`badge-item ${totalXp >= 100 ? 'badge-unlock' : 'locked'}`} title="100 XP"><Star size={18} color={totalXp >= 100 ? 'var(--yellow)' : undefined} /></div>
                  {totalXp < 100 && <span className="badge-progress">{totalXp}/100 XP</span>}
                </div>
                <div className="badge-wrap">
                  <div className={`badge-item ${totalXp >= 500 ? 'badge-unlock' : 'locked'}`} title="500 XP"><Trophy size={18} color={totalXp >= 500 ? 'var(--yellow)' : undefined} /></div>
                  {totalXp < 500 && <span className="badge-progress">{totalXp}/500 XP</span>}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
