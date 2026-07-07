import { useEffect, useState, useRef, createElement } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { useTheme } from '../hooks/useTheme'
import { api } from '../api/auth'
import { Zap, ArrowLeft, Star, Trophy, Flame, Award, CheckCircle, BookOpen, Terminal, FileQuestion, BarChart3, Activity, Download, Sun, Moon, Camera, X, Lock, FileText, Info, Briefcase, Users, Bug, GitBranch, Layers, Globe, GraduationCap, Shield } from 'lucide-react'
import { getMyCommunity, type CommunityScenario } from '../api/community'
import { showToast } from '../components/Toast'
import { updateAvatar, toggleOpenToWork, updateProfile, getOwnProfile } from '../api/user'

function getLevel(xp: number) { return Math.floor(xp / 500) + 1 }
function getLevelProgress(xp: number) { return (xp % 500) / 500 * 100 }

const ICON_MAP: Record<string, any> = {
  star: Star,
  flame: Flame,
  trophy: Trophy,
  shield: Shield,
  award: Award,
  check: CheckCircle,
  terminal: Terminal,
  'git-branch': GitBranch,
  bug: Bug,
  layers: Layers,
  globe: Globe,
  'check-circle': CheckCircle,
  'graduation-cap': GraduationCap,
}

function renderBadgeIcon(icon: string, unlocked: boolean) {
  const Icon = ICON_MAP[icon]
  if (Icon) return <Icon size={18} color={unlocked ? 'var(--yellow)' : undefined} />
  return <span style={{ fontSize: '1.125rem' }}>{unlocked ? '🏅' : '🔒'}</span>
}

export default function Profile() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggle: toggleTheme } = useTheme()
  const [stats, setStats] = useState({ totalXp: 0, completedScenarios: 0, totalScenarios: 0, streak: 0, trackProgress: [] as any[], achievements: [] as any[] })
  const [certificates, setCertificates] = useState<{ slug: string; name: string; completed: number; total: number; eligible: boolean }[]>([])
  const [myScenarios, setMyScenarios] = useState<CommunityScenario[]>([])
  const [avatar, setAvatar] = useState('')
  const [hoverAvatar, setHoverAvatar] = useState(false)
  const [myTitle, setMyTitle] = useState('')
  const [openToWork, setOpenToWork] = useState(false)
  const [savingOpenToWork, setSavingOpenToWork] = useState(false)
  const [editingTitle, setEditingTitle] = useState(false)
  const [titleDraft, setTitleDraft] = useState('')
  const [showCropModal, setShowCropModal] = useState(false)
  const [imageObj, setImageObj] = useState<HTMLImageElement | null>(null)
  const [zoom, setZoom] = useState(1.0)
  const [offsetX, setOffsetX] = useState(0)
  const [offsetY, setOffsetY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const [startX, setStartX] = useState(0)
  const [startY, setStartY] = useState(0)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    api('/api/profile')
      .then(setStats)
      .catch(() => navigate('/login'))
    api('/api/certificates/status')
      .then((d: any) => setCertificates(d.certificates || []))
      .catch(() => {})
    getMyCommunity()
      .then(res => setMyScenarios(res.results))
      .catch(() => {})
    getOwnProfile()
      .then((d: any) => {
        setMyTitle(d.title || '')
        setOpenToWork(d.openToWork || false)
      })
      .catch(() => {})
  }, [navigate])

  useEffect(() => {
    if (user) {
      setAvatar(user.avatar || localStorage.getItem(`avatar_${user.email}`) || '')
    }
  }, [user])

  const level = getLevel(stats.totalXp)
  const levelPct = getLevelProgress(stats.totalXp)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    const reader = new FileReader()
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string
      const img = new Image()
      img.onload = () => {
        setImageObj(img)
        setZoom(1.0)
        setOffsetX(0)
        setOffsetY(0)
        setShowCropModal(true)
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  useEffect(() => {
    if (!canvasRef.current || !imageObj) return
    const canvas = canvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    ctx.clearRect(0, 0, canvas.width, canvas.height)

    ctx.save()
    ctx.translate(canvas.width / 2 + offsetX, canvas.height / 2 + offsetY)
    ctx.scale(zoom, zoom)

    const imgWidth = imageObj.width
    const imgHeight = imageObj.height
    const ratio = Math.min(canvas.width / imgWidth, canvas.height / imgHeight)
    const w = imgWidth * ratio
    const h = imgHeight * ratio
    ctx.drawImage(imageObj, -w / 2, -h / 2, w, h)
    ctx.restore()

    ctx.save()
    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
    ctx.beginPath()
    ctx.rect(0, 0, canvas.width, canvas.height)
    ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2 - 15, 0, Math.PI * 2, true)
    ctx.fill()

    ctx.strokeStyle = '#3b82f6'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(canvas.width / 2, canvas.height / 2, canvas.width / 2 - 15, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }, [imageObj, zoom, offsetX, offsetY])

  const handleMouseDown = (e: React.MouseEvent) => {
    if (!imageObj) return
    setIsDragging(true)
    setStartX(e.clientX - offsetX)
    setStartY(e.clientY - offsetY)
  }
  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !imageObj) return
    setOffsetX(e.clientX - startX)
    setOffsetY(e.clientY - startY)
  }
  const handleMouseUp = () => {
    setIsDragging(false)
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    if (!imageObj || e.touches.length !== 1) return
    setIsDragging(true)
    setStartX(e.touches[0].clientX - offsetX)
    setStartY(e.touches[0].clientY - offsetY)
  }
  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || !imageObj || e.touches.length !== 1) return
    setOffsetX(e.touches[0].clientX - startX)
    setOffsetY(e.touches[0].clientY - startY)
  }
  const handleTouchEnd = () => {
    setIsDragging(false)
  }

  const saveCrop = () => {
    if (!canvasRef.current || !imageObj || !user) return
    const srcCanvas = canvasRef.current
    const cropCanvas = document.createElement('canvas')
    cropCanvas.width = 180
    cropCanvas.height = 180
    const cropCtx = cropCanvas.getContext('2d')
    if (!cropCtx) return

    cropCtx.beginPath()
    cropCtx.arc(90, 90, 90, 0, Math.PI * 2)
    cropCtx.clip()

    cropCtx.drawImage(
      srcCanvas,
      15, 15, srcCanvas.width - 30, srcCanvas.height - 30,
      0, 0, 180, 180
    )

    const base64 = cropCanvas.toDataURL('image/jpeg', 0.85)
    localStorage.setItem(`avatar_${user.email}`, base64)
    setAvatar(base64)
    setShowCropModal(false)
    
    // Save to database
    updateAvatar(base64)
      .then(() => {
        // Also update local user object property if user is in memory
        user.avatar = base64
      })
      .catch((err) => {
        console.error('Failed to sync avatar to database:', err)
      })

    showToast('Foto profil diperbarui!', 'success')
    window.dispatchEvent(new Event('avatarChanged'))
  }

  if (!user) return null

  function downloadCertificate(slug: string) {
    window.open(`/api/certificate/${slug}`, '_blank')
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
        </div>
        <div className="app-header-right">
          {(user.companyMemberships?.length ?? 0) > 0 ? (
            <button className="btn-text" onClick={() => navigate('/company/manage')} style={{ fontSize: '0.75rem', color: 'var(--blue-bright, #60a5fa)', marginRight: '0.25rem' }}>
              <Briefcase size={14} /> {user.companyMemberships![0].company.name}
            </button>
          ) : (
            <button className="btn-text" onClick={() => navigate('/recruiter')} style={{ fontSize: '0.75rem', color: 'var(--blue-bright, #60a5fa)', marginRight: '0.25rem' }}>
              <Briefcase size={14} /> Perusahaan
            </button>
          )}
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
          <span className="header-level">Level {level}</span>
          <span className="header-xp"><Star size={14} /> {stats.totalXp} XP</span>
        </div>
      </header>

      <div className="container narrow">
        <div className="profile-header">
          <div
            className="profile-avatar"
            onClick={() => fileInputRef.current?.click()}
            onMouseEnter={() => setHoverAvatar(true)}
            onMouseLeave={() => setHoverAvatar(false)}
            style={{
              cursor: 'pointer',
              position: 'relative',
              overflow: 'hidden',
              borderRadius: '999px',
              border: '2px solid rgba(59, 130, 246, 0.2)',
            }}
          >
            {avatar ? (
              <img src={avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} alt="Avatar" />
            ) : (
              user.name[0]
            )}
            {hoverAvatar && (
              <div style={{
                position: 'absolute',
                inset: 0,
                background: 'rgba(0, 0, 0, 0.65)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '0.625rem',
                fontWeight: 600,
                animation: 'fadeIn 0.2s ease',
              }}>
                <Camera size={16} style={{ marginBottom: '2px' }} />
                <span>Ubah</span>
              </div>
            )}
          </div>
          <input
            type="file"
            ref={fileInputRef}
            style={{ display: 'none' }}
            accept="image/*"
            onChange={handleFileChange}
          />
          <div>
            <h1>{user.name}</h1>
            <p className="subtitle">{user.email}</p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.375rem', flexWrap: 'wrap' }}>
              {editingTitle ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <input
                    type="text"
                    value={titleDraft}
                    onChange={e => setTitleDraft(e.target.value)}
                    placeholder="e.g. DevOps Engineer"
                    style={{
                      padding: '0.25rem 0.5rem', borderRadius: '6px', border: '1px solid var(--border)',
                      background: 'var(--bg)', color: 'var(--fg)', fontSize: '0.8125rem', width: '200px',
                    }}
                    autoFocus
                    onKeyDown={e => {
                      if (e.key === 'Enter') {
                        updateProfile({ title: titleDraft }).then(() => {
                          setMyTitle(titleDraft)
                          setEditingTitle(false)
                          showToast('Title diperbarui!', 'success')
                        }).catch(() => showToast('Gagal menyimpan title', 'error'))
                      }
                      if (e.key === 'Escape') setEditingTitle(false)
                    }}
                  />
                  <button className="btn-text" onClick={() => setEditingTitle(false)} style={{ padding: '0.25rem' }}><X size={14} /></button>
                </div>
              ) : (
                <span
                  onClick={() => { setTitleDraft(myTitle); setEditingTitle(true) }}
                  style={{ fontSize: '0.8125rem', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem 0.5rem', borderRadius: '6px', border: '1px dashed var(--border)' }}
                >
                  {myTitle || 'Tambah title (e.g. DevOps Engineer)'}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', cursor: 'pointer', fontSize: '0.8125rem', userSelect: 'none' }}>
                <div
                  onClick={async () => {
                    if (savingOpenToWork) return
                    setSavingOpenToWork(true)
                    try {
                      const newVal = !openToWork
                      await toggleOpenToWork(newVal)
                      setOpenToWork(newVal)
                      showToast(newVal ? 'Kamu sekarang terlihat oleh perusahaan!' : 'Status pencarian kerja dinonaktifkan', 'success')
                    } catch { showToast('Gagal mengubah status', 'error') }
                    setSavingOpenToWork(false)
                  }}
                  style={{
                    width: '36px', height: '20px', borderRadius: '10px',
                    background: openToWork ? 'var(--green, #22c55e)' : 'var(--border)',
                    position: 'relative', cursor: 'pointer', transition: 'background 0.2s', flexShrink: 0,
                    opacity: savingOpenToWork ? 0.6 : 1,
                  }}
                >
                  <div style={{
                    width: '16px', height: '16px', borderRadius: '50%', background: '#fff',
                    position: 'absolute', top: '2px', left: openToWork ? '18px' : '2px',
                    transition: 'left 0.2s',
                  }} />
                </div>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <Users size={14} color="var(--green)" />
                  <strong>{openToWork ? 'Open to Work' : 'Tertutup untuk rekrutmen'}</strong>
                </span>
              </label>
            </div>
          </div>
        </div>

        <div className="xp-bar-container">
          <div className="xp-bar-header">
            <span className="label"><BarChart3 size={14} /> Level {level} → {level + 1}</span>
            <span className="value">{stats.totalXp % 500} / 500 XP</span>
          </div>
          <div className="xp-bar-track">
            <div className="xp-bar-fill" style={{ width: `${levelPct}%` }} />
          </div>
        </div>

        <div className="stats-row">
          <div className="stat-card">
            <CheckCircle size={20} color="var(--green)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{stats.completedScenarios}/{stats.totalScenarios}</div>
            <div className="stat-label">Selesai</div>
          </div>
          <div className="stat-card">
            <Star size={20} color="var(--yellow)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{stats.totalXp}</div>
            <div className="stat-label">Total XP</div>
          </div>
          <div className="stat-card">
            <Flame size={20} color="var(--orange)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{stats.streak}</div>
            <div className="stat-label">Streak</div>
          </div>
        </div>

        {stats.trackProgress.length > 0 && (
          <div className="profile-section">
            <h3><BarChart3 size={16} /> Progress Track</h3>
            {stats.trackProgress.map((t: any) => {
              const pct = t.total > 0 ? Math.round(t.completed / t.total * 100) : 0
              return (
                <div key={t.slug} className="profile-track-item" onClick={() => navigate(`/modules/${t.slug}`)}>
                  <div className="profile-track-name">{t.name}</div>
                  <div className="profile-track-bar"><div className="profile-track-fill" style={{ width: `${pct}%` }} /></div>
                  <div className="profile-track-pct">{t.completed}/{t.total}</div>
                </div>
              )
            })}
          </div>
        )}

        <div className="certificates-section">
          <h3><Award size={16} /> Sertifikat</h3>
          {certificates.length === 0 ? (
            <div className="empty-state small">
              <div className="empty-icon"><Award size={24} /></div>
              <h3>Belum ada sertifikat</h3>
              <p>Selesaikan seluruh skenario dalam satu track untuk mendapatkan sertifikat.</p>
            </div>
          ) : (
            <div className="certificates-grid">
              {certificates.map(c => (
                <div key={c.slug} className={`certificate-card ${c.eligible ? 'eligible' : 'locked'}`}>
                  <div className="certificate-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {c.eligible ? <FileText size={18} color="var(--purple)" /> : <Lock size={18} color="var(--muted)" />}
                  </div>
                  <div className="certificate-name">{c.name}</div>
                  <div className="certificate-progress">{c.completed}/{c.total} selesai</div>
                  {c.eligible ? (
                    <button className="btn-primary" onClick={() => downloadCertificate(c.slug)} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}>
                      <Download size={12} /> Unduh
                    </button>
                  ) : (
                    <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{c.total - c.completed} lagi</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="profile-section">
          <h3><Award size={16} /> Pencapaian</h3>
          {(!stats.achievements || stats.achievements.length === 0) ? (
            <div className="empty-state small">
              <div className="empty-icon"><Award size={24} /></div>
              <h3>Belum ada pencapaian</h3>
              <p>Selesaikan skenario untuk membuka berbagai pencapaian.</p>
            </div>
          ) : (
            <div className="badges-row">
              {stats.achievements.map((a: any, i: number) => (
                <div key={i} className={`badge-item ${a.unlocked ? '' : 'locked'}`} title={a.desc || a.label}>
                  {renderBadgeIcon(a.icon, a.unlocked)}
                </div>
              ))}
            </div>
          )}
        </div>

          {/* Konten Buatan Sendiri */}
        <div className="profile-section" style={{ marginTop: '2rem' }}>
          <h3><BookOpen size={16} /> Konten Buatan Anda</h3>
          {myScenarios.length === 0 ? (
            <div className="empty-state small">
              <div className="empty-icon"><BookOpen size={24} /></div>
              <h3>Belum ada konten</h3>
              <p>Anda belum membuat konten atau skenario kustom di komunitas.</p>
            </div>
          ) : (
            <div className="community-grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '0.75rem', marginTop: '0.75rem' }}>
              {myScenarios.map(s => (
                <div key={s.id} className="community-card" onClick={() => navigate(`/community/${s.id}`)}>
                  <div className="community-card-top">
                    <span className="community-card-lang">{s.language.toUpperCase()}</span>
                    <span className="difficulty-badge beginner" style={{ fontSize: '0.6rem' }}>
                      {s.type === 'multiple-choice' ? 'Kuis' : s.type === 'terminal-lab' ? 'Lab' : 'Materi'}
                    </span>
                  </div>
                  <div className="community-card-title" style={{ fontSize: '0.85rem' }}>{s.title}</div>
                  <div className="community-card-desc" style={{ fontSize: '0.75rem' }}>{s.desc}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Crop Modal */}
      {showCropModal && (
        <div className="onboarding-overlay" style={{ zIndex: 300 }}>
          <div className="onboarding-card" style={{ maxWidth: '420px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Sesuaikan Foto Profil</h3>
              <button className="btn-text" onClick={() => setShowCropModal(false)}><X size={16} /></button>
            </div>
            
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem', background: '#0a0a0f', padding: '1rem', borderRadius: '8px' }}>
              <canvas
                ref={canvasRef}
                width={250}
                height={250}
                style={{
                  cursor: isDragging ? 'grabbing' : 'grab',
                  background: '#13131a',
                  borderRadius: '4px',
                  boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)'
                }}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--muted)' }}>
                <span>Zoom: {Math.round(zoom * 100)}%</span>
              </div>
              <input
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                onChange={e => setZoom(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--blue)', cursor: 'pointer' }}
              />
              <span style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.25rem', marginTop: '0.25rem' }}>
                <Info size={12} color="var(--muted)" style={{ flexShrink: 0 }} /> Klik dan seret gambar di atas untuk menggeser posisi crop.
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn-primary" onClick={() => setShowCropModal(false)} style={{ background: 'var(--border)', color: 'var(--fg)', width: 'auto', padding: '0.5rem 1.25rem' }}>Batal</button>
              <button className="btn-primary" onClick={saveCrop} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>Simpan</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
