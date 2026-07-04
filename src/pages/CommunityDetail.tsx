import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import { Zap, ArrowLeft, Sun, Moon, BookOpen, Terminal, FileQuestion, Award, Globe, Eye, Heart, Edit, Trash2, Loader2, Clock, User, Send, Bot, MessageCircle, Play, CheckCircle, Mail, UserPlus } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useAuth, api } from '../api/auth'
import { getCommunityDetail, likeCommunity, deleteCommunity, evaluateCommunity, createCommunityComment, getMyAssignments, startAssignment, assignScenarioToUser, resetAssignment, type CommunityScenario, type CommunityComment } from '../api/community'
import { showToast } from '../components/Toast'
import { marked } from 'marked'
import CommunityLabRunner from '../components/CommunityLabRunner'
import CommunityQuizPlayer from '../components/CommunityQuizPlayer'

const typeLabels: Record<string, string> = {
  lesson: 'Materi', 'terminal-lab': 'Lab', 'lesson-lab': 'Materi + Lab', 'multiple-choice': 'Kuis', exam: 'Ujian Akhir',
}
const difficultyLabels: Record<string, string> = {
  beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan',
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

export default function CommunityDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { theme, toggle: toggleTheme } = useTheme()
  const { user } = useAuth()

  const [scenario, setScenario] = useState<CommunityScenario | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [liked, setLiked] = useState(false)
  const [likeCount, setLikeCount] = useState(0)

  // Play mode
  const [assignmentId, setAssignmentId] = useState<string | null>(null)
  const [playMode, setPlayMode] = useState<'idle' | 'starting' | 'playing' | 'completed'>('idle')
  const [searchParams] = useSearchParams()
  const [playScore, setPlayScore] = useState(0)
  const [quizResults, setQuizResults] = useState<any[] | null>(null)
  const [userAssignment, setUserAssignment] = useState<any | null>(null)

  // Assign to user
  const [assignEmail, setAssignEmail] = useState('')
  const [assigning, setAssigning] = useState(false)
  const [userSuggestions, setUserSuggestions] = useState<Array<{ id: string; name: string; email: string; avatar: string }>>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [searchingUsers, setSearchingUsers] = useState(false)
  const assignSearchRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (assignSearchRef.current && !assignSearchRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  // Debounced user search
  useEffect(() => {
    if (!assignEmail.trim()) { setUserSuggestions([]); setShowSuggestions(false); return }
    const timer = setTimeout(async () => {
      setSearchingUsers(true)
      try {
        const users = await api('/api/auth/search?q=' + encodeURIComponent(assignEmail.trim()))
        setUserSuggestions(users.slice(0, 5))
        setShowSuggestions(users.length > 0)
      } catch { setUserSuggestions([]) }
      setSearchingUsers(false)
    }, 300)
    return () => clearTimeout(timer)
  }, [assignEmail])

  // Comments
  const [comments, setComments] = useState<CommunityComment[]>([])
  const [commentText, setCommentText] = useState('')
  const [replyTo, setReplyTo] = useState<string | null>(null)
  const commentInput = useRef<HTMLInputElement>(null)

  // AI
  const [evaluating, setEvaluating] = useState(false)
  const [aiFeedback, setAiFeedback] = useState<string | null>(null)

  const fetchDetail = () => {
    if (!id) return
    setLoading(true)
    getCommunityDetail(id)
      .then(s => {
        setScenario(s as unknown as CommunityScenario)
        setLiked((s as any).likedByMe ?? false)
        setLikeCount(s.likeCount)
        setComments((s as any).comments || [])
      })
      .catch(() => setError('Konten tidak ditemukan'))
      .finally(() => setLoading(false))

    getMyAssignments()
      .then(res => {
        const asmt = res.assignments.find((a: any) => a.scenarioId === id)
        if (asmt) {
          setUserAssignment(asmt)
        }
      })
      .catch(() => {})
  }

  useEffect(() => {
    fetchDetail()
    if (searchParams.get('preview') === '1') {
      setPlayMode('starting')
    }
  }, [id])

  useEffect(() => {
    if (playMode === 'starting' && scenario && user) {
      handleStartTest()
    }
  }, [playMode, scenario, user])

  async function handleLike() {
    if (!id) return
    try {
      const res = await likeCommunity(id)
      setLiked(res.liked)
      setLikeCount(res.likeCount)
    } catch { showToast('Gagal', 'error') }
  }

  async function handleDelete() {
    if (!id || !confirm('Hapus konten ini?')) return
    try {
      await deleteCommunity(id)
      showToast('Konten dihapus', 'success')
      navigate('/community')
    } catch { showToast('Gagal menghapus', 'error') }
  }

  async function handleEvaluate() {
    if (!id) return
    setEvaluating(true)
    setAiFeedback(null)
    try {
      const res = await evaluateCommunity(id)
      setAiFeedback(res.feedback)
      setScenario(prev => prev ? { ...prev, aiScore: res.aiScore, aiEvaluated: true } : prev)
      showToast(`Skor AI: ${res.aiScore} XP`, 'success')
    } catch { showToast('Gagal evaluasi', 'error') }
    finally { setEvaluating(false) }
  }

  async function handleAssignUser(u: { id: string; name: string; email: string }) {
    setAssigning(true)
    try {
      if (user && u.id === user.id) { showToast('Tidak bisa menugaskan ke diri sendiri', 'error'); return }
      await assignScenarioToUser(scenario.id, u.id)
      showToast(`Berhasil menugaskan ke ${u.name || u.email}!`, 'success')
      setAssignEmail('')
      setUserSuggestions([])
      setShowSuggestions(false)
    } catch { showToast('Gagal menugaskan skenario', 'error') }
    finally { setAssigning(false) }
  }

  async function handleStartTest() {
    if (!id || !user) return
    setPlayMode('starting')
    try {
      const existing = await getMyAssignments()
      let asmt: any = existing.assignments.find(a => a.scenarioId === id)
      
      // If completed, click to restart/reset assignment
      if (asmt && (asmt.status === 'completed' || asmt.status === 'reviewed')) {
        await resetAssignment(asmt.id)
        asmt = null
      }
      if (!asmt) {
        asmt = await assignScenarioToUser(id, user.id)
      }
      if (asmt.status === 'pending') {
        await startAssignment(asmt.id)
      }
      setAssignmentId(asmt.id)
      setUserAssignment(asmt)
      setPlayMode('playing')
    } catch (e: any) {
      showToast(e.message || 'Gagal memulai', 'error')
      setPlayMode('idle')
    }
  }

  function handleLabComplete(score: number) {
    setPlayScore(score)
    setPlayMode('completed')
    showToast(`Lab selesai! Skor: ${score}%`, 'success')
    fetchDetail()
  }

  function handleQuizComplete(score: number, results: any[]) {
    setPlayScore(score)
    setQuizResults(results)
    setPlayMode('completed')
    showToast(`Kuis selesai! Skor: ${score}%`, 'success')
    fetchDetail()
  }

  function handleComment(e: React.FormEvent) {
    e.preventDefault()
    if (!id || !commentText.trim()) return
    createCommunityComment(id, commentText.trim(), replyTo || undefined)
      .then(c => {
        setCommentText('')
        setReplyTo(null)
        if (replyTo) {
          setComments(prev => prev.map(cmt =>
            cmt.id === replyTo
              ? { ...cmt, replies: [...(cmt.replies || []), c] }
              : cmt
          ))
        } else {
          setComments(prev => [c, ...prev])
        }
      })
      .catch(() => showToast('Gagal memberi komentar', 'error'))
  }

  const isOwner = user && scenario && user.id === scenario.userId
  const isPlayable = scenario && (scenario.type === 'terminal-lab' || scenario.type === 'lesson-lab' || scenario.type === 'multiple-choice' || scenario.type === 'exam')
  const config = scenario ? tryParse(scenario.config) : null
  const steps: any[] = Array.isArray(config?.steps) ? (config?.steps as any[]) : []
  const questions: any[] = Array.isArray(config?.questions) ? (config?.questions as any[]) : []

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-state" style={{ marginTop: '4rem' }}>
          <Loader2 size={40} className="spinner" />
          <p>Memuat konten...</p>
        </div>
      </div>
    )
  }

  if (error || !scenario) {
    return (
      <div className="page-content">
        <div className="container" style={{ textAlign: 'center', marginTop: '4rem' }}>
          <FileQuestion size={48} color="var(--muted)" />
          <h2 style={{ marginTop: '1rem' }}>{error || 'Konten tidak ditemukan'}</h2>
          <button className="btn-primary" onClick={() => navigate('/community')} style={{ width: 'auto', marginTop: '1rem' }}>
            Kembali ke Community
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
        <div className="app-header-right">
          <button className="btn-text" onClick={() => navigate('/community')}><ArrowLeft size={14} /> Community</button>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <div className="container" style={{ maxWidth: playMode === 'playing' ? '100%' : '800px', padding: playMode === 'playing' ? '0' : undefined }}>
        {/* ── HEADER (hide during play mode) ── */}
        {playMode !== 'playing' && (
          <div className="community-detail-header">
            <div className="community-detail-badges">
              <span className="scenario-badge lab">
                {scenario.type === 'lesson' ? <BookOpen size={12} /> : scenario.type === 'multiple-choice' ? <FileQuestion size={12} /> : scenario.type === 'exam' ? <Award size={12} /> : <Terminal size={12} />}
                {typeLabels[scenario.type] || scenario.type}
              </span>
              <span className={`difficulty-badge ${scenario.difficulty}`}>{difficultyLabels[scenario.difficulty] || scenario.difficulty}</span>
              <span className="scenario-badge lesson" style={{ background: 'var(--surface-2)' }}>
                <Globe size={12} /> {scenario.language === 'en' ? 'English' : 'Indonesia'}
              </span>
              {scenario.visibility === 'private' && (
                <span className="scenario-badge" style={{ background: 'var(--orange)', color: '#fff' }}>Private</span>
              )}
            </div>
            <h1>{scenario.title}</h1>
            <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>{scenario.desc}</p>
            <div className="community-detail-meta">
              <span className="community-card-author" onClick={() => navigate(`/profile/${scenario.userId}`)}>
                <User size={14} /> {scenario.user.name}
              </span>
              <span><Eye size={14} /> {scenario.viewCount}</span>
              <span className={`community-like-btn ${liked ? 'liked' : ''}`} onClick={handleLike}>
                {liked ? <Heart size={14} color="var(--red)" fill="var(--red)" /> : <Heart size={14} />} {likeCount}
              </span>
              <span><Clock size={14} /> {new Date(scenario.createdAt).toLocaleDateString('id-ID')}</span>
              {scenario.aiEvaluated && <span><Bot size={14} /> {scenario.aiScore} XP</span>}
            </div>

            {/* Owner actions */}
            {isOwner && (
              <div className="community-detail-owner-actions">
                <button className="btn-text" onClick={() => navigate(`/community/${scenario.id}/edit`)}>
                  <Edit size={14} /> Edit
                </button>
                <button className="btn-text" onClick={() => navigate(`/community/${scenario.id}/submissions`)}>
                  <FileQuestion size={14} /> Submissions
                </button>
                <button className="btn-text" onClick={handleDelete} style={{ color: 'var(--red)' }}>
                  <Trash2 size={14} /> Hapus
                </button>
              </div>
            )}

            {/* AI feedback */}
            {aiFeedback && (
              <div className="ai-feedback-card">
                <Bot size={16} color="var(--purple)" />
                <div className="ai-feedback-text">{aiFeedback}</div>
              </div>
            )}

            {/* Assign to user (owner only) */}
            {isOwner && (
              <div style={{
                marginTop: '1.5rem',
                padding: '1.25rem',
                background: 'linear-gradient(135deg, var(--card) 0%, rgba(59, 130, 246, 0.02) 100%)',
                border: '1px solid rgba(59, 130, 246, 0.15)',
                borderRadius: 'var(--radius, 12px)',
                boxShadow: '0 8px 32px rgba(0, 0, 0, 0.2)',
                position: 'relative',
                overflow: 'hidden'
              }}>
                <div style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  width: '3px',
                  height: '100%',
                  background: 'linear-gradient(to bottom, var(--blue), var(--purple))'
                }} />
                
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <UserPlus size={16} color="var(--blue-bright)" />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--fg)' }}>Tugaskan Skenario</span>
                  </div>
                  <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: 0 }}>
                    Berikan akses pengerjaan langsung ke user terpilih dengan memasukkan alamat email mereka.
                  </p>
                </div>

                <div ref={assignSearchRef} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: '420px' }}>
                    <Mail size={15} style={{ position: 'absolute', left: '0.875rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--muted)' }} />
                    <input
                      style={{
                        width: '100%',
                        padding: '0.625rem 0.875rem 0.625rem 2.5rem',
                        background: 'var(--bg)',
                        border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm, 8px)',
                        color: 'var(--fg)',
                        fontSize: '0.8125rem',
                        outline: 'none',
                        transition: 'all 0.2s',
                      }}
                      placeholder="Cari user berdasarkan nama atau email..."
                      value={assignEmail}
                      onChange={e => { setAssignEmail(e.target.value); if (!e.target.value.trim()) setShowSuggestions(false) }}
                      onFocus={() => { if (userSuggestions.length > 0) setShowSuggestions(true) }}
                      onKeyDown={e => {
                        if (e.key === 'Enter' && assignEmail.trim() && userSuggestions.length > 0) {
                          const u = userSuggestions[0]
                          if (user && u.id === user.id) { showToast('Tidak bisa menugaskan ke diri sendiri', 'error'); return }
                          handleAssignUser(u)
                        }
                      }}
                    />
                    {showSuggestions && userSuggestions.length > 0 && (
                      <div style={{
                        position: 'absolute', top: '100%', left: 0, right: 0, zIndex: 50,
                        marginTop: '0.25rem', background: 'var(--surface)', border: '1px solid var(--border)',
                        borderRadius: 'var(--radius-sm)', overflow: 'hidden', boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
                      }}>
                        {userSuggestions.map(u => (
                          <div key={u.id} style={{
                            display: 'flex', alignItems: 'center', gap: '0.625rem',
                            padding: '0.5rem 0.75rem', cursor: 'pointer',
                            transition: 'background 0.1s', fontSize: '0.8125rem',
                          }}
                            onClick={() => handleAssignUser(u)}
                            onMouseEnter={e => e.currentTarget.style.background = 'var(--surface-2)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          >
                            <div style={{
                              width: 28, height: 28, borderRadius: '50%',
                              background: 'var(--surface-2)', display: 'flex', alignItems: 'center',
                              justifyContent: 'center', fontSize: '0.75rem', fontWeight: 600, flexShrink: 0,
                            }}>
                              {u.avatar ? <img src={u.avatar} style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%' }} /> : u.name[0]}
                            </div>
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ fontWeight: 500, fontSize: '0.8125rem' }}>{u.name}</div>
                              <div style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>{u.email}</div>
                            </div>
                            <UserPlus size={14} color="var(--muted)" style={{ flexShrink: 0 }} />
                          </div>
                        ))}
                      </div>
                    )}
                    {searchingUsers && assignEmail.trim() && !showSuggestions && (
                      <div style={{ position: 'absolute', right: '0.875rem', top: '50%', transform: 'translateY(-50%)' }}>
                        <Loader2 size={14} className="spinner" />
                      </div>
                    )}
                  </div>
                  <button
                    className="btn-primary"
                    style={{
                      width: 'auto',
                      padding: '0.625rem 1.5rem',
                      fontSize: '0.8125rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      borderRadius: 'var(--radius-sm, 8px)',
                      height: '38px',
                      transition: 'all 0.2s'
                    }}
                    disabled={assigning || !assignEmail.trim() || userSuggestions.length === 0}
                    onClick={async () => {
                      if (userSuggestions.length === 0) return
                      const u = userSuggestions[0]
                      if (user && u.id === user.id) { showToast('Tidak bisa menugaskan ke diri sendiri', 'error'); return }
                      handleAssignUser(u)
                    }}
                  >
                    {assigning ? <Loader2 size={14} className="spinner" /> : <UserPlus size={14} />}
                    {assigning ? 'Menugaskan...' : 'Tugaskan'}
                  </button>
                </div>
              </div>
            )}

            {/* Previous Score Info (if completed/reviewed) */}
            {user && playMode === 'idle' && userAssignment && (userAssignment.status === 'completed' || userAssignment.status === 'reviewed') && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', color: 'var(--green)', fontSize: '0.9rem', fontWeight: 600 }}>
                <CheckCircle size={16} />
                <span>Anda sudah menyelesaikan test ini. Skor terbaik: {userAssignment.score}%</span>
              </div>
            )}

            {/* Start test button */}
            {user && isPlayable && playMode === 'idle' && (
              <button className="btn-primary" onClick={handleStartTest} style={{ width: 'auto', marginTop: '1rem', padding: '0.75rem 2rem', fontSize: '1rem' }}>
                <Play size={16} />{' '}
                {isOwner
                  ? 'Coba Test (Preview)'
                  : userAssignment && (userAssignment.status === 'completed' || userAssignment.status === 'reviewed')
                  ? 'Kerjakan Ulang (Reset)'
                  : 'Kerjakan Test'}
              </button>
            )}

            {/* Starting state */}
            {playMode === 'starting' && (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', color: 'var(--muted)' }}>
                <Loader2 size={20} className="spinner" />
                <span>Memulai test...</span>
              </div>
            )}

            {/* Completed state */}
            {playMode === 'completed' && (
              <div className="community-quiz-player-score" style={{ marginTop: '1rem' }}>
                <CheckCircle size={20} color="var(--green)" />
                <span style={{ fontSize: '1.25rem', fontWeight: 700 }}>Skor: {playScore}%</span>
                <button className="btn-text" onClick={() => setPlayMode('idle')} style={{ marginLeft: '1rem' }}>
                  Lihat Detail
                </button>
              </div>
            )}
          </div>
        )}

        {/* ── PLAY MODE ── */}
        {playMode === 'playing' && assignmentId && isPlayable && (
          (scenario.type === 'multiple-choice' || scenario.type === 'exam') ? (
            <CommunityQuizPlayer
              assignmentId={assignmentId}
              questions={questions}
              onComplete={handleQuizComplete}
            />
          ) : (
            <CommunityLabRunner
              assignmentId={assignmentId}
              steps={steps}
              onComplete={handleLabComplete}
            />
          )
        )}

        {/* ── BODY (hide during play mode) ── */}
        {playMode !== 'playing' && (
          <div className="community-detail-body">
            {scenario.type === 'lesson' ? (
              <div className="markdown-content" dangerouslySetInnerHTML={{ __html: marked(scenario.instructions || scenario.desc) }} />
            ) : scenario.type === 'lesson-lab' ? (
              <div className="markdown-content" dangerouslySetInnerHTML={{ __html: marked(scenario.instructions || scenario.desc) }} />
            ) : scenario.type === 'terminal-lab' ? (
              <div>
                <div className="markdown-content" dangerouslySetInnerHTML={{ __html: marked(scenario.instructions) }} />
                {playMode === 'completed' ? (
                  <div style={{ marginTop: '1rem' }}>
                    <h3 style={{ marginBottom: '0.75rem' }}>Langkah-langkah ({steps.length})</h3>
                    {steps.map((step: any, idx: number) => (
                      <div key={step.id || idx} className="community-step-card">
                        <div className="community-step-num">{idx + 1}</div>
                        <div>
                          <div className="community-step-cmd">{step.instruction}</div>
                          {step.why && <div className="community-step-why">{step.why}</div>}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ color: 'var(--muted)', fontStyle: 'italic', marginTop: '1rem' }}>
                    Klik "Kerjakan Test" untuk memulai lab.
                  </p>
                )}
              </div>
            ) : (scenario.type === 'multiple-choice' || scenario.type === 'exam') ? (
              <div>
                {playMode === 'completed' && quizResults ? (
                  questions.map((q: any, idx: number) => {
                    const r = quizResults[idx]
                    return (
                      <div key={idx} className="community-quiz-card">
                        <div className="community-quiz-q">{idx + 1}. {q.question}</div>
                        {q.options.map((opt: string, oi: number) => (
                          <div key={oi} className={`community-quiz-opt ${r && oi === q.correctIndex ? 'correct' : ''} ${r && r.userAnswer === oi && oi !== q.correctIndex ? 'wrong' : ''}`}>
                            {r && oi === q.correctIndex ? '✓' : r && r.userAnswer === oi ? '✗' : '○'} {opt}
                          </div>
                        ))}
                        {q.explanation && <div className="community-quiz-exp">{q.explanation}</div>}
                      </div>
                    )
                  })
                ) : (
                  <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--muted)' }}>
                    <FileQuestion size={32} style={{ margin: '0 auto 0.75rem', display: 'block' }} />
                    <p>Klik "Kerjakan Test" untuk mengerjakan kuis.</p>
                  </div>
                )}
              </div>
            ) : null}
          </div>
        )}

        {/* ── COMMENTS (hide during play mode) ── */}
        {playMode !== 'playing' && (
          <div className="community-comments-section">
            <h3><MessageCircle size={16} /> Komentar ({comments.length})</h3>
            <form className="community-comment-form" onSubmit={handleComment}>
              {replyTo && (
                <div className="community-reply-badge">
                  Membalas komentar
                  <button type="button" className="btn-text" onClick={() => setReplyTo(null)} style={{ padding: '0.125rem 0.375rem', fontSize: '0.75rem' }}>
                    Batal
                  </button>
                </div>
              )}
              <div className="community-comment-input-wrap">
                <input
                  ref={commentInput}
                  className="community-comment-input"
                  placeholder={replyTo ? 'Tulis balasan...' : 'Tulis komentar...'}
                  value={commentText}
                  onChange={e => setCommentText(e.target.value)}
                />
                <button type="submit" className="community-comment-send" disabled={!commentText.trim()}>
                  <Send size={14} />
                </button>
              </div>
            </form>
            <div className="community-comments-list">
              {comments.map(c => (
                <div key={c.id} className="community-comment">
                  <div className="community-comment-avatar">{c.user.name[0]}</div>
                  <div className="community-comment-body">
                    <div className="community-comment-header">
                      <span className="community-comment-author">{c.user.name}</span>
                      <span className="community-comment-time">{timeAgo(c.createdAt)}</span>
                    </div>
                    <div className="community-comment-text">{c.content}</div>
                    <button className="community-comment-reply" onClick={() => { setReplyTo(c.id); setCommentText(''); commentInput.current?.focus() }}>
                      Balas
                    </button>
                    {c.replies && c.replies.length > 0 && (
                      <div className="community-replies">
                        {c.replies.map(r => (
                          <div key={r.id} className="community-comment">
                            <div className="community-comment-avatar mini">{r.user.name[0]}</div>
                            <div className="community-comment-body">
                              <div className="community-comment-header">
                                <span className="community-comment-author">{r.user.name}</span>
                                <span className="community-comment-time">{timeAgo(r.createdAt)}</span>
                              </div>
                              <div className="community-comment-text">{r.content}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {comments.length === 0 && (
                <div className="community-comments-empty">
                  <MessageCircle size={24} color="var(--muted)" />
                  <p>Belum ada komentar. Jadilah yang pertama!</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

function tryParse(json: any): Record<string, any> | null {
  if (!json) return null
  if (typeof json === 'object') return json
  try { return JSON.parse(json) } catch { return null }
}
