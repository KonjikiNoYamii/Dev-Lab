import { useEffect, useState } from 'react'
import { useAuth } from '../api/auth'
import { showToast } from './Toast'
import { MessageSquare, Reply, Trash2, Send, CornerDownRight } from 'lucide-react'

interface RawReply {
  id: string
  userId: string
  content: string
  createdAt: string
  user: { id: string; name: string }
}

interface RawComment {
  id: string
  userId: string
  content: string
  createdAt: string
  user: { id: string; name: string }
  replies?: RawReply[]
}

interface Comment {
  id: string
  userId: string
  userName: string
  content: string
  createdAt: string
  replies?: Comment[]
}

function normalize(raw: RawComment): Comment {
  return {
    id: raw.id,
    userId: raw.userId,
    userName: raw.user?.name || 'User',
    content: raw.content,
    createdAt: raw.createdAt,
    replies: raw.replies?.map(r => ({ id: r.id, userId: r.userId, userName: r.user?.name || 'User', content: r.content, createdAt: r.createdAt })),
  }
}

export default function Comments({ scenarioId }: { scenarioId: string }) {
  const { user } = useAuth()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const [replyText, setReplyText] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`/api/scenarios/${scenarioId}/comments`)
      .then(r => r.json())
      .then((d: RawComment[]) => setComments(d.map(normalize)))
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [scenarioId])

  async function handleSubmit() {
    if (!newComment.trim()) return
    try {
      const res = await fetch(`/api/scenarios/${scenarioId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: newComment.trim() }),
      })
      const created: RawComment = await res.json()
      setComments(prev => [normalize(created), ...prev])
      setNewComment('')
      showToast('Komentar ditambahkan!', 'success')
    } catch {}
  }

  async function handleReply(parentId: string) {
    if (!replyText.trim()) return
    try {
      const res = await fetch(`/api/scenarios/${scenarioId}/comments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: replyText.trim(), parentId }),
      })
      const created: RawReply = await res.json()
      const reply: Comment = { id: created.id, userId: created.userId, userName: created.user?.name || 'User', content: created.content, createdAt: created.createdAt }
      setComments(prev => prev.map(c => c.id === parentId ? { ...c, replies: [...(c.replies || []), reply] } : c))
      setReplyTo(null)
      setReplyText('')
      showToast('Balasan ditambahkan!', 'success')
    } catch {}
  }

  async function handleDelete(commentId: string) {
    try {
      await fetch(`/api/comments/${commentId}`, { method: 'DELETE' })
      setComments(prev => prev.filter(c => c.id !== commentId).map(c => ({ ...c, replies: c.replies?.filter(r => r.id !== commentId) })))
      showToast('Komentar dihapus', 'info')
    } catch {}
  }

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

  if (loading) return null

  return (
    <div className="comments-section">
      <h3><MessageSquare size={16} /> Komentar ({comments.length})</h3>

      <div className="comments-list">
        {comments.length === 0 ? (
          <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', textAlign: 'center', padding: '1rem' }}>
            Belum ada komentar. Jadilah yang pertama!
          </p>
        ) : (
          comments.map(c => (
            <div key={c.id} className="comment-item">
              <div className="comment-avatar">{c.userName[0]}</div>
              <div className="comment-body">
                <div className="comment-header">
                  <span className="comment-name">{c.userName}</span>
                  <span className="comment-time">{timeAgo(c.createdAt)}</span>
                </div>
                <div className="comment-content">{c.content}</div>
                <div className="comment-actions">
                  <button className="comment-action-btn" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>
                    <Reply size={12} /> Balas
                  </button>
                  {user?.id === c.userId && (
                    <button className="comment-action-btn danger" onClick={() => handleDelete(c.id)}><Trash2 size={12} /> Hapus</button>
                  )}
                </div>

                {replyTo === c.id && (
                  <div className="comment-reply-form">
                    <CornerDownRight size={14} style={{ flexShrink: 0, color: 'var(--muted)', marginTop: '0.25rem' }} />
                    <div style={{ flex: 1 }}>
                      <textarea
                        className="comment-textarea"
                        placeholder={`Balas ${c.userName}...`}
                        value={replyText}
                        onChange={e => setReplyText(e.target.value)}
                        rows={1}
                        autoFocus
                      />
                      <div style={{ display: 'flex', gap: '0.375rem', marginTop: '0.375rem' }}>
                        <button className="comment-submit-btn" style={{ padding: '0.25rem 0.625rem', fontSize: '0.75rem' }} disabled={!replyText.trim()} onClick={() => handleReply(c.id)}>
                          <Send size={12} /> Kirim
                        </button>
                        <button className="comment-action-btn" onClick={() => { setReplyTo(null); setReplyText('') }} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                          Batal
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {c.replies && c.replies.length > 0 && (
                  <div className="comment-replies">
                    {c.replies.map(r => (
                      <div key={r.id} className="comment-reply-item">
                        <div className="comment-reply-avatar">{r.userName[0]}</div>
                        <div className="comment-body">
                          <div className="comment-header">
                            <span className="comment-name">{r.userName}</span>
                            <span className="comment-time">{timeAgo(r.createdAt)}</span>
                          </div>
                          <div className="comment-content">{r.content}</div>
                          <div className="comment-actions">
                            {user?.id === r.userId && (
                              <button className="comment-action-btn danger" onClick={() => handleDelete(r.id)}><Trash2 size={12} /> Hapus</button>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <div className="comment-form">
        <textarea
          id="comment-textarea"
          className="comment-textarea"
          placeholder="Tulis komentar..."
          value={newComment}
          onChange={e => setNewComment(e.target.value)}
          rows={2}
        />
        <button className="comment-submit-btn" disabled={!newComment.trim()} onClick={handleSubmit}>
          <Send size={14} />
        </button>
      </div>
    </div>
  )
}
