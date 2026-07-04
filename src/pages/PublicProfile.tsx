import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Star, Trophy, Flame, Award, CheckCircle, BookOpen, Terminal, Activity, BarChart3, Zap, Settings, Globe, Shield, Users, BadgeCheck, ExternalLink, Medal } from 'lucide-react'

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

const levelColors: Record<string, string> = {
  bronze: '#cd7f32',
  silver: '#c0c0c0',
  gold: '#ffd700',
  platinum: '#e5e4e2',
}

const levelLabels: Record<string, string> = {
  bronze: 'Bronze',
  silver: 'Silver',
  gold: 'Gold',
  platinum: 'Platinum',
}

interface ProfileData {
  name: string
  avatar: string
  totalXp: number
  level: number
  completedCount: number
  communityCount: number
  badges: { label: string; icon: string; slug: string }[]
  recentActivity: { type: string; title: string; meta: string; amount: number; createdAt: string; label: string }[]
  credentials: { id: string; trackSlug: string; trackName: string; level: string; score: number; issuedAt: string }[]
  trackProgress: { slug: string; name: string; icon: string; completed: number; total: number; avgScore: number }[]
}

export default function PublicProfile() {
  const { userId } = useParams()
  const navigate = useNavigate()
  const [profile, setProfile] = useState<ProfileData | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!userId) return
    fetch(`/api/profile/${userId}`)
      .then(r => r.json())
      .then(setProfile)
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [userId])

  if (loading) {
    return (
      <div className="page-content">
        <header className="app-header">
          <div className="app-header-left"><div className="app-header-logo" onClick={() => navigate('/dashboard')}><Zap size={20} color="var(--yellow)" /><span>DevLab Academy</span></div></div>
        </header>
        <div className="loading-state"><p>Memuat profil...</p></div>
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="page-content">
        <header className="app-header">
          <div className="app-header-left"><div className="app-header-logo" onClick={() => navigate('/dashboard')}><Zap size={20} color="var(--yellow)" /><span>DevLab Academy</span></div></div>
        </header>
        <div className="loading-state"><p style={{ color: 'var(--red)' }}>Profil tidak ditemukan</p></div>
      </div>
    )
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}><Zap size={20} color="var(--yellow)" /><span>DevLab Academy</span></div>
        </div>
        <div className="app-header-right">
          <button className="btn-text" onClick={() => navigate(-1)}><ArrowLeft size={14} /> Kembali</button>
        </div>
      </header>

      <div className="container" style={{ maxWidth: 900, paddingBottom: '4rem' }}>
        {/* Profile Header */}
        <div style={{
          background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)',
          padding: '2rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.5rem',
        }}>
          <div style={{
            width: 80, height: 80, borderRadius: '50%', background: 'var(--surface-2)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2rem', fontWeight: 700, flexShrink: 0,
          }}>
            {profile.avatar ? <img src={profile.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : profile.name[0]}
          </div>
            <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ fontSize: '1.5rem' }}>{profile.name}</h1>
            <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}><Star size={14} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} /> {profile.totalXp} XP</span>
              <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}><CheckCircle size={14} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} /> {profile.completedCount} selesai</span>
              {profile.communityCount > 0 && (
                <span style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}><Users size={14} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} /> {profile.communityCount} konten</span>
              )}
            </div>
            <div style={{ marginTop: '0.625rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.25rem' }}>
                <span><BarChart3 size={12} style={{ verticalAlign: 'middle', marginRight: '0.25rem' }} /> Level {profile.level}</span>
                <span>{profile.totalXp % 500} / 500 XP</span>
              </div>
              <div style={{ height: 6, background: 'var(--surface-2)', borderRadius: 999, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${(profile.totalXp % 500) / 500 * 100}%`, background: 'linear-gradient(90deg, var(--blue), var(--purple))', borderRadius: 999, transition: 'width 0.5s ease' }} />
              </div>
            </div>
          </div>
          {profile.credentials.length > 0 && (
            <div style={{ flexShrink: 0 }}>
              <BadgeCheck size={32} color="var(--green)" />
            </div>
          )}
        </div>

        {/* Skill Credentials */}
        {profile.credentials.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>
              <BadgeCheck size={16} style={{ verticalAlign: 'middle', marginRight: '0.375rem' }} />
              Skill Credentials (Terverifikasi)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '0.75rem' }}>
              {profile.credentials.map(c => (
                <div key={c.id} style={{
                  background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius)',
                  padding: '1rem', display: 'flex', alignItems: 'center', gap: '1rem',
                }}>
                  <div style={{
                    width: 48, height: 48, borderRadius: '0.75rem',
                    background: `${levelColors[c.level] || '#888'}20`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                  }}>
                    <Medal size={24} color={levelColors[c.level] || '#888'} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{c.trackName}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.125rem' }}>
                      {levelLabels[c.level] || c.level} &middot; Score: {c.score}%
                    </div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', marginTop: '0.125rem' }}>
                      Diterbitkan {timeAgo(c.issuedAt)}
                    </div>
                  </div>
                  <BadgeCheck size={18} color="var(--green)" style={{ flexShrink: 0 }} />
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Track Progress */}
        {profile.trackProgress && profile.trackProgress.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}>
              <BarChart3 size={16} style={{ verticalAlign: 'middle', marginRight: '0.375rem' }} />
              Progress Track
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {profile.trackProgress.map(t => {
                const pct = t.total > 0 ? Math.round((t.completed / t.total) * 100) : 0
                return (
                  <div key={t.slug} style={{
                    background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                    padding: '0.75rem 1rem',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                          <span style={{ fontWeight: 500, fontSize: '0.875rem' }}>{t.name}</span>
                          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                            {t.completed}/{t.total} &middot; Avg Score: {t.avgScore}%
                          </span>
                        </div>
                        <div className="progress-bar-track">
                          <div className="progress-fill" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {/* Badges */}
        {profile.badges && profile.badges.length > 0 && (
          <div style={{ marginBottom: '1.5rem' }}>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}><Award size={16} style={{ verticalAlign: 'middle', marginRight: '0.375rem' }} /> Pencapaian</h3>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              {profile.badges.map((b, i) => (
                <div key={i} style={{
                  background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)',
                  padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem',
                }}>
                  <Award size={16} color="var(--yellow)" />
                  <span style={{ fontSize: '0.8125rem' }}>{b.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Recent Activity */}
        {profile.recentActivity && profile.recentActivity.length > 0 && (
          <div>
            <h3 style={{ marginBottom: '0.75rem', fontSize: '1rem' }}><Activity size={16} style={{ verticalAlign: 'middle', marginRight: '0.375rem' }} /> Aktivitas Terbaru</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              {profile.recentActivity.slice(0, 5).map((a, i) => (
                <div key={i} style={{
                  display: 'flex', alignItems: 'center', gap: '0.75rem',
                  padding: '0.625rem 0.75rem', background: 'var(--card)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm)',
                }}>
                  <div className={`activity-icon ${a.type === 'lesson' || a.type === 'lesson-lab' ? 'lesson' : a.type === 'multiple-choice' ? 'quiz' : 'lab'}`}>
                    {a.type === 'multiple-choice' ? <Star size={14} /> : <Terminal size={14} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '0.8125rem', fontWeight: 500 }}>{a.label || a.title}</div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>{timeAgo(a.createdAt)}</div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--green)', fontWeight: 600, whiteSpace: 'nowrap' }}>+{a.amount} XP</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {(!profile.recentActivity || profile.recentActivity.length === 0) && profile.credentials.length === 0 && (!profile.badges || profile.badges.length === 0) && (
          <div className="empty-state" style={{ marginTop: '2rem' }}>
            <Users size={40} color="var(--muted)" />
            <h3>Belum ada aktivitas</h3>
            <p>Pengguna ini belum memiliki aktivitas belajar.</p>
          </div>
        )}
      </div>

      <style>{`
        .progress-bar-track { height: 6px; background: var(--surface-2); border-radius: 999px; overflow: hidden; }
        .progress-fill { height: 100%; background: linear-gradient(90deg, var(--blue), var(--purple)); border-radius: 999px; transition: width 0.5s ease; }
      `}</style>
    </div>
  )
}
