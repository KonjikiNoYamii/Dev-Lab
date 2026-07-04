import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, MapPin, Clock, Building2, Search, Filter, ChevronDown, ExternalLink, CheckCircle, X, ArrowLeft, BookOpen, AlertCircle } from 'lucide-react'
import { getJobs, type JobPosting } from '../api/jobs'
import { showToast } from '../components/Toast'
import { useAuth } from '../api/auth'
import { EmptyState } from '../components/EmptyState'
import { SkeletonCard } from '../components/Skeleton'

const JOB_TYPES = ['full-time', 'part-time', 'internship', 'contract']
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

export default function Jobs() {
  const { user } = useAuth()
  const [jobs, setJobs] = useState<JobPosting[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [trackFilter, setTrackFilter] = useState('')
  const [tracks, setTracks] = useState<{ slug: string; name: string }[]>([])
  const [showFilters, setShowFilters] = useState(false)
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })

  async function load(page = 1) {
    setLoading(true)
    try {
      const data = await getJobs({ q: search || undefined, type: typeFilter || undefined, track: trackFilter || undefined, page, limit: 20 })
      setJobs(data.results)
      setPagination(data.pagination)
    } catch (e: any) {
      showToast(e.message || 'Gagal memuat lowongan', 'error')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  useEffect(() => {
    fetch('/api/tracks').then(r => r.ok ? r.json() : []).then(setTracks).catch(() => {})
  }, [])

  function handleSearch() {
    load(1)
  }

  const container: React.CSSProperties = {
    maxWidth: '960px', margin: '0 auto', padding: '2rem 1.5rem',
  }

  const inputStyle: React.CSSProperties = {
    width: '100%', padding: '0.625rem 0.875rem', background: 'var(--bg)',
    border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)',
    color: 'var(--fg)', fontSize: '0.8125rem', outline: 'none',
  }

  return (
    <div style={container}>
      {/* Back */}
      <Link to="/dashboard" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginBottom: '1rem', color: 'var(--accent)', fontSize: '0.8125rem', textDecoration: 'none' }}>
        <ArrowLeft size={14} />
        Kembali ke Dashboard
      </Link>

      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: 0 }}>Lowongan Kerja</h1>
          <p style={{ margin: '0.25rem 0 0', fontSize: '0.8125rem', color: 'var(--muted)' }}>
            Temukan pekerjaan yang sesuai dengan skill Anda
          </p>
        </div>
        {user && (
          <Link to="/profile/applications"
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.5rem 1rem', background: 'var(--accent)', color: '#fff', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none' }}>
            <ExternalLink size={14} />
            Lamaran Saya
          </Link>
        )}
      </div>

      {/* Search & Filter */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 200, position: 'relative' }}>
          <Search size={16} style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
          <input
            placeholder="Cari lowongan..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            style={{ ...inputStyle, paddingLeft: '2.25rem' }}
          />
        </div>
        <button onClick={() => setShowFilters(!showFilters)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.5rem 1rem', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', color: 'var(--fg)', fontSize: '0.8125rem', cursor: 'pointer' }}>
          <Filter size={14} />
          Filter
          <ChevronDown size={14} style={{ transform: showFilters ? 'rotate(180deg)' : '', transition: 'transform 0.2s' }} />
        </button>
        <button onClick={() => handleSearch()}
          style={{ padding: '0.5rem 1.25rem', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}>
          Cari
        </button>
      </div>

      {/* Filter panel */}
      {showFilters && (
        <div style={{ padding: '1rem', marginBottom: '1rem', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)' }}>
          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem', color: 'var(--muted)' }}>Tipe</label>
              <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}
                style={{ ...inputStyle, width: 160 }}>
                <option value="">Semua tipe</option>
                {JOB_TYPES.map(t => <option key={t} value={t}>{TYPE_LABELS[t]}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, marginBottom: '0.25rem', color: 'var(--muted)' }}>Track</label>
              <select value={trackFilter} onChange={e => setTrackFilter(e.target.value)}
                style={{ ...inputStyle, width: 160 }}>
                <option value="">Semua track</option>
                {tracks.map(t => <option key={t.slug} value={t.slug}>{t.name}</option>)}
              </select>
            </div>
            {(search || typeFilter || trackFilter) && (
              <button onClick={() => { setSearch(''); setTypeFilter(''); setTrackFilter(''); load(1) }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem', padding: '0.5rem 0.75rem', background: 'transparent', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', color: 'var(--muted)', fontSize: '0.75rem', cursor: 'pointer' }}>
                <X size={12} />
                Reset filter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Job list */}
      {loading ? (
        <div style={{ padding: '0.5rem 0' }}>
          <SkeletonCard count={5} />
        </div>
      ) : jobs.length === 0 ? (
        <EmptyState
          icon={<Building2 size={40} />}
          title="Belum ada lowongan"
          description={search || typeFilter || trackFilter ? 'Coba ubah filter atau kata kunci pencarian Anda' : 'Belum ada lowongan yang tersedia saat ini'}
          action={
            (search || typeFilter || trackFilter) ? (
              <button onClick={() => { setSearch(''); setTypeFilter(''); setTrackFilter(''); load(1) }}
                style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.5rem 1.25rem', background: 'var(--accent)', color: '#fff', border: 'none', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.8125rem', fontWeight: 600, cursor: 'pointer' }}>
                <X size={14} /> Reset Filter
              </button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {jobs.map(job => (
              <Link to={`/jobs/${job.id}`} key={job.id}
                style={{ display: 'block', padding: '1rem 1.25rem', background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm, 8px)', textDecoration: 'none', color: 'inherit', transition: 'all 0.2s' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                      <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 600 }}>{job.title}</h3>
                      {job.company.verified && <CheckCircle size={14} style={{ color: 'var(--accent)', flexShrink: 0 }} />}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Building2 size={12} /> {job.company.name}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <MapPin size={12} /> {job.location}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={12} /> {timeAgo(job.createdAt)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', gap: '0.375rem', flexWrap: 'wrap' }}>
                      <span style={{ padding: '0.125rem 0.5rem', background: 'var(--accent-bg, rgba(99,102,241,0.1))', borderRadius: '999px', fontSize: '0.6875rem', fontWeight: 600, color: 'var(--accent)' }}>
                        {TYPE_LABELS[job.type] || job.type}
                      </span>
                      {formatSalary(job.salaryMin, job.salaryMax, job.currency) && (
                        <span style={{ padding: '0.125rem 0.5rem', background: 'rgba(16,185,129,0.1)', borderRadius: '999px', fontSize: '0.6875rem', fontWeight: 600, color: '#10b981' }}>
                          {formatSalary(job.salaryMin, job.salaryMax, job.currency)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--muted)', whiteSpace: 'nowrap', textAlign: 'right' }}>
                    {job._count && <span>{job._count.applications} pelamar</span>}
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '1.5rem' }}>
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map(p => (
                <button key={p} onClick={() => load(p)}
                  style={{
                    padding: '0.375rem 0.75rem', borderRadius: 'var(--radius-sm, 6px)',
                    border: `1px solid ${p === pagination.page ? 'var(--accent)' : 'var(--border)'}`,
                    background: p === pagination.page ? 'var(--accent)' : 'var(--bg)',
                    color: p === pagination.page ? '#fff' : 'var(--fg)',
                    fontSize: '0.8125rem', cursor: 'pointer',
                  }}>
                  {p}
                </button>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
