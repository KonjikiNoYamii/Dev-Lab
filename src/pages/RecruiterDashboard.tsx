import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../api/auth'
import { getMyCommunity, type CommunityScenario } from '../api/community'
import { showToast } from '../components/Toast'
import { getCompanyProfile, getCampaigns, createCampaign, companyLogin, companyRegister, type Company, type CompanyCampaign, POSITION_TEMPLATES } from '../api/company'
import { ArrowLeft, Users, Briefcase, Plus, Copy, Clock, ShieldAlert, Award, FileText, ChevronRight, CheckCircle2, ChevronDown, ChevronUp, Building2, LogIn, UserRoundPlus, Trash2 } from 'lucide-react'

export default function RecruiterDashboard() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [company, setCompany] = useState<Company | null>(null)
  const [loading, setLoading] = useState(true)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login')
  const [authEmail, setAuthEmail] = useState('')
  const [authPassword, setAuthPassword] = useState('')
  const [authName, setAuthName] = useState('')
  const [authIndustry, setAuthIndustry] = useState('')
  const [authSize, setAuthSize] = useState('')
  const [authPhone, setAuthPhone] = useState('')
  const [authTerms, setAuthTerms] = useState(false)
  const [authError, setAuthError] = useState('')

  const [campaigns, setCampaigns] = useState<CompanyCampaign[]>([])
  const [myScenarios, setMyScenarios] = useState<CommunityScenario[]>([])

  // Create Campaign states
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [newMaxCandidates, setNewMaxCandidates] = useState(0)
  const [selectedScenarios, setSelectedScenarios] = useState<string[]>([])
  const [saving, setSaving] = useState(false)

  // Results view states
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null)
  const [candidateResults, setCandidateResults] = useState<any[]>([])
  const [loadingResults, setLoadingResults] = useState(false)

  // Expand candidate
  const [expandedCandidateId, setExpandedCandidateId] = useState<string | null>(null)

  useEffect(() => {
    checkCompanyAuth()
  }, [])

  async function checkCompanyAuth() {
    setLoading(true)
    try {
      const profile = await getCompanyProfile()
      setCompany(profile)
      await loadCampaigns()
    } catch {
      setAuthMode('login')
      setLoading(false)
    }
  }

  async function loadCampaigns() {
    try {
      const camps = await getCampaigns()
      setCampaigns(camps.results)
      const scens = await getMyCommunity()
      setMyScenarios(scens.results.filter(s => s.published))
    } catch {
      showToast('Gagal memuat data', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleCompanyLogin() {
    if (!authEmail.trim() || !authPassword.trim()) { showToast('Email dan password wajib diisi', 'error'); return }
    setSaving(true); setAuthError('')
    try {
      const res = await companyLogin(authEmail.trim(), authPassword.trim())
      showToast(`Selamat datang, ${res.company.name}!`, 'success')
      await checkCompanyAuth()
    } catch (e: any) {
      setAuthError(e.message || 'Login gagal')
    } finally { setSaving(false) }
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
      const res = await companyLogin(authEmail.trim(), authPassword.trim())
      showToast(`Perusahaan ${res.company.name} berhasil didaftarkan!`, 'success')
      await checkCompanyAuth()
    } catch (e: any) {
      setAuthError(e.message || 'Registrasi gagal')
    } finally { setSaving(false) }
  }

  async function handleCreateCampaign() {
    if (!newTitle.trim()) { showToast('Judul ujian wajib diisi', 'error'); return }
    if (selectedScenarios.length === 0) { showToast('Harus memilih minimal 1 skenario', 'error'); return }
    setSaving(true)
    try {
      await createCampaign({ title: newTitle.trim(), description: newDesc.trim(), scenarioIds: selectedScenarios, maxCandidates: newMaxCandidates || 0 })
      showToast('Ujian rekrutmen berhasil dibuat!', 'success')
      setShowCreateModal(false)
      setNewTitle(''); setNewDesc(''); setSelectedScenarios([]); setNewMaxCandidates(0)
      loadCampaigns()
    } catch {
      showToast('Gagal membuat ujian', 'error')
    } finally { setSaving(false) }
  }

  async function handleViewResults(campaign: CompanyCampaign) {
    if (selectedCampaignId === campaign.id) {
      setSelectedCampaignId(null); setCandidateResults([]); return
    }
    setSelectedCampaignId(campaign.id)
    setLoadingResults(true)
    try {
      setCandidateResults(campaign.candidates || [])
    } catch {
      showToast('Gagal memuat hasil pelamar', 'error')
    } finally { setLoadingResults(false) }
  }

  function handleCopyLink(token: string) {
    navigator.clipboard.writeText(`${window.location.origin}/company/exam/${token}`)
    showToast('Link ujian berhasil disalin!', 'success')
  }

  function toggleSelectScenario(id: string) {
    setSelectedScenarios(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.625rem 0.875rem', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)',
    color: 'var(--fg)', fontSize: '0.8125rem', outline: 'none',
    transition: 'all 0.2s',
  }

  // Loading
  if (loading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  // NOT logged in as company → show auth UI
  if (!company) {
    return (
      <div className="page-content">
        <header className="app-header">
          <div className="app-header-left">
            <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
          </div>
          <div className="app-header-right">
            <span className="header-xp"><Building2 size={14} /> Portal Perusahaan</span>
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
                  {authMode === 'register' ? 'Daftarkan perusahaan Anda untuk memulai rekrutmen' : 'Masuk ke portal rekrutmen perusahaan'}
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

            {/* Description card below form */}
            <div style={{
              padding: '1.25rem', marginTop: '1rem',
              background: 'linear-gradient(135deg, rgba(108,99,255,0.06), rgba(59,130,246,0.06))',
              border: '1px solid rgba(108,99,255,0.15)',
              borderRadius: 'var(--radius-lg, 12px)',
            }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                <Building2 size={20} color="var(--purple)" style={{ flexShrink: 0, marginTop: '2px' }} />
                <div>
                  <h3 style={{ margin: '0 0 0.375rem', fontSize: '0.9375rem', fontWeight: 700 }}>Akses Rekrutmen Perusahaan</h3>
                  <p style={{ margin: 0, fontSize: '0.75rem', color: 'var(--muted)', lineHeight: 1.6 }}>
                    Dengan mendaftarkan perusahaan, Anda mendapatkan akses untuk:
                  </p>
                  <ul style={{ margin: '0.5rem 0 0', paddingLeft: '1rem', fontSize: '0.75rem', color: 'var(--muted)', lineHeight: 1.8 }}>
                    <li>Membuat ujian seleksi dari konten komunitas</li>
                    <li>Mengundang kandidat via tautan undangan</li>
                    <li>Memantau hasil ujian secara <strong>real-time</strong></li>
                    <li>Sistem anti-cheat bawaan (deteksi pindah tab)</li>
                    <li>Kelola tim rekrutmen dengan hierarki jabatan</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    )
  }

  // LOGGED IN as company → show campaign management
  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
        </div>
        <div className="app-header-right">
          <span className="header-xp"><Briefcase size={14} /> {company.name}</span>
          <button className="btn-text" onClick={() => navigate('/company/manage')} style={{ fontSize: '0.75rem' }}>
            <Building2 size={14} /> Kelola Tim
          </button>
        </div>
      </header>

      <div className="container" style={{ paddingBottom: '3rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.75rem', fontWeight: 800 }}>Dashboard Evaluasi Pelamar</h1>
            <p className="subtitle" style={{ margin: '0.25rem 0 0' }}>Kelola ujian saringan kerja untuk rekrutmen developer Anda.</p>
          </div>
          <button className="btn-primary" onClick={() => setShowCreateModal(true)} style={{ width: 'auto', padding: '0.625rem 1.25rem' }}>
            <Plus size={14} /> Buat Ujian Baru
          </button>
        </div>

        <div className="track-grid" style={{ gridTemplateColumns: '1fr', gap: '1.25rem' }}>
          {campaigns.length === 0 ? (
            <div className="empty-card" style={{ padding: '3rem', textAlign: 'center' }}>
              <Users size={48} color="var(--muted)" style={{ marginBottom: '1rem' }} />
              <h3>Belum ada Campaign Ujian</h3>
              <p style={{ color: 'var(--muted)' }}>Buat ujian baru dan bagikan tautan kepada calon pelamar untuk menilai skill mereka.</p>
            </div>
          ) : (
            campaigns.map(camp => {
              const isSelected = selectedCampaignId === camp.id
              return (
                <div key={camp.id} className="track-card" style={{ padding: '1.5rem', background: 'var(--surface-dark, #13131e)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
                    <div>
                      <h3 style={{ margin: '0 0 0.5rem', fontSize: '1.125rem', fontWeight: 700 }}>{camp.title}</h3>
                      <div style={{ display: 'flex', gap: '1rem', color: 'var(--muted)', fontSize: '0.75rem' }}>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Users size={12} /> {camp.candidateCount || 0} Calon Pelamar
                        </span>
                        <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Clock size={12} /> {new Date(camp.createdAt).toLocaleDateString('id-ID')}
                        </span>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button className="btn-text" onClick={() => handleCopyLink(camp.token)} style={{ fontSize: '0.75rem' }}>
                        <Copy size={12} /> Salin Link
                      </button>
                      <button className="btn-primary" onClick={() => handleViewResults(camp)} style={{ width: 'auto', fontSize: '0.75rem', padding: '0.5rem 1rem' }}>
                        {isSelected ? 'Tutup Hasil' : 'Lihat Hasil'}
                      </button>
                    </div>
                  </div>

                  {/* Results */}
                  {isSelected && (
                    <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '1.5rem' }}>
                      <h4 style={{ margin: '0 0 1rem', fontSize: '0.9375rem', fontWeight: 600 }}>Daftar Skor Pelamar</h4>
                      {loadingResults ? (
                        <div style={{ display: 'flex', justifyContent: 'center', padding: '2rem' }}><div className="loading-spinner" /></div>
                      ) : candidateResults.length === 0 ? (
                        <p style={{ color: 'var(--muted)', fontSize: '0.8125rem' }}>Belum ada pelamar yang mengikuti ujian ini.</p>
                      ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                          {candidateResults.map((res: any) => {
                            const isExpanded = expandedCandidateId === res.id
                            const dur = res.completedAt && res.startedAt
                              ? Math.round((new Date(res.completedAt).getTime() - new Date(res.startedAt).getTime()) / 60000) : 0
                            let logs: any[] = []
                            try { logs = JSON.parse(res.logs) } catch {}
                            return (
                              <div key={res.id} style={{ padding: '1rem', borderRadius: 'var(--radius-sm, 8px)', background: 'var(--surface-light, #1d1d2b)', border: '1px solid var(--border)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                    <div style={{ width: '36px', height: '36px', borderRadius: '50%', overflow: 'hidden', background: '#222', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                      {res.name?.[0] || 'C'}
                                    </div>
                                    <div>
                                      <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{res.name}</div>
                                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>{res.email}</div>
                                    </div>
                                  </div>
                                  <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
                                    <div style={{ textAlign: 'right' }}>
                                      <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Status</div>
                                      <div style={{ fontSize: '0.75rem', fontWeight: 600, color: res.status === 'completed' ? 'var(--green)' : 'var(--orange)' }}>
                                        {res.status === 'completed' ? 'Selesai' : 'Mengerjakan'}
                                      </div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                      <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Skor</div>
                                      <div style={{ fontSize: '0.875rem', fontWeight: 700 }}>{res.score} / {res.maxScore}</div>
                                    </div>
                                    <div style={{ textAlign: 'right' }}>
                                      <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Fokus Tab</div>
                                      <div style={{ fontSize: '0.875rem', fontWeight: 700, color: res.focusLossCount > 2 ? 'var(--red)' : 'var(--muted)' }}>
                                        <ShieldAlert size={12} /> {res.focusLossCount}x
                                      </div>
                                    </div>
                                    {dur > 0 && (
                                      <div style={{ textAlign: 'right' }}>
                                        <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Durasi</div>
                                        <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{dur} menit</div>
                                      </div>
                                    )}
                                    <button className="btn-text" onClick={() => setExpandedCandidateId(isExpanded ? null : res.id)} style={{ padding: 0, minWidth: 'auto' }}>
                                      {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                                    </button>
                                  </div>
                                </div>
                                {isExpanded && (
                                  <div style={{ marginTop: '1rem', borderTop: '1px dashed var(--border)', paddingTop: '1rem', fontSize: '0.75rem' }}>
                                    <h5 style={{ margin: '0 0 0.5rem', fontWeight: 600 }}>Logs Riwayat (Anti-Cheat Timeline):</h5>
                                    {logs.length === 0 ? (
                                      <p style={{ color: 'var(--muted)', margin: 0 }}>Tidak ada logs terekam.</p>
                                    ) : (
                                      <div style={{ background: '#0d0d16', padding: '0.75rem', borderRadius: '4px', maxHeight: '150px', overflowY: 'auto', fontFamily: 'monospace', color: '#39ff14', border: '1px solid #1a1a2e' }}>
                                        {logs.map((log: any, li: number) => (
                                          <div key={li} style={{ marginBottom: '0.25rem' }}>
                                            <span style={{ color: 'var(--muted)' }}>[{new Date(log.timestamp).toLocaleTimeString('id-ID')}]</span>{' '}
                                            {log.type === 'tab_lost' && <span style={{ color: '#ff5f56', fontWeight: 'bold' }}>[TAB SWITCH]</span>}
                                            {log.type === 'exec' && <span>cmd: {log.command}</span>}
                                          </div>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )
                          })}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </div>

      {/* Create Campaign Modal */}
      {showCreateModal && (
        <div className="onboarding-overlay" style={{ zIndex: 100 }} onClick={() => setShowCreateModal(false)}>
          <div className="onboarding-card" style={{ maxWidth: '500px', width: '90%', padding: '2rem' }} onClick={e => e.stopPropagation()}>
            <h2 style={{ margin: '0 0 1.25rem', fontSize: '1.25rem', fontWeight: 700 }}>Buat Campaign Ujian Baru</h2>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Nama Ujian</label>
              <input style={inputStyle} type="text" placeholder="contoh: Seleksi Junior DevOps" value={newTitle} onChange={e => setNewTitle(e.target.value)} />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Deskripsi (opsional)</label>
              <textarea style={{ ...inputStyle, minHeight: '60px', resize: 'vertical' }} placeholder="contoh: Tes kemampuan dasar Docker dan Linux" value={newDesc} onChange={e => setNewDesc(e.target.value)} />
            </div>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.375rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Maks Pelamar (0 = tidak terbatas)</label>
              <input style={inputStyle} type="number" min={0} value={newMaxCandidates} onChange={e => setNewMaxCandidates(Number(e.target.value))} />
            </div>
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.5rem', fontWeight: 600, letterSpacing: '0.02em', textTransform: 'uppercase' }}>Pilih Soal (dari konten terpublikasi Anda):</label>
              <div style={{ maxHeight: '180px', overflowY: 'auto', border: '1px solid var(--border)', borderRadius: '6px', padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {myScenarios.length === 0 ? (
                  <p style={{ color: 'var(--muted)', fontSize: '0.75rem', textAlign: 'center', padding: '1rem' }}>
                    Belum ada modul kuis/lab. Buat dulu di halaman <span style={{ color: 'var(--purple)', cursor: 'pointer' }} onClick={() => navigate('/community/create')}>Komunitas</span>.
                  </p>
                ) : myScenarios.map(s => (
                  <label key={s.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.375rem', borderRadius: '4px', background: selectedScenarios.includes(s.id) ? 'rgba(108,99,255,0.1)' : 'transparent', cursor: 'pointer', fontSize: '0.8125rem' }}>
                    <input type="checkbox" checked={selectedScenarios.includes(s.id)} onChange={() => toggleSelectScenario(s.id)} />
                    <div>
                      <span style={{ fontWeight: 600 }}>{s.title}</span>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--muted)', marginLeft: '0.5rem' }}>{s.type === 'multiple-choice' ? 'Kuis' : 'Lab'} · {s.difficulty}</span>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
              <button className="btn-text" onClick={() => { setShowCreateModal(false); setNewTitle(''); setNewDesc(''); setSelectedScenarios([]) }} disabled={saving}>Batal</button>
              <button className="btn-primary" onClick={handleCreateCampaign} disabled={saving} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>
                {saving ? 'Menyimpan...' : 'Buat Ujian'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
