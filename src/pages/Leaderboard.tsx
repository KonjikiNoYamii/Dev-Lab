import { useEffect, useState, createElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { Trophy, Medal, ArrowLeft, Zap, Star, BarChart3, Users, Shield, Globe, Settings, Award, Sun, Moon, User } from 'lucide-react'
import { useAuth } from '../api/auth'
import { api } from '../api/auth'
import { useTheme } from '../hooks/useTheme'

interface Entry { userId: string; name: string; avatar?: string; xp: number; completed: number }

export default function Leaderboard() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggle } = useTheme()
  const [global, setGlobal] = useState<{ top10: Entry[]; currentUser?: Entry; rank: number; total: number } | null>(null)
  const [tracks, setTracks] = useState<{ slug: string; name: string }[]>([])
  const [activeTrack, setActiveTrack] = useState<string | null>(null)
  const [trackData, setTrackData] = useState<{ top10: Entry[]; rank: number } | null>(null)
  const [avatar, setAvatar] = useState('')

  useEffect(() => {
    if (user) {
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

  useEffect(() => {
    api('/api/leaderboard').then(setGlobal).catch(() => navigate('/login'))
    api('/api/tracks').then((d: any[]) => setTracks(d.map((t: any) => ({ slug: t.slug, name: t.name })))).catch(() => {})
  }, [navigate])

  useEffect(() => {
    if (activeTrack) {
      api(`/api/leaderboard/${activeTrack}`).then(setTrackData).catch(() => {})
    } else {
      setTrackData(null)
    }
  }, [activeTrack])

  const top10 = activeTrack ? trackData?.top10 || [] : global?.top10 || []
  const rank = activeTrack ? trackData?.rank || 0 : global?.rank || 0
  const total = activeTrack ? trackData?.total || 0 : global?.total || 0
  const currentUserEntry = activeTrack ? trackData?.currentUser : global?.currentUser

  const iconMap: Record<string, typeof Settings> = { devops: Settings, networking: Globe, security: Shield, fundamentals: Award }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
        </div>
        <div className="app-header-right">
          <button className="theme-toggle" onClick={toggle} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <span className="header-xp"><Star size={14} /> {global?.currentUser?.xp || 0} XP</span>
          <div className="header-avatar" onClick={() => navigate('/profile')} style={{ cursor: 'pointer', overflow: 'hidden', padding: 0 }}>
            {avatar ? <img src={avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (user?.name?.[0] || 'U')}
          </div>
        </div>
      </header>

      <div className="container narrow">
        <div className="activity-section" style={{ marginTop: '1.5rem' }}>
          <h3><Trophy size={16} /> Papan Peringkat</h3>
          <p className="subtitle">Rank #{rank} dari {total} pengguna</p>
        </div>

        <div className="leaderboard-tabs">
          <div className={`leaderboard-tab ${!activeTrack ? 'active' : ''}`} onClick={() => setActiveTrack(null)}>
            <Trophy size={14} /> Global
          </div>
          {tracks.map(t => (
            <div key={t.slug} className={`leaderboard-tab ${activeTrack === t.slug ? 'active' : ''}`} onClick={() => setActiveTrack(t.slug)}>
              {createElement(iconMap[t.slug] || Settings, { size: 14 })} {t.name}
            </div>
          ))}
        </div>

        <div className="leaderboard-list">
          {top10.map((entry, i) => {
            const isMe = entry.userId === global?.currentUser?.userId
            return (
              <div key={entry.userId} className={`leaderboard-row ${isMe ? 'current-user' : ''}`} onClick={() => navigate(`/profile/${entry.userId}`)} style={{ cursor: 'pointer' }}>
                <div className={`leaderboard-rank ${i < 3 ? ['top1', 'top2', 'top3'][i] : ''}`}>
                  {i === 0 ? <Medal size={12} /> : i === 1 ? <Medal size={12} /> : i === 2 ? <Medal size={12} /> : `#${i + 1}`}
                </div>
                <div className="leaderboard-name" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                  <div style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '50%',
                    background: 'var(--surface-light, #202030)',
                    border: '1px solid var(--border)',
                    overflow: 'hidden',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    flexShrink: 0,
                  }}>
                    {entry.avatar ? (
                      <img src={entry.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    ) : (
                      entry.name?.[0] || 'U'
                    )}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <span>{entry.name}</span>
                    {isMe && <span className="you-badge">(kamu)</span>}
                  </div>
                </div>
                <div className="leaderboard-completed">{entry.completed} selesai</div>
                <div className="leaderboard-xp">{entry.xp} XP</div>
              </div>
            )
          })}
          {top10.length === 0 && (
            <div className="empty-state small">
              <div className="empty-icon"><Users size={24} /></div>
              <h3>Belum ada data</h3>
              <p>Mulai belajar untuk muncul di papan peringkat!</p>
            </div>
          )}
          {rank > 10 && currentUserEntry && (
            <div className="leaderboard-row current-user">
              <div className="leaderboard-rank">#{rank}</div>
              <div className="leaderboard-info">
                <div className="leaderboard-avatar">
                  {currentUserEntry.avatar ? <img src={currentUserEntry.avatar} alt="" /> : <User size={18} />}
                </div>
                <div className="leaderboard-name">{currentUserEntry.name} <span className="you-badge">(kamu)</span></div>
              </div>
              <div className="leaderboard-completed">{currentUserEntry.completed} selesai</div>
              <div className="leaderboard-xp">{currentUserEntry.xp} XP</div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
