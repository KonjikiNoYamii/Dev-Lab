import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { useTheme } from '../hooks/useTheme'
import { showToast } from '../components/Toast'
import PlacementDialog from '../components/PlacementDialog'
import { BookOpen, CheckCircle, Flame, Star, Trophy, Zap, Activity, Award, BarChart3, Shield, Globe, Settings, Terminal, Play, X, Search, Sun, Moon, Share2, Clock, Link2, Users, FileQuestion, Sparkles, Briefcase, ArrowRight, Eye, Heart, AlertTriangle, Snowflake, ShoppingCart, Bug, GitBranch, Layers, GraduationCap } from 'lucide-react'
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
  complete_scenario: 'Selesaikan 1 Skenario',
  debug_streak: 'Perbaiki Bug Tanpa Hint',
}

const questIcons: Record<string, typeof Terminal> = {
  complete_labs: Terminal,
  earn_xp: Zap,
  complete_quizzes: Star,
  complete_lessons: BookOpen,
  streak_maintain: Flame,
  complete_scenario: Play,
  debug_streak: Bug,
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

const ICON_MAP: Record<string, any> = {
  star: Star, flame: Flame, trophy: Trophy, shield: Shield, award: Award,
  check: CheckCircle, terminal: Terminal, 'git-branch': GitBranch, bug: Bug,
  layers: Layers, globe: Globe, 'check-circle': CheckCircle, 'graduation-cap': GraduationCap,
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
  const [freezeTokens, setFreezeTokens] = useState(0)
  const [frozenUsed, setFrozenUsed] = useState(0)
  const [badges, setBadges] = useState<any[]>([])
  const [showPlacement, setShowPlacement] = useState(false)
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

  async function buyFreeze() {
    try {
      const res = await fetch('/api/streak/buy-freeze', { method: 'POST' })
      const data = await res.json()
      if (!res.ok) { showToast(data.error || 'Gagal membeli freeze', 'error'); return }
      setFreezeTokens(data.freezeTokens)
      showToast(`Freeze dibeli! -${data.cost} XP`, 'success')
    } catch { showToast('Gagal membeli freeze', 'error') }
  }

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
      .then(d => {
        setStreak(d.currentStreak || 0)
        setFreezeTokens(d.freezeTokens ?? 0)
        setFrozenUsed(d.frozenUsed ?? 0)
      })
      .catch(() => {})
    fetch('/api/badges')
      .then(r => r.json())
      .then(setBadges)
      .catch(() => {})
    fetch('/api/placement')
      .then(r => r.json())
      .then(d => { if (!d.done) setShowPlacement(true) })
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
      {showPlacement && <PlacementDialog onDone={() => setShowPlacement(false)} />}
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
          <div className="header-streak"><Flame size={14} /> {streak}{frozenUsed > 0 && <Snowflake size={12} style={{ marginLeft: '0.25rem', color: 'var(--blue)' }} />}</div>
          {freezeTokens > 0 && <div className="header-freeze" title={`${freezeTokens} freeze tersisa`} style={{ fontSize: '0.6875rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.125rem', marginLeft: '-0.5rem' }}><Snowflake size={12} />{freezeTokens}</div>}
          <button className="btn-text" onClick={() => navigate('/terminal')} style={{ fontSize: '0.75rem' }}><Terminal size={14} /> Terminal</button>
          <button className="btn-text" onClick={() => navigate('/playground/sql')} style={{ fontSize: '0.75rem', color: 'var(--green)' }}><Terminal size={14} /> SQL</button>
          <button className="btn-text" onClick={() => navigate('/playground/code')} style={{ fontSize: '0.75rem', color: 'var(--purple)' }}><Terminal size={14} /> Code</button>
          <button className="btn-text" onClick={() => navigate('/incidents')} style={{ fontSize: '0.75rem', color: 'var(--red)' }}><AlertTriangle size={14} /> Insiden</button>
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
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Flame size={16} color="var(--orange)" /> Trending di Komunitas
                </h3>
                <button className="btn-text" onClick={() => navigate('/community?sort=hot')}
                  style={{ fontSize: '0.75rem', color: 'var(--orange, #f97316)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  Jelajahi <ArrowRight size={12} />
                </button>
              </div>
              <p style={{ margin: '-0.25rem 0 1rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
                Konten komunitas paling ramai saat ini
              </p>
              {(() => {
                const s = trending[0]
                const Icon = s.type === 'multiple-choice' ? Star : s.type === 'terminal-lab' ? Terminal : BookOpen
                const tags: string[] = (() => {
                  try { return JSON.parse(s.tags) } catch { return s.tags ? s.tags.split(',').map(t => t.trim()) : [] }
                })()
                const diffLabel: Record<string, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' }
                return (
                  <div key={s.id} onClick={() => navigate(`/community/${s.id}`)} style={{
                    display: 'flex', gap: '1.25rem', padding: '1.25rem', borderRadius: 'var(--radius)',
                    border: '1px solid var(--border)',
                    background: 'linear-gradient(135deg, rgba(255,107,53,0.04), rgba(255,165,0,0.02))',
                    cursor: 'pointer', transition: 'all 0.2s',
                    position: 'relative', overflow: 'hidden',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--orange)'; e.currentTarget.style.transform = 'translateY(-2px)'; e.currentTarget.style.boxShadow = '0 4px 20px rgba(255,107,53,0.1)' }}
                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = 'none' }}>
                    {/* left accent */}
                    <div style={{
                      position: 'absolute', left: 0, top: 0, bottom: 0, width: '3px',
                      background: 'linear-gradient(180deg, var(--orange, #f97316), #ff8c00)',
                      borderRadius: '0 2px 2px 0',
                    }} />
                    {/* icon */}
                    <div style={{
                      width: '48px', height: '48px', borderRadius: '12px', flexShrink: 0,
                      background: s.type === 'multiple-choice' ? 'rgba(234,179,8,0.12)' : s.type === 'terminal-lab' ? 'rgba(16,185,129,0.12)' : 'rgba(59,130,246,0.12)',
                      border: `1px solid ${s.type === 'multiple-choice' ? 'rgba(234,179,8,0.2)' : s.type === 'terminal-lab' ? 'rgba(16,185,129,0.2)' : 'rgba(59,130,246,0.2)'}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <Icon size={22} color={s.type === 'multiple-choice' ? 'var(--yellow)' : s.type === 'terminal-lab' ? 'var(--green)' : 'var(--blue-bright)'} />
                    </div>
                    {/* content */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.375rem', flexWrap: 'wrap' }}>
                        <span style={{
                          fontSize: '0.625rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                          color: s.type === 'multiple-choice' ? 'var(--yellow)' : s.type === 'terminal-lab' ? 'var(--green)' : 'var(--blue-bright)',
                        }}>
                          {s.type === 'multiple-choice' ? 'Kuis' : s.type === 'terminal-lab' ? 'Lab' : 'Materi'}
                        </span>
                        {s.difficulty && s.difficulty !== 'beginner' && (
                          <span style={{
                            fontSize: '0.625rem', fontWeight: 600, padding: '0.125rem 0.375rem', borderRadius: '4px',
                            background: s.difficulty === 'advanced' ? 'rgba(239,68,68,0.1)' : 'rgba(249,115,22,0.1)',
                            color: s.difficulty === 'advanced' ? 'var(--red)' : 'var(--orange)',
                          }}>
                            {diffLabel[s.difficulty] || s.difficulty}
                          </span>
                        )}
                        <span style={{
                          fontSize: '0.625rem', fontWeight: 700, padding: '0.125rem 0.375rem', borderRadius: '4px',
                          background: 'rgba(255,107,53,0.12)', color: 'var(--orange)',
                        }}>
                          TERPOPULER
                        </span>
                      </div>
                      <h4 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 700, lineHeight: 1.3 }}>{s.title}</h4>
                      <p style={{ margin: '0 0 0.75rem', fontSize: '0.8125rem', color: 'var(--muted)', lineHeight: 1.5 }}>{s.desc}</p>
                      {tags.length > 0 && (
                        <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
                          {tags.slice(0, 4).map(t => (
                            <span key={t} style={{
                              fontSize: '0.625rem', padding: '0.125rem 0.375rem', borderRadius: '4px',
                              background: 'rgba(59,130,246,0.08)', color: 'var(--blue-bright)',
                            }}>
                              #{t}
                            </span>
                          ))}
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', fontSize: '0.6875rem', color: 'var(--muted)', flexWrap: 'wrap' }}>
                        <span style={{ fontWeight: 600, color: 'var(--fg)' }}>{s.user.name}</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Eye size={11} /> {s.viewCount} dilihat</span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}><Heart size={11} /> {s.likeCount} suka</span>
                        {s.aiEvaluated && (
                          <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--purple)' }}>
                            <Star size={11} /> Skor AI: {s.aiScore}
                          </span>
                        )}
                        <span style={{ fontSize: '0.625rem', color: 'var(--muted)' }}>
                          +{s.xpReward} XP
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', flexShrink: 0 }}>
                      <ArrowRight size={18} color="var(--muted)" />
                    </div>
                  </div>
                )
              })()}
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
            <div className="stat-card" style={{ position: 'relative' }}>
              <Flame size={20} color="var(--orange)" style={{ margin: '0 auto 0.375rem' }} />
              <div className="stat-value">{streak}{frozenUsed > 0 && <Snowflake size={14} style={{ marginLeft: '0.25rem', color: 'var(--blue)', verticalAlign: 'middle' }} />}</div>
              <div className="stat-label">Streak (hari)</div>
              <button className="btn-text" onClick={buyFreeze} style={{ fontSize: '0.625rem', padding: '0.25rem 0.5rem', marginTop: '0.375rem', color: 'var(--muted)' }}>
                <ShoppingCart size={10} /> Beli Freeze
              </button>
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
            {badges.length === 0 && completed === 0 && totalXp === 0 ? (
              <div className="empty-state small">
                <div className="empty-icon"><Award size={24} /></div>
                <h3>Belum ada pencapaian</h3>
                <p>Selesaikan skenario untuk membuka badge dan pencapaian.</p>
              </div>
            ) : (
              <div className="badges-row">
                {badges.map((b: any) => {
                  const Icon = ICON_MAP[b.icon]
                  const progress = b.slug === 'streak_3' ? `${streak}/3` :
                    b.slug === 'streak_7' ? `${streak}/7` :
                    b.slug.startsWith('xp_') ? `${totalXp}/${b.slug.split('_')[1]} XP` :
                    ''
                  return (
                    <div className="badge-wrap" key={b.slug}>
                      <div className={`badge-item ${b.unlocked ? 'badge-unlock' : 'locked'}`} title={b.desc || b.label}>
                        {Icon ? <Icon size={18} color={b.unlocked ? 'var(--yellow)' : undefined} /> : <span style={{ fontSize: '1.125rem' }}>{b.unlocked ? '🏅' : '🔒'}</span>}
                      </div>
                      {!b.unlocked && progress && <span className="badge-progress">{progress}</span>}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
