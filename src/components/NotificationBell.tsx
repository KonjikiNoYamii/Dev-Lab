import { useEffect, useRef, useState } from 'react'
import { Bell, CheckCheck, ExternalLink } from 'lucide-react'
import { getCompanyNotifications, markCompanyNotificationRead, markAllCompanyNotificationsRead, type Notification } from '../api/company'
import { useNavigate } from 'react-router-dom'

const POLL_INTERVAL = 15000

export function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [notifications, setNotifications] = useState<Notification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const panelRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  const fetch = async () => {
    try {
      const data = await getCompanyNotifications()
      setNotifications(data.notifications)
      setUnreadCount(data.unreadCount)
    } catch {}
  }

  useEffect(() => {
    fetch()
    const interval = setInterval(fetch, POLL_INTERVAL)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  const handleMarkRead = async (id: string) => {
    await markCompanyNotificationRead(id)
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n))
    setUnreadCount(prev => Math.max(0, prev - 1))
  }

  const handleMarkAllRead = async () => {
    await markAllCompanyNotificationsRead()
    setNotifications(prev => prev.map(n => ({ ...n, read: true })))
    setUnreadCount(0)
  }

  const handleClick = (n: Notification) => {
    setOpen(false)
    if (n.link) navigate(n.link)
  }

  return (
    <div ref={panelRef} style={{ position: 'relative', display: 'inline-block' }}>
      <button
        onClick={() => { setOpen(!open); if (!open) fetch() }}
        className="btn-text"
        style={{ position: 'relative', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
        title="Notifikasi"
      >
        <Bell size={16} />
        {unreadCount > 0 && (
          <span style={{
            position: 'absolute', top: '-4px', right: '-6px',
            background: 'var(--red, #ef4444)', color: '#fff',
            fontSize: '0.625rem', fontWeight: 700,
            width: '16px', height: '16px',
            borderRadius: '50%', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
          }}>
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: '100%', right: 0, marginTop: '0.5rem',
          width: '360px', maxHeight: '480px',
          background: 'var(--card-bg, #1a1a2e)', borderRadius: '12px',
          border: '1px solid var(--border, #2d2d44)',
          boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
          zIndex: 1000, overflow: 'hidden',
          display: 'flex', flexDirection: 'column',
        }}>
          <div style={{
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            padding: '0.75rem 1rem', borderBottom: '1px solid var(--border, #2d2d44)',
          }}>
            <span style={{ fontWeight: 700, fontSize: '0.875rem' }}>Notifikasi</span>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllRead}
                className="btn-text"
                style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
              >
                <CheckCheck size={14} /> Baca Semua
              </button>
            )}
          </div>

          <div style={{ overflowY: 'auto', flex: 1 }}>
            {notifications.length === 0 && (
              <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted, #888)', fontSize: '0.8125rem' }}>
                Belum ada notifikasi
              </div>
            )}

            {notifications.map(n => (
              <div
                key={n.id}
                onClick={() => handleClick(n)}
                style={{
                  padding: '0.75rem 1rem', cursor: 'pointer',
                  borderBottom: '1px solid var(--border, #2d2d44)',
                  background: n.read ? 'transparent' : 'rgba(59,130,246,0.06)',
                  transition: 'background 0.15s',
                }}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--hover-bg, rgba(255,255,255,0.04))'}
                onMouseLeave={e => e.currentTarget.style.background = n.read ? 'transparent' : 'rgba(59,130,246,0.06)'}
              >
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.8125rem', marginBottom: '0.125rem' }}>
                      {n.title}
                      {!n.read && <span style={{ display: 'inline-block', width: '6px', height: '6px', borderRadius: '50%', background: 'var(--blue-bright, #3b82f6)', marginLeft: '0.375rem', verticalAlign: 'middle' }} />}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--muted, #888)', lineHeight: 1.4 }}>{n.body}</div>
                    <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.375rem' }}>
                      <span style={{ fontSize: '0.6875rem', color: 'var(--muted2, #666)' }}>
                        {formatTimeAgo(n.createdAt)}
                      </span>
                      {n.link && <ExternalLink size={10} style={{ color: 'var(--muted2, #666)' }} />}
                    </div>
                  </div>
                  {!n.read && (
                    <button
                      onClick={e => { e.stopPropagation(); handleMarkRead(n.id) }}
                      className="btn-text"
                      style={{ fontSize: '0.6875rem', whiteSpace: 'nowrap', padding: '0.125rem 0.375rem' }}
                      title="Tandai sudah dibaca"
                    >
                      <CheckCheck size={12} />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function formatTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime()
  const mins = Math.floor(diff / 60000)
  if (mins < 1) return 'Baru saja'
  if (mins < 60) return `${mins}m yang lalu`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}j yang lalu`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}h yang lalu`
  return new Date(dateStr).toLocaleDateString('id-ID')
}
