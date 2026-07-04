import { useEffect, useState, useRef, useCallback } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ArrowLeft, Users, Plus, X, Shield, Crown, Star, Settings, Trash2, UserPlus, Briefcase, Building2, LogIn, UserRoundPlus, BarChart3, Target, ExternalLink, Camera, CheckCircle, Globe, Phone, Hash, FileText, Mail, ChevronDown, ChevronRight, Monitor, Wallet, Heart, BookOpen, ShoppingCart, TrendingUp, Factory, Radio, Building, Search, Clock, Play } from 'lucide-react'
import { showToast } from '../components/Toast'
import { NotificationBell } from '../components/NotificationBell'
import {
  getCompanyProfile, getCompanyMembers, inviteCompanyMember, updateCompanyMember, removeCompanyMember,
  companyLogin, companyRegister, getCampaigns, getCampaign, updateCampaign, deleteCampaign, updateCompanyProfile, updateCompanyLogo,
  type Company, type CompanyMember, type CompanyCampaign, type CompanyCandidate, POSITION_TEMPLATES,
} from '../api/company'
import { useSocketCampaign } from '../hooks/useSocket'
import {
  getCompanyJobs, createJob, updateJob, closeJob, getJobApplications, updateApplicationStatus,
  type JobPosting, type JobApplication,
} from '../api/jobs'

type Tab = 'tim' | 'profil' | 'campaign' | 'kandidat' | 'lowongan'

export default function CompanyDashboard() {
  const navigate = useNavigate()

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.625rem 0.875rem', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)',
    color: 'var(--fg)', fontSize: '0.8125rem', outline: 'none',
    transition: 'all 0.2s',
  }

  const [company, setCompany] = useState<Company | null>(null)
  const [members, setMembers] = useState<CompanyMember[]>([])
  const [campaigns, setCampaigns] = useState<CompanyCampaign[]>([])
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState<'idle' | 'login' | 'register'>('idle')
  const [tab, setTab] = useState<Tab>('tim')

  // Invite modal
  const [showInvite, setShowInvite] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [invitePosition, setInvitePosition] = useState('Staff')
  const [invitePower, setInvitePower] = useState(1)
  const [saving, setSaving] = useState(false)

  // Search & filter
  const [memberSearch, setMemberSearch] = useState('')
  const [memberFilter, setMemberFilter] = useState<string>('all')
  const [campaignSearch, setCampaignSearch] = useState('')
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({})

  // Campaign detail modal
  const [campaignDetail, setCampaignDetail] = useState<CompanyCampaign | null>(null)
  const [candidates, setCandidates] = useState<CompanyCandidate[]>([])
  const [deletingCampaign, setDeletingCampaign] = useState<string | null>(null)

  // Edit modal
  const [editMember, setEditMember] = useState<CompanyMember | null>(null)
  const [editPosition, setEditPosition] = useState('')
  const [editPower, setEditPower] = useState(0)

  // Auth form
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authName, setAuthName] = useState('')
  const [authIndustry, setAuthIndustry] = useState('')
  const [authSize, setAuthSize] = useState('')
  const [authPhone, setAuthPhone] = useState('')
  const [authTerms, setAuthTerms] = useState(false)
  const [authError, setAuthError] = useState('')

  // Profile form
  const [editDesc, setEditDesc] = useState('')
  const [editWebsite, setEditWebsite] = useState('')
  const [editPhone, setEditPhone] = useState('')
  const [editIndustry, setEditIndustry] = useState('')
  const [editSize, setEditSize] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)

  // Logo crop modal
  const [showLogoModal, setShowLogoModal] = useState(false)
  const [logoImage, setLogoImage] = useState<HTMLImageElement | null>(null)
  const [logoZoom, setLogoZoom] = useState(1.0)
  const [logoOffsetX, setLogoOffsetX] = useState(0)
  const [logoOffsetY, setLogoOffsetY] = useState(0)
  const [logoDragging, setLogoDragging] = useState(false)
  const [logoStartX, setLogoStartX] = useState(0)
  const [logoStartY, setLogoStartY] = useState(0)
  const logoCanvasRef = useRef<HTMLCanvasElement>(null)
  const logoFileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    checkCompanyAuth()
  }, [])

  useEffect(() => {
    if (company) {
      setEditDesc(company.description || '')
      setEditWebsite(company.website || '')
      setEditPhone(company.phone || '')
      setEditIndustry(company.industry || '')
      setEditSize(company.companySize || '')
    }
  }, [company])

  async function checkCompanyAuth() {
    setLoading(true)
    try {
      const profile = await getCompanyProfile()
      setCompany(profile)
      const [memb, camps] = await Promise.all([getCompanyMembers(), getCampaigns()])
      setMembers(memb.results)
      setCampaigns(camps.results)
      setAuthMode('idle')
    } catch {
      setAuthMode('login')
    } finally {
      setLoading(false)
    }
  }

  async function handleCompanyLogin() {
    if (!authEmail.trim() || !authPassword.trim()) { showToast('Email dan password wajib diisi', 'error'); return }
    setSaving(true)
    setAuthError('')
    try {
      const res = await companyLogin(authEmail.trim(), authPassword.trim())
      showToast(`Selamat datang, ${res.company.name}!`, 'success')
      await checkCompanyAuth()
    } catch (e: any) {
      setAuthError(e.message || 'Login gagal')
    } finally {
      setSaving(false)
    }
  }

  async function handleCompanyRegister() {
    if (!authName.trim() || !authEmail.trim() || !authPassword.trim()) { showToast('Lengkapi data perusahaan', 'error'); return }
    if (!authIndustry) { showToast('Pilih bidang industri perusahaan', 'error'); return }
    if (!authPhone.trim()) { showToast('Masukkan nomor telepon perusahaan', 'error'); return }
    setSaving(true); setAuthError('')
    try {
      await companyRegister({
        name: authName.trim(), email: authEmail.trim(), password: authPassword.trim(),
        industry: authIndustry, companySize: authSize, phone: authPhone.trim(), terms: true,
      })
      await handleCompanyLogin()
    } catch (e: any) {
      setAuthError(e.message || 'Registrasi gagal')
    } finally { setSaving(false) }
  }

  // ── Member actions ──

  async function handleInvite() {
    if (!inviteEmail.trim()) { showToast('Email wajib diisi', 'error'); return }
    setSaving(true)
    try {
      const member = await inviteCompanyMember(inviteEmail.trim(), invitePosition, invitePower)
      setMembers(prev => [member, ...prev])
      showToast(`Berhasil mengundang ${member.user.name}`, 'success')
      setShowInvite(false)
      setInviteEmail('')
    } catch (e: any) {
      showToast(e.message || 'Gagal mengundang', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleUpdateMember() {
    if (!editMember) return
    try {
      const updated = await updateCompanyMember(editMember.id, { position: editPosition, powerLevel: editPower })
      setMembers(prev => prev.map(m => m.id === updated.id ? updated : m))
      showToast('Jabatan diperbarui', 'success')
      setEditMember(null)
    } catch (e: any) {
      showToast(e.message || 'Gagal memperbarui', 'error')
    }
  }

  async function handleRemoveMember(member: CompanyMember) {
    if (!confirm(`Hapus ${member.user.name} dari perusahaan?`)) return
    try {
      await removeCompanyMember(member.id)
      setMembers(prev => prev.filter(m => m.id !== member.id))
      showToast(`${member.user.name} dihapus dari perusahaan`, 'success')
    } catch (e: any) {
      showToast(e.message || 'Gagal menghapus', 'error')
    }
  }

  // ── Profile actions ──

  async function handleSaveProfile() {
    setSavingProfile(true)
    try {
      await updateCompanyProfile({
        description: editDesc, website: editWebsite, phone: editPhone,
        industry: editIndustry, companySize: editSize,
      })
      setCompany(prev => prev ? {
        ...prev, description: editDesc, website: editWebsite, phone: editPhone,
        industry: editIndustry, companySize: editSize,
      } : prev)
      showToast('Profil perusahaan diperbarui', 'success')
    } catch (e: any) {
      showToast(e.message || 'Gagal menyimpan', 'error')
    } finally {
      setSavingProfile(false)
    }
  }

  // ── Logo crop ──

  function handleLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        setLogoImage(img)
        setLogoZoom(1.0)
        setLogoOffsetX(0)
        setLogoOffsetY(0)
        setShowLogoModal(true)
      }
      img.src = ev.target?.result as string
    }
    reader.readAsDataURL(file)
    e.target.value = ''
  }

  useEffect(() => {
    if (!logoCanvasRef.current || !logoImage) return
    const canvas = logoCanvasRef.current
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    ctx.save()
    ctx.translate(canvas.width / 2 + logoOffsetX, canvas.height / 2 + logoOffsetY)
    ctx.scale(logoZoom, logoZoom)
    const ratio = Math.min(canvas.width / logoImage.width, canvas.height / logoImage.height)
    ctx.drawImage(logoImage, -logoImage.width * ratio / 2, -logoImage.height * ratio / 2, logoImage.width * ratio, logoImage.height * ratio)
    ctx.restore()
    ctx.save()
    ctx.fillStyle = 'rgba(0,0,0,0.6)'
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
  }, [logoImage, logoZoom, logoOffsetX, logoOffsetY])

  function saveLogo() {
    if (!logoCanvasRef.current || !logoImage || !company) return
    const src = logoCanvasRef.current
    const crop = document.createElement('canvas')
    crop.width = 180; crop.height = 180
    const c = crop.getContext('2d')
    if (!c) return
    c.beginPath()
    c.arc(90, 90, 90, 0, Math.PI * 2)
    c.clip()
    c.drawImage(src, 15, 15, src.width - 30, src.height - 30, 0, 0, 180, 180)
    const base64 = crop.toDataURL('image/png', 0.85)
    updateCompanyLogo(base64)
      .then(() => {
        setCompany(prev => prev ? { ...prev, logo: base64 } : prev)
        setShowLogoModal(false)
        showToast('Logo perusahaan diperbarui!', 'success')
      })
      .catch(e => showToast(e.message || 'Gagal upload logo', 'error'))
  }

  function getPowerIcon(powerLevel: number) {
    if (powerLevel >= 15) return <Crown size={14} color="#f59e0b" />
    if (powerLevel >= 10) return <Star size={14} color="#8b5cf6" />
    if (powerLevel >= 5) return <Shield size={14} color="#3b82f6" />
    return <Users size={14} color="var(--muted)" />
  }

  function getIndustryIcon(ind: string) {
    const props = { size: 14, style: { flexShrink: 0 } }
    switch (ind) {
      case 'Teknologi': return <Monitor {...props} />
      case 'Keuangan': return <Wallet {...props} />
      case 'Kesehatan': return <Heart {...props} />
      case 'Pendidikan': return <BookOpen {...props} />
      case 'E-commerce': return <ShoppingCart {...props} />
      case 'Konsultan': return <TrendingUp {...props} />
      case 'Manufaktur': return <Factory {...props} />
      case 'Media': return <Radio {...props} />
      default: return <Building {...props} />
    }
  }

  // ── Campaign detail & socket real-time ──
  async function openCampaignDetail(campaignId: string) {
    try {
      const c = await getCampaign(campaignId)
      setCampaignDetail(c)
      setCandidates(c.candidates || [])
    } catch { /* ignore */ }
  }

  const handleCandidateEvent = useCallback((ev: { event: string; data: any }) => {
    setCandidates(prev => {
      const { event, data } = ev
      if (event === 'candidate:new') {
        return [{ ...data, completedAt: null, answers: null }, ...prev]
      }
      if (event === 'candidate:tab-lost') {
        return prev.map(c => c.id === data.id ? { ...c, focusLossCount: data.focusLossCount } : c)
      }
      if (event === 'candidate:status') {
        return prev.map(c => c.id === data.id ? { ...c, status: data.status } : c)
      }
      if (event === 'candidate:completed') {
        return prev.map(c => c.id === data.id ? { ...c, status: data.status, score: data.score, maxScore: data.maxScore, focusLossCount: data.focusLossCount } : c)
      }
      return prev
    })
  }, [])

  useSocketCampaign(campaignDetail?.id ?? null, handleCandidateEvent)

  async function handleDeleteCampaign(id: string) {
    if (!confirm('Hapus campaign ini? Semua data kandidat akan ikut terhapus.')) return
    try {
      await deleteCampaign(id)
      setCampaigns(prev => prev.filter(c => c.id !== id))
      setCampaignDetail(null)
      showToast('Campaign dihapus', 'success')
    } catch (e: any) {
      showToast(e.message || 'Gagal menghapus', 'error')
    }
  }

  function statusIcon(status: string) {
    switch (status) {
      case 'completed': return <CheckCircle size={12} color="var(--green)" />
      case 'in_progress': return <Play size={12} color="var(--yellow)" />
      default: return <Clock size={12} color="var(--muted)" />
    }
  }

  if (loading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  // ── Auth Gate ──
  if (!company) {
    return (
      <div className="page-content">
        <header className="app-header">
          <div className="app-header-left">
            <button className="btn-text" onClick={() => navigate('/recruiter')}>
              <ArrowLeft size={14} /> Rekrutmen
            </button>
          </div>
          <div className="app-header-right">
            <span className="header-xp"><Building2 size={14} /> Setup Perusahaan</span>
          </div>
        </header>
        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem 1rem 4rem' }}>
          <div style={{ maxWidth: '460px', width: '100%' }}>
            <div className="onboarding-card" style={{ padding: '2.5rem', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg, 12px)' }}>
              <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                <div style={{
                  width: '64px', height: '64px', borderRadius: '50%',
                  background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))',
                  border: '1px solid rgba(139,92,246,0.3)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  margin: '0 auto 1rem',
                }}>
                  <Building2 size={28} color="var(--purple)" />
                </div>
                <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.25rem' }}>Portal Perusahaan</h1>
                <p className="subtitle" style={{ fontSize: '0.8125rem', margin: 0 }}>
                  {authMode === 'register' ? 'Daftarkan perusahaan Anda' : 'Masuk ke portal perusahaan'}
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                <button onClick={() => setAuthMode('login')}
                  style={{ flex: 1, justifyContent: 'center', padding: '0.625rem', borderRadius: '6px', cursor: 'pointer', background: authMode === 'login' ? 'rgba(108,99,255,0.1)' : 'transparent', border: authMode === 'login' ? '1px solid rgba(108,99,255,0.3)' : '1px solid var(--border)', color: 'var(--fg)', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <LogIn size={14} /> Login
                </button>
                <button onClick={() => setAuthMode('register')}
                  style={{ flex: 1, justifyContent: 'center', padding: '0.625rem', borderRadius: '6px', cursor: 'pointer', background: authMode === 'register' ? 'rgba(108,99,255,0.1)' : 'transparent', border: authMode === 'register' ? '1px solid rgba(108,99,255,0.3)' : '1px solid var(--border)', color: 'var(--fg)', fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <UserRoundPlus size={14} /> Daftar Baru
                </button>
              </div>

              {authError && (
                <div style={{ color: 'var(--red)', fontSize: '0.8125rem', marginBottom: '1rem', padding: '0.5rem', background: 'rgba(239,68,68,0.06)', borderRadius: '4px' }}>
                  {authError}
                </div>
              )}

              {authMode === 'register' ? (
                <>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Nama Perusahaan</label>
                    <input style={inputStyle} type="text" placeholder="contoh: PT. Teknologi Maju" value={authName} onChange={e => setAuthName(e.target.value)} />
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Bidang / Industri</label>
                    <select style={inputStyle} value={authIndustry} onChange={e => setAuthIndustry(e.target.value)}>
                      <option value="">Pilih bidang industri...</option>
                      <option value="Teknologi">Teknologi / IT</option>
                      <option value="Keuangan">Keuangan / Perbankan</option>
                      <option value="Kesehatan">Kesehatan</option>
                      <option value="Pendidikan">Pendidikan</option>
                      <option value="E-commerce">E-commerce / Retail</option>
                      <option value="Konsultan">Konsultan / Service</option>
                      <option value="Manufaktur">Manufaktur</option>
                      <option value="Media">Media / Entertainment</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Skala Perusahaan</label>
                    <select style={inputStyle} value={authSize} onChange={e => setAuthSize(e.target.value)}>
                      <option value="">Pilih skala perusahaan...</option>
                      <option value="Startup">Startup (1-10 karyawan)</option>
                      <option value="Kecil">Kecil (11-50 karyawan)</option>
                      <option value="Menengah">Menengah (51-200 karyawan)</option>
                      <option value="Besar">Besar (200+ karyawan)</option>
                    </select>
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>No. Telepon / WhatsApp</label>
                    <input style={inputStyle} type="tel" placeholder="contoh: +6281234567890" value={authPhone} onChange={e => setAuthPhone(e.target.value)} />
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Email Perusahaan</label>
                    <input style={inputStyle} type="email" placeholder="contoh: hr@perusahaan.com" value={authEmail} onChange={e => setAuthEmail(e.target.value)} />
                  </div>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Password</label>
                    <input style={inputStyle} type="password" placeholder="buat password yang aman (min. 6 karakter)" value={authPassword} onChange={e => setAuthPassword(e.target.value)} />
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '0.5rem', cursor: 'pointer', fontSize: '0.75rem', color: 'var(--muted)' }}>
                      <input type="checkbox" checked={authTerms} onChange={e => setAuthTerms(e.target.checked)} style={{ marginTop: '2px' }} />
                      <span>Saya menyetujui <span style={{ color: 'var(--purple)' }}>Syarat &amp; Ketentuan</span> dan <span style={{ color: 'var(--purple)' }}>Kebijakan Privasi</span> platform ini, serta menyatakan bahwa data perusahaan yang saya isi adalah benar.</span>
                    </label>
                  </div>
                  <button className="btn-primary" onClick={handleCompanyRegister} disabled={saving || !authTerms} style={{ width: '100%', padding: '0.875rem' }}>
                    {saving ? 'Mendaftarkan...' : 'Daftarkan Perusahaan'}
                  </button>
                </>
              ) : (
                <>
                  <div style={{ marginBottom: '1rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Email Perusahaan</label>
                    <input style={inputStyle} type="email" placeholder="contoh: admin@perusahaan.com" value={authEmail} onChange={e => setAuthEmail(e.target.value)} />
                  </div>
                  <div style={{ marginBottom: '1.5rem' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Password</label>
                    <input style={inputStyle} type="password" placeholder="masukkan password anda" value={authPassword} onChange={e => setAuthPassword(e.target.value)} />
                  </div>
                  <button className="btn-primary" onClick={handleCompanyLogin} disabled={saving} style={{ width: '100%', padding: '0.875rem' }}>
                    {saving ? 'Memproses...' : 'Masuk ke Portal Perusahaan'}
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  // ── Main Dashboard ──

  const totalCandidates = campaigns.reduce((s, c) => s + (c.candidateCount || 0), 0)
  const activeCampaigns = campaigns.filter(c => c.active).length

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={14} /> Dashboard
          </button>
        </div>
        <div className="app-header-right">
          <NotificationBell />
          <button className="btn-text" onClick={() => navigate('/recruiter')} style={{ fontSize: '0.75rem' }}>
            <Target size={14} /> Rekrutmen
          </button>
          <span className="header-xp"><Briefcase size={14} /> {company.name}</span>
        </div>
      </header>

      <div className="container" style={{ paddingBottom: '3rem' }}>

        {/* ── Company Header ── */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: '1.25rem',
          padding: '1.5rem', marginBottom: '1.5rem',
          borderRadius: 'var(--radius-lg, 12px)',
          border: '1px solid var(--border)',
          background: 'linear-gradient(135deg, rgba(59,130,246,0.04), rgba(139,92,246,0.04))',
        }}>
          <div
            style={{
              width: '56px', height: '56px', borderRadius: '14px',
              background: company.logo ? `url(${company.logo}) center/cover` : 'linear-gradient(135deg, #3b82f6, #8b5cf6)',
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
              fontSize: '1.375rem', fontWeight: 700, color: '#fff', cursor: 'pointer',
              position: 'relative', overflow: 'hidden',
            }}
            onClick={() => logoFileRef.current?.click()}
          >
            {!company.logo && company.name[0]}
            <div style={{
              position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.5)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              opacity: 0, transition: 'opacity 0.2s', fontSize: '0.75rem', color: '#fff',
            }}
              className="hover-show"
              onMouseEnter={e => e.currentTarget.style.opacity = '1'}
              onMouseLeave={e => e.currentTarget.style.opacity = '0'}
            >
              <Camera size={16} />
            </div>
          </div>
          <input type="file" ref={logoFileRef} style={{ display: 'none' }} accept="image/*" onChange={handleLogoFile} />
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <h1 style={{ margin: 0, fontSize: '1.375rem', fontWeight: 800 }}>{company.name}</h1>
              {company.verified && <CheckCircle size={16} color="var(--green)" />}
            </div>
            <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--muted)' }}>
              {company.industry ? <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', verticalAlign: 'middle' }}>{getIndustryIcon(company.industry)} {company.industry}</span> : ''}
              {company.companySize ? ` · ${company.companySize}` : ''}
            </p>
          </div>
        </div>

        {/* ── Stats Row ── */}
        <div className="stats-row" style={{ marginBottom: '1.5rem' }}>
          <div className="stat-card">
            <Users size={20} color="var(--blue-bright)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{members.length}</div>
            <div className="stat-label">Anggota Tim</div>
          </div>
          <div className="stat-card">
            <Target size={20} color="var(--purple)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{campaigns.length}</div>
            <div className="stat-label">Campaign</div>
          </div>
          <div className="stat-card">
            <Briefcase size={20} color="var(--orange)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{activeCampaigns}</div>
            <div className="stat-label">Aktif</div>
          </div>
          <div className="stat-card">
            <Users size={20} color="var(--green)" style={{ margin: '0 auto 0.375rem' }} />
            <div className="stat-value">{totalCandidates}</div>
            <div className="stat-label">Kandidat</div>
          </div>
        </div>

        {/* ── Tab Navigation ── */}
        <div style={{ display: 'flex', gap: '0.25rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '0' }}>
          {(['tim', 'profil', 'kandidat', 'lowongan', 'campaign'] as Tab[]).map(t => (
            <button key={t} onClick={() => setTab(t)}
              style={{
                padding: '0.625rem 1.25rem', background: 'transparent', border: 'none',
                borderBottom: tab === t ? '2px solid var(--blue-bright, #3b82f6)' : '2px solid transparent',
                color: tab === t ? 'var(--fg)' : 'var(--muted)',
                fontWeight: tab === t ? 700 : 500, fontSize: '0.875rem', cursor: 'pointer',
                display: 'flex', alignItems: 'center', gap: '0.375rem',
              }}>
              {t === 'tim' ? <Users size={14} /> : t === 'profil' ? <Building2 size={14} /> : t === 'kandidat' ? <Search size={14} /> : t === 'lowongan' ? <Briefcase size={14} /> : <Target size={14} />}
              {t === 'tim' ? 'Tim' : t === 'profil' ? 'Profil Perusahaan' : t === 'kandidat' ? 'Cari Kandidat' : t === 'lowongan' ? 'Lowongan' : 'Campaign Rekrutmen'}
            </button>
          ))}
        </div>

        {/* ═══════════════════ TAB: TIM ═══════════════════ */}
        {tab === 'tim' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Anggota Tim ({members.length})</h2>
              <button className="btn-primary" onClick={() => setShowInvite(true)} style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8125rem' }}>
                <UserPlus size={14} /> Undang Anggota
              </button>
            </div>

            {/* Search */}
            <div style={{ position: 'relative', marginBottom: '1rem' }}>
              <input
                placeholder="Cari anggota berdasarkan nama atau email..."
                value={memberSearch}
                onChange={e => setMemberSearch(e.target.value)}
                style={{
                  width: '100%', padding: '0.625rem 0.875rem 0.625rem 2.25rem',
                  background: 'var(--bg)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm, 8px)', color: 'var(--fg)',
                  fontSize: '0.8125rem', outline: 'none',
                }}
              />
              <Search size={14} color="var(--muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              {memberSearch && (
                <button onClick={() => setMemberSearch('')} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 0 }}>
                  <X size={14} />
                </button>
              )}
            </div>

            {/* Filter chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.375rem', marginBottom: '1rem' }}>
              {[{ key: 'all', label: 'Semua', icon: <Users size={12} /> },
                { key: 'CEO', label: 'CEO', icon: <Crown size={12} /> },
                { key: 'VP / Direktur', label: 'VP / Direktur', icon: <Star size={12} /> },
                { key: 'Manager', label: 'Manager', icon: <Shield size={12} /> },
                { key: 'Supervisor', label: 'Supervisor', icon: <Users size={12} /> },
                { key: 'Staff', label: 'Staff', icon: <Users size={12} /> },
                { key: 'Intern', label: 'Intern', icon: <Users size={12} /> },
              ].map(f => {
                const count = f.key === 'all' ? members.length : members.filter(m => m.position === f.key).length
                return (
                  <button key={f.key} onClick={() => setMemberFilter(f.key)}
                    style={{
                      padding: '0.375rem 0.75rem', borderRadius: '999px', cursor: 'pointer',
                      background: memberFilter === f.key ? 'rgba(108,99,255,0.15)' : 'transparent',
                      border: memberFilter === f.key ? '1px solid rgba(108,99,255,0.3)' : '1px solid var(--border)',
                      color: memberFilter === f.key ? 'var(--fg)' : 'var(--muted)',
                      fontWeight: memberFilter === f.key ? 700 : 500,
                      fontSize: '0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.25rem',
                    }}>
                    {f.icon} {f.label}
                    <span style={{ color: 'var(--muted)', fontWeight: 400 }}>({count})</span>
                  </button>
                )
              })}
            </div>

            {members.length === 0 ? (
              <div className="empty-card" style={{ padding: '3rem', textAlign: 'center' }}>
                <Users size={48} color="var(--muted)" style={{ marginBottom: '1rem' }} />
                <h3>Belum ada anggota</h3>
                <p style={{ color: 'var(--muted)' }}>Undang anggota tim untuk bergabung mengelola perusahaan.</p>
              </div>
            ) : (
              <>
                {/* Grouped by position */}
                {(['CEO', 'VP / Direktur', 'Manager', 'Supervisor', 'Staff', 'Intern'] as const).map(pos => {
                  const filtered = members
                    .filter(m => m.position === pos)
                    .filter(m => {
                      if (memberFilter !== 'all' && m.position !== memberFilter) return false
                      if (!memberSearch) return true
                      const q = memberSearch.toLowerCase()
                      return m.user.name.toLowerCase().includes(q) || m.user.email.toLowerCase().includes(q)
                    })
                  if (filtered.length === 0) return null

                  const isOpen = expandedGroups[pos] ?? false

                  return (
                    <div key={pos} style={{ marginBottom: '0.75rem' }}>
                      <div
                        onClick={() => setExpandedGroups(prev => ({ ...prev, [pos]: !(prev[pos] ?? true) }))}
                        style={{
                          display: 'flex', alignItems: 'center', gap: '0.5rem',
                          padding: '0.5rem 0.75rem', cursor: 'pointer',
                          borderRadius: 'var(--radius-sm, 8px)',
                          background: 'var(--surface-dark, #13131e)',
                          border: '1px solid var(--border)',
                          marginBottom: isOpen ? '0.5rem' : 0,
                        }}
                      >
                        {getPowerIcon(
                          pos === 'CEO' ? 15 : pos === 'VP / Direktur' ? 10 : pos === 'Manager' ? 5 : pos === 'Supervisor' ? 3 : pos === 'Staff' ? 1 : 0
                        )}
                        <span style={{ fontWeight: 600, fontSize: '0.875rem', flex: 1 }}>{pos}</span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--muted)', fontWeight: 500 }}>{filtered.length} orang</span>
                        {isOpen ? <ChevronDown size={14} color="var(--muted)" /> : <ChevronRight size={14} color="var(--muted)" />}
                      </div>

                      {isOpen && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                          {filtered.map(member => (
                            <div key={member.id} style={{
                              padding: '0.625rem 0.875rem',
                              borderRadius: 'var(--radius-sm, 8px)',
                              border: '1px solid var(--border)',
                              background: 'var(--card-bg, var(--bg))',
                              display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                              flexWrap: 'wrap', gap: '0.5rem',
                            }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem', minWidth: 0, flex: 1 }}>
                                <div style={{
                                  width: '32px', height: '32px', borderRadius: '50%',
                                  overflow: 'hidden', background: '#222', border: '1px solid var(--border)',
                                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                                  fontSize: '0.75rem', fontWeight: 700, flexShrink: 0,
                                }}>
                                  {member.user.avatar ? (
                                    <img src={member.user.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                                  ) : member.user.name?.[0] || 'U'}
                                </div>
                                <div style={{ minWidth: 0 }}>
                                  <div style={{ fontWeight: 600, fontSize: '0.8125rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                    {member.user.name}
                                    {member.position === 'CEO' && <span style={{ fontSize: '0.55rem', fontWeight: 600, color: '#f59e0b', background: 'rgba(245,158,11,0.12)', padding: '0.0625rem 0.25rem', borderRadius: '3px' }}>OWNER</span>}
                                  </div>
                                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{member.user.email}</div>
                                </div>
                              </div>

                              {member.position !== 'CEO' && (
                                <div style={{ display: 'flex', gap: '0.25rem', flexShrink: 0 }}>
                                  <button className="btn-text" onClick={() => { setEditMember(member); setEditPosition(member.position); setEditPower(member.powerLevel) }}
                                    style={{ padding: '0.25rem', minWidth: 'auto' }}><Settings size={12} /></button>
                                  <button className="btn-text" onClick={() => handleRemoveMember(member)}
                                    style={{ padding: '0.25rem', minWidth: 'auto', color: 'var(--red)' }}><Trash2 size={12} /></button>
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </>
            )}
          </div>
        )}

        {/* ═══════════════════ TAB: PROFIL ═══════════════════ */}
        {tab === 'profil' && (
          <div>
            {/* Company Info Card */}
            <div style={{
              padding: '1.5rem', borderRadius: 'var(--radius-lg, 12px)',
              border: '1px solid var(--border)', marginBottom: '1.25rem',
            }}>
              <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Building2 size={16} /> Informasi Perusahaan
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Nama</div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{company.name}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Email</div>
                  <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}><Mail size={12} color="var(--muted)" /> {company.email}</div>
                </div>
                {company.phone && (
                  <div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Telepon</div>
                    <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}><Phone size={12} color="var(--muted)" /> {company.phone}</div>
                  </div>
                )}
                {company.website && (
                  <div>
                    <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Website</div>
                    <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                      <Globe size={12} color="var(--muted)" />
                      <a href={company.website.startsWith('http') ? company.website : `https://${company.website}`} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--blue-bright)' }}>
                        {company.website.replace(/^https?:\/\//, '')}
                      </a>
                    </div>
                  </div>
                )}
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Industri</div>
                  <div style={{ fontSize: '0.875rem' }}>{company.industry || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Skala</div>
                  <div style={{ fontSize: '0.875rem' }}>{company.companySize || '-'}</div>
                </div>
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Verifikasi</div>
                  <div style={{ fontSize: '0.875rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    {company.verified ? <><CheckCircle size={12} color="var(--green)" /> Terverifikasi</> : <span style={{ color: 'var(--muted)' }}>Belum diverifikasi</span>}
                  </div>
                </div>
              </div>
              {company.description && (
                <div>
                  <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.25rem' }}>Deskripsi</div>
                  <div style={{ fontSize: '0.8125rem', color: 'var(--muted)', lineHeight: 1.6 }}>{company.description}</div>
                </div>
              )}
            </div>

            {/* Edit Profile Form */}
            <div style={{
              padding: '1.5rem', borderRadius: 'var(--radius-lg, 12px)',
              border: '1px solid var(--border)',
            }}>
              <h3 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Settings size={16} /> Edit Profil
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600 }}>Deskripsi Perusahaan</label>
                  <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: '80px' }} placeholder="Ceritakan tentang perusahaan Anda..." value={editDesc} onChange={e => setEditDesc(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600 }}>Website</label>
                  <input style={inputStyle} type="text" placeholder="contoh: perusahaan.com" value={editWebsite} onChange={e => setEditWebsite(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600 }}>No. Telepon</label>
                  <input style={inputStyle} type="tel" placeholder="contoh: +6281234567890" value={editPhone} onChange={e => setEditPhone(e.target.value)} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600 }}>Bidang / Industri</label>
                  <select style={inputStyle} value={editIndustry} onChange={e => setEditIndustry(e.target.value)}>
                    <option value="">Pilih industri...</option>
                    <option value="Teknologi">Teknologi / IT</option>
                    <option value="Keuangan">Keuangan / Perbankan</option>
                    <option value="Kesehatan">Kesehatan</option>
                    <option value="Pendidikan">Pendidikan</option>
                    <option value="E-commerce">E-commerce / Retail</option>
                    <option value="Konsultan">Konsultan / Service</option>
                    <option value="Manufaktur">Manufaktur</option>
                    <option value="Media">Media / Entertainment</option>
                    <option value="Lainnya">Lainnya</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600 }}>Skala Perusahaan</label>
                  <select style={inputStyle} value={editSize} onChange={e => setEditSize(e.target.value)}>
                    <option value="">Pilih skala...</option>
                    <option value="Startup">Startup (1-10)</option>
                    <option value="Kecil">Kecil (11-50)</option>
                    <option value="Menengah">Menengah (51-200)</option>
                    <option value="Besar">Besar (200+)</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.25rem' }}>
                <button className="btn-primary" onClick={handleSaveProfile} disabled={savingProfile} style={{ width: 'auto', padding: '0.625rem 1.5rem' }}>
                  {savingProfile ? 'Menyimpan...' : 'Simpan Profil'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════ TAB: KANDIDAT ═══════════════════ */}
        {tab === 'kandidat' && <CandidateSearchTab />}

        {/* ═══════════════════ TAB: LOWONGAN ═══════════════════ */}
        {tab === 'lowongan' && <JobsTab />}

        {/* ═══════════════════ TAB: CAMPAIGN ═══════════════════ */}
        {tab === 'campaign' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Campaign Rekrutmen ({campaigns.length})</h2>
              <button className="btn-primary" onClick={() => navigate('/recruiter')} style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8125rem' }}>
                <Plus size={14} /> Buat Campaign
              </button>
            </div>

            {/* Search campaign */}
            <div style={{ position: 'relative', marginBottom: '1rem' }}>
              <input
                placeholder="Cari campaign..."
                value={campaignSearch}
                onChange={e => setCampaignSearch(e.target.value)}
                style={{
                  width: '100%', padding: '0.625rem 0.875rem 0.625rem 2.25rem',
                  background: 'var(--bg)', border: '1px solid var(--border)',
                  borderRadius: 'var(--radius-sm, 8px)', color: 'var(--fg)',
                  fontSize: '0.8125rem', outline: 'none',
                }}
              />
              <Search size={14} color="var(--muted)" style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)' }} />
              {campaignSearch && (
                <button onClick={() => setCampaignSearch('')} style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: 0 }}>
                  <X size={14} />
                </button>
              )}
            </div>

            {campaigns.length === 0 ? (
              <div className="empty-card" style={{ padding: '3rem', textAlign: 'center' }}>
                <Target size={48} color="var(--muted)" style={{ marginBottom: '1rem' }} />
                <h3>Belum ada campaign</h3>
                <p style={{ color: 'var(--muted)' }}>Buat campaign rekrutmen untuk mulai menguji kandidat.</p>
                <button className="btn-primary" onClick={() => navigate('/recruiter')} style={{ width: 'auto', padding: '0.5rem 1rem', marginTop: '0.5rem', fontSize: '0.8125rem' }}>
                  <Target size={14} /> Buat Campaign
                </button>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {campaigns
                  .filter(c => !campaignSearch || c.title.toLowerCase().includes(campaignSearch.toLowerCase()))
                  .map(camp => (
                  <div key={camp.id} style={{
                    padding: '1rem 1.25rem',
                    borderRadius: 'var(--radius-sm, 8px)',
                    background: 'var(--surface-dark, #13131e)',
                    border: camp.active ? '1px solid rgba(16,185,129,0.25)' : '1px solid var(--border)',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    flexWrap: 'wrap', gap: '1rem',
                  }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9375rem' }}>{camp.title}</span>
                        {camp.active
                          ? <span style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--green)', background: 'rgba(16,185,129,0.1)', padding: '0.125rem 0.375rem', borderRadius: '3px' }}>AKTIF</span>
                          : <span style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--muted)', background: 'rgba(100,100,100,0.1)', padding: '0.125rem 0.375rem', borderRadius: '3px' }}>NONAKTIF</span>
                        }
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                        {camp.candidateCount || 0} kandidat · Dibuat {new Date(camp.createdAt).toLocaleDateString('id-ID')}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.375rem' }}>
                      <button className="btn-text" onClick={() => openCampaignDetail(camp.id)} style={{ fontSize: '0.75rem', padding: '0.375rem 0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: 'var(--blue-bright)' }}>
                        <Play size={12} /> Pantau
                      </button>
                      <button className="btn-text" onClick={() => handleDeleteCampaign(camp.id)}
                        style={{ padding: '0.375rem', minWidth: 'auto', color: 'var(--red)' }}>
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* ── Campaign Detail Modal ── */}
      {campaignDetail && (
        <div className="onboarding-overlay" style={{ zIndex: 100 }} onClick={() => setCampaignDetail(null)}>
          <div className="onboarding-card" style={{ maxWidth: '700px', width: '90%', maxHeight: '80vh', overflow: 'auto', padding: '1.5rem' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>{campaignDetail.title}</h2>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: 'var(--muted)' }}>
                  {campaignDetail.candidateCount || 0} kandidat · Dibuat {new Date(campaignDetail.createdAt).toLocaleDateString('id-ID')}
                </p>
              </div>
              <button className="btn-text" onClick={() => setCampaignDetail(null)} style={{ padding: 0, minWidth: 'auto' }}><X size={18} /></button>
            </div>

            {/* Candidate list with live tracking */}
            <div style={{ marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>Daftar Kandidat</span>
              <span style={{ fontSize: '0.625rem', color: 'var(--green)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--green)', animation: 'pulse 2s infinite' }} /> Real-time via WebSocket
              </span>
            </div>

            {candidates.length === 0 ? (
              <div className="empty-card" style={{ padding: '2rem', textAlign: 'center' }}>
                <Users size={32} color="var(--muted)" style={{ marginBottom: '0.75rem' }} />
                <h3 style={{ fontSize: '0.875rem', margin: '0 0 0.25rem' }}>Belum ada kandidat</h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: 0 }}>Bagikan link ujian ke kandidat untuk mulai.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                {candidates.map(cand => (
                  <div key={cand.id} style={{
                    padding: '0.625rem 0.875rem',
                    borderRadius: '6px',
                    border: '1px solid var(--border)',
                    background: 'var(--card-bg, var(--bg))',
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    flexWrap: 'wrap', gap: '0.5rem',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      {statusIcon(cand.status)}
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.8125rem' }}>{cand.name}</div>
                        <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>{cand.email}</div>
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.75rem' }}>
                      {cand.status === 'completed' && cand.maxScore > 0 && (
                        <span style={{ fontWeight: 600, color: 'var(--green)' }}>{cand.score}/{cand.maxScore} ({Math.round(cand.score / cand.maxScore * 100)}%)</span>
                      )}
                      {cand.status === 'in_progress' && <span style={{ color: 'var(--yellow)' }}>Sedang ujian</span>}
                      {cand.status === 'pending' && <span style={{ color: 'var(--muted)' }}>Menunggu</span>}
                      {cand.focusLossCount > 0 && <span style={{ fontSize: '0.625rem', color: 'var(--orange)' }}>⚠ {cand.focusLossCount}x</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Summary stats */}
            {candidates.length > 0 && (
              <div style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: '6px', border: '1px solid var(--border)', display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.75rem' }}>
                <span>Selesai: <strong style={{ color: 'var(--green)' }}>{candidates.filter(c => c.status === 'completed').length}</strong></span>
                <span>Sedang ujian: <strong style={{ color: 'var(--yellow)' }}>{candidates.filter(c => c.status === 'in_progress').length}</strong></span>
                <span>Menunggu: <strong style={{ color: 'var(--muted)' }}>{candidates.filter(c => c.status === 'pending').length}</strong></span>
              </div>
            )}

            {/* Campaign link */}
            <div style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: '6px', border: '1px solid rgba(108,99,255,0.15)', background: 'rgba(108,99,255,0.04)', fontSize: '0.75rem' }}>
              <div style={{ fontWeight: 600, marginBottom: '0.25rem' }}>Link Ujian</div>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <code style={{ flex: 1, padding: '0.375rem 0.5rem', background: 'var(--bg)', borderRadius: '4px', fontSize: '0.75rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {window.location.origin}/company/exam/{campaignDetail.token}
                </code>
                <button className="btn-text" onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/company/exam/${campaignDetail.token}`); showToast('Link disalin!', 'success') }}
                  style={{ padding: '0.375rem 0.75rem', fontSize: '0.6875rem', flexShrink: 0 }}>Salin</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Invite Modal ── */}
      {showInvite && (
        <div className="onboarding-overlay" style={{ zIndex: 100 }} onClick={() => setShowInvite(false)}>
          <div className="onboarding-card" style={{ maxWidth: '450px', width: '90%', padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Undang Anggota Baru</h2>
              <button className="btn-text" onClick={() => setShowInvite(false)} style={{ padding: 0, minWidth: 'auto' }}><X size={18} /></button>
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Email Anggota</label>
              <input style={inputStyle} type="email" placeholder="contoh: user@company.com" value={inviteEmail} onChange={e => setInviteEmail(e.target.value)} />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>Pilih Jabatan</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                {POSITION_TEMPLATES.map(tpl => (
                  <label key={tpl.position} style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.5rem', borderRadius: '6px',
                    background: invitePosition === tpl.position ? 'rgba(108,99,255,0.1)' : 'transparent',
                    border: `1px solid ${invitePosition === tpl.position ? 'rgba(108,99,255,0.3)' : 'var(--border)'}`,
                    cursor: 'pointer', fontSize: '0.8125rem',
                  }}
                    onClick={() => { setInvitePosition(tpl.position); setInvitePower(tpl.powerLevel) }}
                  >
                    <input type="radio" name="position" checked={invitePosition === tpl.position} onChange={() => {}} />
                    <div style={{ fontWeight: 600 }}>{tpl.position}</div>
                  </label>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn-text" onClick={() => setShowInvite(false)} disabled={saving}>Batal</button>
              <button className="btn-primary" onClick={handleInvite} disabled={saving} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>
                {saving ? 'Mengundang...' : 'Undang'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Edit Member Modal ── */}
      {editMember && (
        <div className="onboarding-overlay" style={{ zIndex: 100 }} onClick={() => setEditMember(null)}>
          <div className="onboarding-card" style={{ maxWidth: '400px', width: '90%', padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>Ubah Jabatan</h2>
              <button className="btn-text" onClick={() => setEditMember(null)} style={{ padding: 0, minWidth: 'auto' }}><X size={18} /></button>
            </div>
            <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '1rem' }}>
              Mengubah jabatan untuk <strong>{editMember.user.name}</strong>
            </p>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '0.5rem' }}>Pilih Jabatan Baru</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                {POSITION_TEMPLATES.filter(t => t.position !== "CEO").map(tpl => (
                  <label key={tpl.position} style={{
                    display: 'flex', alignItems: 'center', gap: '0.5rem',
                    padding: '0.5rem', borderRadius: '6px',
                    background: editPosition === tpl.position ? 'rgba(108,99,255,0.1)' : 'transparent',
                    border: `1px solid ${editPosition === tpl.position ? 'rgba(108,99,255,0.3)' : 'var(--border)'}`,
                    cursor: 'pointer', fontSize: '0.8125rem',
                  }}
                    onClick={() => { setEditPosition(tpl.position); setEditPower(tpl.powerLevel) }}
                  >
                    <input type="radio" name="editPosition" checked={editPosition === tpl.position} onChange={() => {}} />
                    <div style={{ fontWeight: 600 }}>{tpl.position}</div>
                  </label>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn-text" onClick={() => setEditMember(null)}>Batal</button>
              <button className="btn-primary" onClick={handleUpdateMember} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>Simpan</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Logo Crop Modal ── */}
      {showLogoModal && (
        <div className="onboarding-overlay" style={{ zIndex: 300 }}>
          <div className="onboarding-card" style={{ maxWidth: '420px', padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>Sesuaikan Logo Perusahaan</h3>
              <button className="btn-text" onClick={() => setShowLogoModal(false)}><X size={16} /></button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.25rem', background: '#0a0a0f', padding: '1rem', borderRadius: '8px' }}>
              <canvas ref={logoCanvasRef} width={250} height={250}
                style={{ cursor: logoDragging ? 'grabbing' : 'grab', background: '#13131a', borderRadius: '4px', boxShadow: 'inset 0 0 10px rgba(0,0,0,0.5)' }}
                onMouseDown={(e) => { setLogoDragging(true); setLogoStartX(e.clientX - logoOffsetX); setLogoStartY(e.clientY - logoOffsetY) }}
                onMouseMove={(e) => { if (logoDragging) { setLogoOffsetX(e.clientX - logoStartX); setLogoOffsetY(e.clientY - logoStartY) } }}
                onMouseUp={() => setLogoDragging(false)}
                onMouseLeave={() => setLogoDragging(false)}
              />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Zoom: {Math.round(logoZoom * 100)}%</div>
              <input type="range" min="1" max="3" step="0.05" value={logoZoom} onChange={e => setLogoZoom(parseFloat(e.target.value))}
                style={{ width: '100%', accentColor: 'var(--blue)', cursor: 'pointer' }} />
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn-primary" onClick={() => setShowLogoModal(false)} style={{ background: 'var(--border)', color: 'var(--fg)', width: 'auto', padding: '0.5rem 1.25rem' }}>Batal</button>
              <button className="btn-primary" onClick={saveLogo} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>Simpan Logo</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ═══════════════════════════════════════════════
// ── Jobs Tab Component ──
// ═══════════════════════════════════════════════

function JobsTab() {
  const navigate = useNavigate()
  const [jobs, setJobs] = useState<JobPosting[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [showEdit, setShowEdit] = useState<JobPosting | null>(null)
  const [showDetail, setShowDetail] = useState<JobPosting | null>(null)
  const [showApplications, setShowApplications] = useState<{ job: JobPosting; apps: JobApplication[] } | null>(null)

  // Create form
  const [formTitle, setFormTitle] = useState('')
  const [formDesc, setFormDesc] = useState('')
  const [formLocation, setFormLocation] = useState('Remote')
  const [formType, setFormType] = useState('full-time')
  const [formSalaryMin, setFormSalaryMin] = useState('')
  const [formSalaryMax, setFormSalaryMax] = useState('')
  const [formRequirements, setFormRequirements] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => { loadJobs() }, [])

  async function loadJobs() {
    setLoading(true)
    try {
      const data = await getCompanyJobs()
      setJobs(data.results)
    } catch {
      showToast('Gagal memuat lowongan', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!formTitle.trim() || !formDesc.trim()) { showToast('Judul dan deskripsi wajib diisi', 'error'); return }
    setSaving(true)
    try {
      const reqs = formRequirements.trim() ? formRequirements.split('\n').map(r => r.trim()).filter(Boolean) : []
      await createJob({
        title: formTitle.trim(), description: formDesc.trim(), location: formLocation,
        type: formType,
        salaryMin: formSalaryMin ? parseInt(formSalaryMin) : undefined,
        salaryMax: formSalaryMax ? parseInt(formSalaryMax) : undefined,
        requirements: reqs,
      })
      showToast('Lowongan berhasil dibuat!', 'success')
      setShowCreate(false)
      resetForm()
      loadJobs()
    } catch (e: any) {
      showToast(e.message || 'Gagal membuat lowongan', 'error')
    } finally {
      setSaving(false)
    }
  }

  async function handleEdit() {
    if (!showEdit) return
    if (!formTitle.trim() || !formDesc.trim()) { showToast('Judul dan deskripsi wajib diisi', 'error'); return }
    setSaving(true)
    try {
      const reqs = formRequirements.trim() ? formRequirements.split('\n').map(r => r.trim()).filter(Boolean) : []
      await updateJob(showEdit.id, {
        title: formTitle.trim(), description: formDesc.trim(), location: formLocation,
        type: formType,
        salaryMin: formSalaryMin ? parseInt(formSalaryMin) : null,
        salaryMax: formSalaryMax ? parseInt(formSalaryMax) : null,
        requirements: reqs,
      })
      showToast('Lowongan berhasil diperbarui!', 'success')
      setShowEdit(null)
      resetForm()
      loadJobs()
    } catch (e: any) {
      showToast(e.message || 'Gagal memperbarui lowongan', 'error')
    } finally {
      setSaving(false)
    }
  }

  function resetForm() {
    setFormTitle(''); setFormDesc(''); setFormLocation('Remote'); setFormType('full-time')
    setFormSalaryMin(''); setFormSalaryMax(''); setFormRequirements('')
  }

  async function handleToggleActive(job: JobPosting) {
    try {
      await updateJob(job.id, { active: !job.active })
      showToast(job.active ? 'Lowongan ditutup' : 'Lowongan dibuka kembali', 'success')
      loadJobs()
    } catch (e: any) {
      showToast(e.message || 'Gagal mengubah status', 'error')
    }
  }

  async function handleOpenApplications(job: JobPosting) {
    try {
      const data = await getJobApplications(job.id)
      setShowApplications({ job, apps: data.results })
    } catch (e: any) {
      showToast(e.message || 'Gagal memuat pelamar', 'error')
    }
  }

  async function handleUpdateStatus(jobId: string, appId: string, status: string) {
    try {
      await updateApplicationStatus(jobId, appId, status)
      showToast('Status lamaran diperbarui', 'success')
      if (showApplications) {
        const data = await getJobApplications(jobId)
        setShowApplications({ job: showApplications.job, apps: data.results })
      }
    } catch (e: any) {
      showToast(e.message || 'Gagal memperbarui status', 'error')
    }
  }

  const formStyle: React.CSSProperties = {
    width: '100%', padding: '0.625rem 0.875rem', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)',
    color: 'var(--fg)', fontSize: '0.8125rem', outline: 'none',
    fontFamily: 'inherit',
  }

  const TYPE_LABELS: Record<string, string> = {
    'full-time': 'Full Time', 'part-time': 'Part Time', 'internship': 'Magang', 'contract': 'Kontrak',
  }

  function formatSalary(min: number | null, max: number | null, currency: string): string {
    if (min === null && max === null) return ''
    const fmt = (n: number) => {
      if (currency === 'IDR') return `Rp ${n.toLocaleString('id-ID')}`
      return `${currency} ${n.toLocaleString()}`
    }
    if (min && max) return `${fmt(min)} - ${fmt(max)}`
    if (min) return `≥ ${fmt(min)}`
    return `≤ ${fmt(max)}`
  }

  const STATUS_MAP: Record<string, { label: string; color: string }> = {
    pending: { label: 'Menunggu', color: '#f59e0b' },
    reviewed: { label: 'Ditinjau', color: '#3b82f6' },
    shortlisted: { label: 'Kandidat', color: '#8b5cf6' },
    rejected: { label: 'Ditolak', color: '#ef4444' },
    accepted: { label: 'Diterima', color: '#10b981' },
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2 style={{ margin: 0, fontSize: '1rem', fontWeight: 700 }}>Lowongan Pekerjaan ({jobs.length})</h2>
        <button className="btn-primary" onClick={() => setShowCreate(true)} style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8125rem' }}>
          <Plus size={14} /> Buat Lowongan
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted)' }}>Memuat lowongan...</div>
      ) : jobs.length === 0 ? (
        <div className="empty-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <Briefcase size={48} color="var(--muted)" style={{ marginBottom: '1rem' }} />
          <h3>Belum ada lowongan</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>Buat lowongan pekerjaan untuk mulai menerima lamaran dari kandidat.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {jobs.map(job => (
            <div key={job.id} style={{
              padding: '1rem 1.25rem', background: 'var(--bg)', border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm, 8px)',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <h3 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 600 }}>{job.title}</h3>
                    <span style={{
                      fontSize: '0.6rem', fontWeight: 600, padding: '0.125rem 0.375rem', borderRadius: '3px',
                      background: job.active ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)',
                      color: job.active ? 'var(--green)' : '#ef4444',
                    }}>{job.active ? 'Aktif' : 'Ditutup'}</span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem' }}>
                    {TYPE_LABELS[job.type]} · {job.location}
                    {formatSalary(job.salaryMin, job.salaryMax, job.currency) && ` · ${formatSalary(job.salaryMin, job.salaryMax, job.currency)}`}
                    {job._count && ` · ${job._count.applications} pelamar`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: '0.375rem', flexShrink: 0 }}>
                  <button onClick={() => handleOpenApplications(job)}
                    style={{ padding: '0.375rem 0.75rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 6px)', color: 'var(--fg)', fontSize: '0.75rem', cursor: 'pointer' }}>
                    Pelamar
                  </button>
                  <button onClick={() => { setFormTitle(job.title); setFormDesc(job.description); setFormLocation(job.location); setFormType(job.type); setFormSalaryMin(job.salaryMin ? String(job.salaryMin) : ''); setFormSalaryMax(job.salaryMax ? String(job.salaryMax) : ''); setFormRequirements((job.requirements || []).join('\n')); setShowEdit(job) }}
                    style={{ padding: '0.375rem 0.75rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 6px)', color: 'var(--accent)', fontSize: '0.75rem', cursor: 'pointer' }}>
                    Edit
                  </button>
                  <button onClick={() => handleToggleActive(job)}
                    style={{ padding: '0.375rem 0.75rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 6px)', color: job.active ? '#ef4444' : 'var(--green)', fontSize: '0.75rem', cursor: 'pointer' }}>
                    {job.active ? 'Tutup' : 'Buka'}
                  </button>
                  <button onClick={() => closeJob(job.id).then(() => { showToast('Lowongan dihapus', 'success'); loadJobs() })}
                    style={{ padding: '0.375rem 0.75rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 6px)', color: '#ef4444', fontSize: '0.75rem', cursor: 'pointer' }}>
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create modal */}
      {showCreate && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }} onClick={() => !saving && setShowCreate(false)}>
          <div style={{ maxWidth: 600, width: '100%', background: 'var(--card-bg, #1a1a2e)', borderRadius: 'var(--radius-md, 12px)', padding: '1.5rem', maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>Buat Lowongan Baru</h2>
              <button onClick={() => setShowCreate(false)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Judul Lowongan *</label>
                <input style={formStyle} placeholder="e.g. Frontend Developer" value={formTitle} onChange={e => setFormTitle(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Tipe</label>
                  <select style={formStyle} value={formType} onChange={e => setFormType(e.target.value)}>
                    <option value="full-time">Full Time</option>
                    <option value="part-time">Part Time</option>
                    <option value="internship">Magang</option>
                    <option value="contract">Kontrak</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Lokasi</label>
                  <input style={formStyle} placeholder="Remote, Jakarta, etc." value={formLocation} onChange={e => setFormLocation(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Gaji Min</label>
                  <input style={formStyle} placeholder="e.g. 5000000" value={formSalaryMin} onChange={e => setFormSalaryMin(e.target.value)} type="number" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Gaji Max</label>
                  <input style={formStyle} placeholder="e.g. 15000000" value={formSalaryMax} onChange={e => setFormSalaryMax(e.target.value)} type="number" />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Deskripsi *</label>
                <textarea style={{ ...formStyle, minHeight: 120, resize: 'vertical' }} placeholder="Deskripsi detail lowongan..." value={formDesc} onChange={e => setFormDesc(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Persyaratan (satu per baris)</label>
                <textarea style={{ ...formStyle, minHeight: 80, resize: 'vertical' }} placeholder="Pengalaman React minimal 2 tahun&#10;Mengerti TypeScript&#10;Dll." value={formRequirements} onChange={e => setFormRequirements(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowCreate(false)} disabled={saving}
                style={{ padding: '0.5rem 1.25rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', color: 'var(--fg)', fontSize: '0.8125rem', cursor: 'pointer' }}>
                Batal
              </button>
              <button onClick={handleCreate} disabled={saving}
                className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1.25rem', fontSize: '0.8125rem' }}>
                {saving ? 'Menyimpan...' : 'Buat Lowongan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit modal */}
      {showEdit && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }} onClick={() => !saving && (setShowEdit(null), resetForm())}>
          <div style={{ maxWidth: 600, width: '100%', background: 'var(--card-bg, #1a1a2e)', borderRadius: 'var(--radius-md, 12px)', padding: '1.5rem', maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>Edit Lowongan</h2>
              <button onClick={() => { setShowEdit(null); resetForm() }} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem' }}><X size={20} /></button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Judul Lowongan *</label>
                <input style={formStyle} placeholder="e.g. Frontend Developer" value={formTitle} onChange={e => setFormTitle(e.target.value)} />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Tipe</label>
                  <select style={formStyle} value={formType} onChange={e => setFormType(e.target.value)}>
                    <option value="full-time">Full Time</option>
                    <option value="part-time">Part Time</option>
                    <option value="internship">Magang</option>
                    <option value="contract">Kontrak</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Lokasi</label>
                  <input style={formStyle} placeholder="Remote, Jakarta, etc." value={formLocation} onChange={e => setFormLocation(e.target.value)} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Gaji Min</label>
                  <input style={formStyle} placeholder="e.g. 5000000" value={formSalaryMin} onChange={e => setFormSalaryMin(e.target.value)} type="number" />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Gaji Max</label>
                  <input style={formStyle} placeholder="e.g. 15000000" value={formSalaryMax} onChange={e => setFormSalaryMax(e.target.value)} type="number" />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Deskripsi *</label>
                <textarea style={{ ...formStyle, minHeight: 120, resize: 'vertical' }} placeholder="Deskripsi detail lowongan..." value={formDesc} onChange={e => setFormDesc(e.target.value)} />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.25rem' }}>Persyaratan (satu per baris)</label>
                <textarea style={{ ...formStyle, minHeight: 80, resize: 'vertical' }} placeholder="Pengalaman React minimal 2 tahun&#10;Mengerti TypeScript&#10;Dll." value={formRequirements} onChange={e => setFormRequirements(e.target.value)} />
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1.25rem', justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowEdit(null); resetForm() }} disabled={saving}
                style={{ padding: '0.5rem 1.25rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', color: 'var(--fg)', fontSize: '0.8125rem', cursor: 'pointer' }}>
                Batal
              </button>
              <button onClick={handleEdit} disabled={saving}
                className="btn-primary" style={{ width: 'auto', padding: '0.5rem 1.25rem', fontSize: '0.8125rem' }}>
                {saving ? 'Menyimpan...' : 'Simpan'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Applications modal */}
      {showApplications && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '1rem' }} onClick={() => setShowApplications(null)}>
          <div style={{ maxWidth: 700, width: '100%', background: 'var(--card-bg, #1a1a2e)', borderRadius: 'var(--radius-md, 12px)', padding: '1.5rem', maxHeight: '90vh', overflow: 'auto' }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
              <h2 style={{ margin: 0, fontSize: '1.125rem', fontWeight: 700 }}>Pelamar: {showApplications.job.title}</h2>
              <button onClick={() => setShowApplications(null)} style={{ background: 'none', border: 'none', color: 'var(--muted)', cursor: 'pointer', padding: '0.25rem' }}><X size={20} /></button>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: '0 0 1rem' }}>
              {showApplications.apps.length} kandidat melamar ke lowongan ini.
            </p>

            {showApplications.apps.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)', fontSize: '0.8125rem' }}>
                Belum ada pelamar
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {showApplications.apps.map(app => {
                  const st = STATUS_MAP[app.status] || STATUS_MAP.pending
                  return (
                    <div key={app.id} style={{
                      padding: '1rem', background: 'var(--bg)', border: '1px solid var(--border)',
                      borderRadius: 'var(--radius-sm, 8px)',
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flex: 1 }}>
                          <div style={{
                            width: 36, height: 36, borderRadius: '50%', overflow: 'hidden',
                            background: '#222', border: '1px solid var(--border)', flexShrink: 0,
                            display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8125rem',
                          }}>
                            {app.user?.avatar ? <img src={app.user.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : app.user?.name?.[0] || '?'}
                          </div>
                          <div>
                            {app.user?.id ? <Link to={`/profile/${app.user.id}`} style={{ fontWeight: 600, fontSize: '0.875rem', color: 'var(--fg)', textDecoration: 'none' }}>{app.user?.name || 'Unknown'}</Link> : <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{app.user?.name || 'Unknown'}</div>}
                            {app.user?.email && <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{app.user.email}</div>}
                            {app.user?.title && <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{app.user.title}</div>}
                          </div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexShrink: 0 }}>
                          <select value={app.status} onChange={e => handleUpdateStatus(showApplications.job.id, app.id, e.target.value)}
                            style={{
                              padding: '0.25rem 0.5rem', background: 'var(--bg)', border: `1px solid ${st.color}`,
                              borderRadius: 'var(--radius-sm, 6px)', color: st.color, fontSize: '0.75rem', fontWeight: 600, outline: 'none',
                            }}>
                            <option value="pending">Menunggu</option>
                            <option value="reviewed">Ditinjau</option>
                            <option value="shortlisted">Kandidat</option>
                            <option value="rejected">Ditolak</option>
                            <option value="accepted">Diterima</option>
                          </select>
                        </div>
                      </div>
                      {app.message && (
                        <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: '0.5rem 0 0', padding: '0.5rem 0.75rem', background: 'var(--accent-bg, rgba(99,102,241,0.05))', borderRadius: 'var(--radius-sm, 6px)' }}>
                          {app.message}
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

// Candidate Search Tab Component
// ═══════════════════════════════════════════════

type CandidateResult = {
  id: string; name: string; email: string; avatar: string; title: string;
  totalXp: number;
  credentials: Array<{ trackSlug: string; trackName: string; level: string; score: number }>;
  trackSummary: Array<{ slug: string; name: string; completed: number }>;
}

function CandidateSearchTab() {
  const navigate = useNavigate()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<CandidateResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [sort, setSort] = useState('xp')
  const [trackFilter, setTrackFilter] = useState('')
  const [minXp, setMinXp] = useState('')
  const [tracks, setTracks] = useState<{ slug: string; name: string }[]>([])

  useEffect(() => {
    fetch('/api/tracks')
      .then(r => r.json())
      .then((d: any[]) => setTracks(d.map(t => ({ slug: t.slug, name: t.name }))))
      .catch(() => {})
  }, [])

  async function handleSearch() {
    setLoading(true)
    setSearched(true)
    try {
      const params = new URLSearchParams()
      if (query.trim()) params.set('q', query.trim())
      if (trackFilter) params.set('track', trackFilter)
      if (minXp) params.set('minXp', minXp)
      if (sort) params.set('sort', sort)
      params.set('limit', '50')
      const res = await fetch(`/api/company/candidates/search?${params}`)
      const data = await res.json()
      setResults(data.results || [])
    } catch {
      showToast('Gagal mencari kandidat', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (searched) handleSearch()
  }, [sort])

  function getLevel(xp: number) { return Math.floor(xp / 500) + 1 }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.625rem 0.875rem', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)',
    color: 'var(--fg)', fontSize: '0.8125rem', outline: 'none',
    transition: 'all 0.2s',
  }

  return (
    <div>
      <h2 style={{ margin: '0 0 1rem', fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Search size={16} /> Cari Kandidat
      </h2>
      <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: '-0.5rem 0 1rem' }}>
        Temukan talenta yang sedang <strong style={{ color: 'var(--green)' }}>Open to Work</strong> berdasarkan skill, track, dan pengalaman.
      </p>

      {/* Search filters */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1.25rem',
        padding: '1rem', borderRadius: 'var(--radius-md, 8px)', border: '1px solid var(--border)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '0.25rem' }}>Nama / Email / Title</label>
            <input style={inputStyle} placeholder="Cari kandidat..." value={query} onChange={e => setQuery(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleSearch()} />
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '0.25rem' }}>Track</label>
            <select style={inputStyle} value={trackFilter} onChange={e => setTrackFilter(e.target.value)}>
              <option value="">Semua Track</option>
              {tracks.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '0.6875rem', color: 'var(--muted)', fontWeight: 600, marginBottom: '0.25rem' }}>Min. XP</label>
            <select style={inputStyle} value={minXp} onChange={e => setMinXp(e.target.value)}>
              <option value="">Berapapun</option>
              <option value="500">500 XP</option>
              <option value="1000">1000 XP</option>
              <option value="2500">2500 XP</option>
              <option value="5000">5000 XP</option>
            </select>
          </div>
          <button className="btn-primary" onClick={handleSearch} disabled={loading} style={{ width: 'auto', padding: '0.625rem 1.25rem', whiteSpace: 'nowrap' }}>
            {loading ? 'Mencari...' : 'Cari'}
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
          <span>Urutkan:</span>
          {[{ key: 'xp', label: 'XP Tertinggi' }, { key: 'name', label: 'Nama' }].map(s => (
            <button key={s.key} onClick={() => setSort(s.key)}
              style={{
                padding: '0.25rem 0.625rem', borderRadius: '999px', cursor: 'pointer', fontSize: '0.6875rem',
                background: sort === s.key ? 'rgba(108,99,255,0.15)' : 'transparent',
                border: sort === s.key ? '1px solid rgba(108,99,255,0.3)' : '1px solid var(--border)',
                color: sort === s.key ? 'var(--fg)' : 'var(--muted)', fontWeight: sort === s.key ? 600 : 400,
              }}>{s.label}</button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--muted)' }}>
          <div className="loading-spinner" style={{ margin: '0 auto 1rem' }} />
          Mencari kandidat...
        </div>
      ) : searched && results.length === 0 ? (
        <div className="empty-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <Search size={48} color="var(--muted)" style={{ marginBottom: '1rem' }} />
          <h3>Tidak ada kandidat ditemukan</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>
            Tidak ada kandidat yang cocok dengan kriteria pencarian. Pastikan ada user yang mengaktifkan Open to Work.
          </p>
        </div>
      ) : results.length > 0 && (
        <>
          <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.75rem' }}>
            Menampilkan <strong>{results.length}</strong> kandidat
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {results.map(c => (
              <div key={c.id} onClick={() => navigate(`/profile/${c.id}`)} style={{
                padding: '1rem 1.25rem', borderRadius: 'var(--radius-sm, 8px)',
                border: '1px solid var(--border)', cursor: 'pointer',
                background: 'var(--card-bg, var(--bg))',
                transition: 'all 0.2s', display: 'flex', gap: '1rem', alignItems: 'center',
                flexWrap: 'wrap',
              }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--blue-bright)'; e.currentTarget.style.transform = 'translateY(-1px)' }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'none' }}>
                <div style={{
                  width: '40px', height: '40px', borderRadius: '50%', overflow: 'hidden',
                  background: '#222', border: '1px solid var(--border)', flexShrink: 0,
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.875rem',
                }}>
                  {c.avatar ? <img src={c.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : c.name[0]}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>{c.name}</span>
                    {c.title && <span style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>· {c.title}</span>}
                    <span style={{ fontSize: '0.6rem', fontWeight: 600, color: 'var(--green)', background: 'rgba(34,197,94,0.1)', padding: '0.125rem 0.375rem', borderRadius: '3px' }}>
                      Open to Work
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '0.125rem' }}>
                    Level {getLevel(c.totalXp)} · {c.totalXp} XP
                    {c.credentials.length > 0 && ` · ${c.credentials.length} sertifikat`}
                    {c.trackSummary.length > 0 && ` · ${c.trackSummary.map(t => `${t.completed} ${t.name}`).join(', ')}`}
                  </div>
                  {c.credentials.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.25rem', marginTop: '0.375rem', flexWrap: 'wrap' }}>
                      {c.credentials.slice(0, 3).map(cr => (
                        <span key={cr.trackSlug} style={{
                          fontSize: '0.6rem', padding: '0.125rem 0.375rem', borderRadius: '3px',
                          fontWeight: 600,
                          background: cr.level === 'platinum' ? 'rgba(168,85,247,0.12)' : cr.level === 'gold' ? 'rgba(234,179,8,0.12)' : cr.level === 'silver' ? 'rgba(148,163,184,0.12)' : 'rgba(205,127,50,0.12)',
                          color: cr.level === 'platinum' ? '#a855f7' : cr.level === 'gold' ? '#eab308' : cr.level === 'silver' ? '#94a3b8' : '#cd7f32',
                        }}>
                          {cr.trackName} · {cr.level}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: '0.6875rem', color: 'var(--blue-bright)', fontWeight: 600, whiteSpace: 'nowrap' }}>
                  Lihat Profil →
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {!searched && !loading && (
        <div className="empty-card" style={{ padding: '3rem', textAlign: 'center' }}>
          <Search size={48} color="var(--muted)" style={{ marginBottom: '1rem' }} />
          <h3>Cari talenta untuk perusahaan Anda</h3>
          <p style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>
            Gunakan filter di atas untuk mencari kandidat yang sedang Open to Work berdasarkan nama, track, atau level XP.
          </p>
        </div>
      )}
    </div>
  )
}
