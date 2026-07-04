import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Briefcase, Building2, Clock, ArrowLeft, CheckCircle, XCircle, Eye, Star, Send, AlertCircle } from 'lucide-react'
import { getMyApplications, type JobApplication } from '../api/jobs'
import { showToast } from '../components/Toast'
import { EmptyState } from '../components/EmptyState'
import { SkeletonList } from '../components/Skeleton'

const STATUS_MAP: Record<string, { label: string; color: string; icon: any }> = {
  pending: { label: 'Menunggu', color: '#f59e0b', icon: Clock },
  reviewed: { label: 'Ditinjau', color: '#3b82f6', icon: Eye },
  shortlisted: { label: 'Kandidat', color: '#8b5cf6', icon: Star },
  rejected: { label: 'Ditolak', color: '#ef4444', icon: XCircle },
  accepted: { label: 'Diterima', color: '#10b981', icon: CheckCircle },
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

export default function MyApplications() {
  const [applications, setApplications] = useState<JobApplication[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const data = await getMyApplications()
      setApplications(data.results)
    } catch {
      showToast('Gagal memuat lamaran', 'error')
    } finally {
      setLoading(false)
    }
  }

  const container: React.CSSProperties = {
    maxWidth: '800px', margin: '0 auto', padding: '2rem 1.5rem',
  }

  return (
    <div style={container}>
      <Link to="/jobs" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', marginBottom: '1.5rem', color: 'var(--accent)', fontSize: '0.8125rem', textDecoration: 'none' }}>
        <ArrowLeft size={14} />
        Kembali ke lowongan
      </Link>

      <h1 style={{ fontSize: '1.25rem', fontWeight: 700, margin: '0 0 0.25rem' }}>Lamaran Saya</h1>
      <p style={{ margin: '0 0 1.5rem', fontSize: '0.8125rem', color: 'var(--muted)' }}>
        Pantau status lamaran kerja Anda
      </p>

      {loading ? (
        <div style={{ padding: '0.5rem 0' }}>
          <SkeletonList count={5} />
        </div>
      ) : applications.length === 0 ? (
        <EmptyState
          icon={<Send size={40} />}
          title="Belum ada lamaran"
          description="Anda belum melamar ke lowongan apapun. Jelajahi lowongan yang tersedia!"
          action={
            <Link to="/jobs"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.375rem', padding: '0.5rem 1.25rem', background: 'var(--accent)', color: '#fff', borderRadius: 'var(--radius-sm, 8px)', fontSize: '0.8125rem', fontWeight: 600, textDecoration: 'none' }}>
              <Briefcase size={14} /> Cari Lowongan
            </Link>
          }
        />
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          {applications.map(app => {
            const status = STATUS_MAP[app.status] || STATUS_MAP.pending
            const StatusIcon = status.icon
            return (
              <div key={app.id} style={{
                padding: '1rem 1.25rem', background: 'var(--bg)', border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm, 8px)',
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
                  <div style={{ flex: 1 }}>
                    <Link to={`/jobs/${app.jobPostingId}`}
                      style={{ fontSize: '0.9375rem', fontWeight: 600, color: 'var(--fg)', textDecoration: 'none' }}>
                      {app.jobPosting?.title || 'Lowongan'}
                    </Link>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.8125rem', color: 'var(--muted)', marginTop: '0.25rem', flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Building2 size={12} /> {app.jobPosting?.company?.name || 'Perusahaan'}
                      </span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={12} /> {timeAgo(app.createdAt)}
                      </span>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                    <StatusIcon size={14} style={{ color: status.color }} />
                    <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: status.color }}>{status.label}</span>
                  </div>
                </div>
                {app.message && (
                  <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', margin: '0.5rem 0 0', padding: '0.5rem 0.75rem', background: 'var(--accent-bg, rgba(99,102,241,0.05))', borderRadius: 'var(--radius-sm, 6px)' }}>
                    {app.message}
                  </p>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
