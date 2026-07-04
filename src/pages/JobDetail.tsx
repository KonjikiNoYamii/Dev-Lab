import { useEffect, useState } from 'react'
import { useParams, Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Building2, MapPin, Clock, Briefcase, CheckCircle, Send, ExternalLink, Users, ShieldCheck, ShieldX } from 'lucide-react'
import { getJobDetail, applyToJob, type JobPosting } from '../api/jobs'
import { showToast } from '../components/Toast'
import { useAuth } from '../api/auth'
import { SkeletonJobDetail } from '../components/Skeleton'

const TYPE_LABELS: Record<string, string> = {
  'full-time': 'Full Time',
  'part-time': 'Part Time',
  'internship': 'Magang',
  'contract': 'Kontrak',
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

function timeAgo(date: string): string {
  const diff = Date.now() - new Date(date).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) return 'Hari ini'
  if (days === 1) return 'Kemarin'
  if (days < 7) return `${days} hari lalu`
  if (days < 30) return `${Math.floor(days / 7)} minggu lalu`
  return `${Math.floor(days / 30)} bulan lalu`
}

export default function JobDetail() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const navigate = useNavigate()
  const [job, setJob] = useState<JobPosting | null>(null)
  const [loading, setLoading] = useState(true)
  const [showApply, setShowApply] = useState(false)
  const [coverLetter, setCoverLetter] = useState('')
  const [applying, setApplying] = useState(false)
  const [applied, setApplied] = useState(false)
  const [skillMatch, setSkillMatch] = useState<{
    total: number; matched: number; matchPercent: number;
    matchedSkills: { slug: string; name: string; level: string; score: number }[];
    missingSkills: { slug: string; name: string }[];
  } | null>(null)
  const [matchLoading, setMatchLoading] = useState(false)

  useEffect(() => {
    if (!id) return
    loadJob()
  }, [id])

  useEffect(() => {
    if (!id || !user || !job) return
    setMatchLoading(true)
    fetch(`/api/jobs/${id}/skill-match`)
      .then(r => r.ok ? r.json() : null)
      .then(data => setSkillMatch(data))
      .catch(() => {})
      .finally(() => setMatchLoading(false))
  }, [id, user, job])

  async function loadJob() {
    setLoading(true)
    try {
      const data = await getJobDetail(id!)
      setJob(data)
    } catch {
      showToast('Lowongan tidak ditemukan', 'error')
      navigate('/jobs')
    } finally {
      setLoading(false)
    }
  }

  async function handleApply() {
    if (!id) return
    setApplying(true)
    try {
      const app = await applyToJob(id, coverLetter)
      setApplied(true)
      setShowApply(false)
      showToast('Lamaran berhasil dikirim!', 'success')
    } catch (e: any) {
      showToast(e.message || 'Gagal melamar', 'error')
    } finally {
      setApplying(false)
    }
  }

  const container: React.CSSProperties = {
    maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem',
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.625rem 0.875rem', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)',
    color: 'var(--fg)', fontSize: '0.8125rem', outline: 'none',
    fontFamily: 'inherit', resize: 'vertical',
  }

  if (loading) return <SkeletonJobDetail />

  if (!job) return null

  return (
    <div style={container}>
      {/* Back */}
      <Link to="/jobs" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginBottom: '1.5rem', color: 'var(--accent)', fontSize: '0.8125rem', textDecoration: 'none' }}>
        <ArrowLeft size={14} />
        Kembali ke daftar lowongan
      </Link>

      {/* Company header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1.5rem' }}>
        <div style={{ width: 56, height: 56, borderRadius: '12px', background: 'var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', flexShrink: 0 }}>
          {job.company.logo ? <img src={job.company.logo} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <Building2 size={24} style={{ color: 'var(--muted)' }} />}
        </div>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <h1 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700 }}>{job.title}</h1>
            {job.company.verified && <CheckCircle size={16} style={{ color: 'var(--accent)' }} />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem', flexWrap: 'wrap' }}>
            <span>{job.company.name}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><MapPin size={12} /> {job.location}</span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}><Clock size={12} /> {timeAgo(job.createdAt)}</span>
          </div>
        </div>
      </div>

      {/* Tags */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        <span style={{ padding: '0.25rem 0.75rem', background: 'var(--accent-bg, rgba(99,102,241,0.1))', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, color: 'var(--accent)' }}>
          {TYPE_LABELS[job.type] || job.type}
        </span>
        {formatSalary(job.salaryMin, job.salaryMax, job.currency) && (
          <span style={{ padding: '0.25rem 0.75rem', background: 'rgba(16,185,129,0.1)', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, color: '#10b981' }}>
            {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
          </span>
        )}
        <span style={{ padding: '0.25rem 0.75rem', background: 'rgba(245,158,11,0.1)', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, color: '#f59e0b' }}>
          {job._count?.applications || 0} pelamar
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 280px', gap: '1.5rem', alignItems: 'start' }}>
        {/* Main content */}
        <div>
          {/* Description */}
          <div style={{ marginBottom: '2rem' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.75rem' }}>Deskripsi Pekerjaan</h2>
            <div style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--fg)', whiteSpace: 'pre-wrap' }}>{job.description}</div>
          </div>

          {/* Requirements */}
          {job.requirements && job.requirements.length > 0 && (
            <div style={{ marginBottom: '2rem' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.75rem' }}>Persyaratan</h2>
              <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.875rem', lineHeight: 1.7 }}>
                {job.requirements.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
            </div>
          )}

          {/* About company */}
          <div>
            <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: '0 0 0.75rem' }}>Tentang Perusahaan</h2>
            <p style={{ fontSize: '0.875rem', lineHeight: 1.7, color: 'var(--fg)', margin: 0 }}>{job.company.description}</p>
            {job.company.website && (
              <a href={job.company.website} target="_blank" rel="noopener noreferrer"
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginTop: '0.5rem', color: 'var(--accent)', fontSize: '0.8125rem' }}>
                <ExternalLink size={12} /> {job.company.website}
              </a>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div>
          <div style={{ padding: '1.25rem', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', position: 'sticky', top: '1rem' }}>
            {applied ? (
              <div style={{ textAlign: 'center' }}>
                <CheckCircle size={32} style={{ color: '#10b981', margin: '0 auto 0.5rem' }} />
                <p style={{ fontWeight: 600, margin: 0 }}>Lamaran Terkirim</p>
                <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', margin: '0.25rem 0 0' }}>Perusahaan akan meninjau lamaran Anda</p>
                <Link to="/profile/applications"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginTop: '0.75rem', padding: '0.5rem 1rem', background: 'var(--accent)', color: '#fff', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none' }}>
                  Lihat Status Lamaran
                </Link>
              </div>
            ) : showApply ? (
              <div>
                <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: '0 0 0.75rem' }}>Kirim Lamaran</h3>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)', marginBottom: '0.375rem' }}>
                  Cover Letter (opsional)
                </label>
                <textarea
                  rows={5}
                  placeholder="Ceritakan mengapa Anda cocok untuk posisi ini..."
                  value={coverLetter}
                  onChange={e => setCoverLetter(e.target.value)}
                  style={inputStyle}
                />
                <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
                  <button onClick={() => setShowApply(false)}
                    style={{ flex: 1, padding: '0.5rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', color: 'var(--fg)', fontSize: '0.8125rem', cursor: 'pointer' }}>
                    Batal
                  </button>
                  <button onClick={handleApply} disabled={applying}
                    style={{ flex: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem', padding: '0.5rem', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.8125rem', fontWeight: 600, cursor: applying ? 'not-allowed' : 'pointer', opacity: applying ? 0.7 : 1 }}>
                    <Send size={14} />
                    {applying ? 'Mengirim...' : 'Kirim'}
                  </button>
                </div>
              </div>
            ) : (
              <>
                {user && !matchLoading && skillMatch && skillMatch.total > 0 && (
                  <div style={{ marginBottom: '1rem', padding: '0.75rem', borderRadius: 'var(--radius-sm, 8px)', border: '1px solid var(--border)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--muted)' }}>Skill Match</span>
                      <span style={{
                        fontSize: '0.8125rem', fontWeight: 700,
                        color: skillMatch.matchPercent >= 66 ? '#10b981' : skillMatch.matchPercent >= 33 ? '#f59e0b' : '#ef4444',
                      }}>
                        {skillMatch.matchPercent}%
                      </span>
                    </div>
                    <div style={{ height: '4px', background: 'var(--border)', borderRadius: '2px', marginBottom: '0.625rem', overflow: 'hidden' }}>
                      <div style={{
                        height: '100%', borderRadius: '2px', transition: 'width 0.3s',
                        background: skillMatch.matchPercent >= 66 ? '#10b981' : skillMatch.matchPercent >= 33 ? '#f59e0b' : '#ef4444',
                        width: `${skillMatch.matchPercent}%`,
                      }} />
                    </div>
                    {skillMatch.matchedSkills.map(s => (
                      <div key={s.slug} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                        <ShieldCheck size={12} color="#10b981" />
                        <span style={{ flex: 1 }}>{s.name}</span>
                        <span style={{ color: 'var(--muted)', fontSize: '0.6875rem', textTransform: 'capitalize' }}>{s.level}</span>
                      </div>
                    ))}
                    {skillMatch.missingSkills.map(s => (
                      <div key={s.slug} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.75rem', marginBottom: '0.25rem' }}>
                        <ShieldX size={12} color="#ef4444" />
                        <span style={{ flex: 1, color: 'var(--muted)' }}>{s.name}</span>
                        <span style={{ color: '#ef4444', fontSize: '0.6875rem' }}>Belum</span>
                      </div>
                    ))}
                  </div>
                )}

                <div style={{ marginBottom: '1rem' }}>
                  <h3 style={{ fontSize: '0.9375rem', fontWeight: 600, margin: '0 0 0.25rem' }}>{job.company.name}</h3>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', margin: 0 }}>
                    {job.company.industry}{job.company.companySize ? ` · ${job.company.companySize}` : ''}
                  </p>
                </div>
                {user ? (
                  <button onClick={() => setShowApply(true)}
                    style={{ width: '100%', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: '0.375rem', padding: '0.625rem', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
                    <Send size={16} />
                    Lamar Sekarang
                  </button>
                ) : (
                  <Link to="/login"
                    style={{ display: 'block', textAlign: 'center', padding: '0.625rem', background: 'var(--accent)', color: '#fff', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.875rem', fontWeight: 600, textDecoration: 'none' }}>
                    Login untuk Melamar
                  </Link>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
