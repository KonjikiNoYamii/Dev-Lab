import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { getExamCampaignDetail, enrollInCampaign, type ExamCampaignDetail } from '../api/exam'
import { showToast } from '../components/Toast'
import { useAuth } from '../api/auth'
import { Briefcase, ArrowLeft, Play, ShieldAlert, Award, FileText } from 'lucide-react'

export default function ExamRegister() {
  const { token } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  
  const [campaign, setCampaign] = useState<ExamCampaignDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [enrolling, setEnrolling] = useState(false)

  useEffect(() => {
    if (token) {
      getExamCampaignDetail(token)
        .then(setCampaign)
        .catch(() => {
          showToast('Ujian tidak ditemukan atau link salah', 'error')
          navigate('/dashboard')
        })
        .finally(() => setLoading(false))
    }
  }, [token, navigate])

  async function handleEnroll() {
    if (!token) return
    if (!user) {
      showToast('Silakan login terlebih dahulu untuk memulai ujian', 'info')
      navigate(`/login?redirect=/exam/join/${token}`)
      return
    }

    setEnrolling(true)
    try {
      const res = await enrollInCampaign(token)
      if (res.success) {
        showToast('Berhasil terdaftar, ujian dimulai!', 'success')
        navigate(`/exam/session/${res.candidateId}`)
      }
    } catch {
      showToast('Gagal memulai ujian', 'error')
    } finally {
      setEnrolling(false)
    }
  }

  if (loading || authLoading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  if (!campaign) return null

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={14} /> Batal
          </button>
        </div>
        <div className="app-header-right">
          <span className="header-xp"><Briefcase size={14} /> Seleksi Ujian Pelamar</span>
        </div>
      </header>

      <div className="container narrow" style={{ paddingTop: '2rem', paddingBottom: '4rem' }}>
        <div className="onboarding-card" style={{
          padding: '2.5rem',
          background: 'var(--surface-dark, #13131e)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-lg, 12px)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
        }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
            <div style={{
              width: '64px', height: '64px', borderRadius: '50%',
              background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(139,92,246,0.15))',
              border: '1px solid rgba(139,92,246,0.3)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              margin: '0 auto 1rem',
            }}>
              <Briefcase size={28} color="var(--purple)" />
            </div>
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, margin: '0 0 0.5rem' }}>{campaign.title}</h1>
            <p className="subtitle" style={{ fontSize: '0.875rem' }}>
              Diselenggarakan oleh: <strong style={{ color: 'var(--fg)' }}>{campaign.creator.name}</strong> ({campaign.creator.email})
            </p>
          </div>

          {/* Rules & Warnings */}
          <div style={{
            background: 'rgba(239,68,68,0.06)',
            border: '1px solid rgba(239,68,68,0.2)',
            borderRadius: '8px',
            padding: '1rem',
            marginBottom: '2rem',
          }}>
            <h4 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 0.5rem', fontSize: '0.875rem', color: 'var(--red)', fontWeight: 700 }}>
              <ShieldAlert size={16} /> Aturan Keamanan Penting (Anti-Cheat)
            </h4>
            <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.75rem', color: 'var(--muted)', lineHeight: 1.6 }}>
              <li>Sistem memantau dan mencatat perpindahan fokus layar/tab browser Anda. **Membuka Google, berpindah tab, atau me-minimize window browser akan dicatat sebagai pelanggaran anti-cheat.**</li>
              <li>Seluruh riwayat pengetikan perintah terminal dan jawaban kuis akan direkam untuk validasi integritas oleh tim penilai.</li>
              <li>Pastikan koneksi internet Anda stabil sebelum mengklik tombol mulai.</li>
            </ul>
          </div>

          {/* Scenarios List */}
          <div style={{ marginBottom: '2.5rem' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, margin: '0 0 1rem' }}>Materi yang Akan Diujikan ({campaign.scenarios.length} Modul)</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {campaign.scenarios.map((scen, idx) => (
                <div key={scen.id} style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.875rem 1rem',
                  borderRadius: '6px',
                  background: 'var(--surface-light, #1d1d2b)',
                  border: '1px solid var(--border)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{
                      width: '24px', height: '24px', borderRadius: '50%',
                      background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.75rem', fontWeight: 700, color: 'var(--muted)',
                    }}>{idx + 1}</div>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 600 }}>{scen.title}</div>
                      <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Tingkat: {scen.difficulty}</div>
                    </div>
                  </div>

                  <span className="header-level" style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem', background: 'rgba(255,255,255,0.05)', borderRadius: '4px' }}>
                    {scen.type === 'multiple-choice' ? <FileText size={12} /> : <Award size={12} />} {scen.type === 'multiple-choice' ? 'Kuis' : 'Lab'}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Action */}
          <button 
            className="btn-primary" 
            onClick={handleEnroll} 
            disabled={enrolling || !campaign.active} 
            style={{ width: '100%', padding: '0.875rem', fontSize: '0.9375rem', fontWeight: 700 }}
          >
            <Play size={16} /> {enrolling ? 'Mempersiapkan Ujian...' : 'Mulai Ujian Sekarang'}
          </button>
        </div>
      </div>
    </div>
  )
}
