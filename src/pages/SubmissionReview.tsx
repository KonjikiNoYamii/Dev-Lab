import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Zap, ArrowLeft, Sun, Moon, Loader2, FileQuestion, Terminal, Clock, CheckCircle, XCircle, User, Eye, Award } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../api/auth'
import { getCommunityDetail, getScenarioSubmissions, getSubmissionDetail, reviewSubmission, type CommunityScenario, type CommunityAssignment } from '../api/community'
import { showToast } from '../components/Toast'

const statusLabels: Record<string, string> = {
  pending: 'Menunggu', in_progress: 'Dikerjakan', completed: 'Selesai', reviewed: 'Dinilai',
}

const statusColors: Record<string, string> = {
  pending: 'var(--muted)', in_progress: 'var(--blue)', completed: 'var(--green)', reviewed: 'var(--purple)',
}

function timeAgo(dateStr: string | null) {
  if (!dateStr) return ''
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

interface QuizResult {
  question: string
  correct: boolean
  userAnswer: string
  correctAnswer: string
}

interface LabAnswer {
  stepIndex: number
  command: string
  output: string
  timestamp: string
}

function parseAnswers(answers: string, type: string) {
  try {
    const parsed = JSON.parse(answers)
    if (type === 'multiple-choice') return { kind: 'quiz' as const, results: (parsed.results || []) as QuizResult[] }
    return { kind: 'lab' as const, answers: (parsed.answers || []) as LabAnswer[] }
  } catch {
    return null
  }
}

export default function SubmissionReview() {
  const { scenarioId } = useParams<{ scenarioId: string }>()
  const navigate = useNavigate()
  const { theme, toggle: toggleTheme } = useTheme()
  const { user } = useAuth()

  const [scenario, setScenario] = useState<CommunityScenario | null>(null)
  const [submissions, setSubmissions] = useState<CommunityAssignment[]>([])
  const [loading, setLoading] = useState(true)

  const [selectedSubmission, setSelectedSubmission] = useState<CommunityAssignment | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [reviewScore, setReviewScore] = useState('')
  const [reviewStatus, setReviewStatus] = useState('')
  const [reviewFeedback, setReviewFeedback] = useState('')

  const fetchData = () => {
    if (!scenarioId) return
    setLoading(true)
    Promise.all([
      getCommunityDetail(scenarioId),
      getScenarioSubmissions(scenarioId),
    ])
      .then(([scenarioData, submissionsData]) => {
        setScenario(scenarioData as unknown as CommunityScenario)
        setSubmissions(submissionsData.submissions || [])
      })
      .catch(() => showToast('Gagal memuat data', 'error'))
      .finally(() => setLoading(false))
  }

  useEffect(() => { fetchData() }, [scenarioId])

  async function handleSelectSubmission(sub: CommunityAssignment) {
    if (!scenarioId || !sub.userId) return
    setDetailLoading(true)
    setSelectedSubmission(null)
    setReviewScore(sub.score != null ? String(sub.score) : '')
    setReviewStatus(sub.status)
    setReviewFeedback(sub.feedback || '')
    try {
      const detail = await getSubmissionDetail(scenarioId, sub.userId)
      setSelectedSubmission(detail)
    } catch {
      showToast('Gagal memuat detail', 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleReview(type: 'score' | 'status') {
    if (!scenarioId || !selectedSubmission?.userId) return
    try {
      const data: { score?: number; status?: string; feedback?: string } = {}
      if (type === 'score') {
        const scoreNum = parseInt(reviewScore)
        if (isNaN(scoreNum)) { showToast('Skor tidak valid', 'error'); return }
        data.score = scoreNum
      } else {
        data.status = 'reviewed'
      }
      data.feedback = reviewFeedback
      const updated = await reviewSubmission(scenarioId, selectedSubmission.userId, data)
      setSelectedSubmission(updated)
      setReviewScore(updated.score != null ? String(updated.score) : '')
      setReviewStatus(updated.status)
      setReviewFeedback(updated.feedback || '')
      setSubmissions(prev => prev.map(s =>
        s.id === updated.id ? updated : s
      ))
      showToast('Review berhasil disimpan', 'success')
    } catch {
      showToast('Gagal menyimpan review', 'error')
    }
  }

  const isOwner = user && scenario && user.id === scenario.userId
  const scorePct = (sub: CommunityAssignment) =>
    sub.score != null && sub.maxScore != null && sub.maxScore > 0
      ? Math.round(sub.score / sub.maxScore * 100)
      : null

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
          <button className="btn-text" onClick={() => navigate(`/community/${scenarioId}`)}>
            <ArrowLeft size={14} /> Community
          </button>
          <button className="theme-toggle" onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <div className="container" style={{ maxWidth: 1100 }}>
        {loading ? (
          <div className="loading-state" style={{ marginTop: '4rem' }}>
            <Loader2 size={40} className="spinner" />
            <p>Memuat data submissions...</p>
          </div>
        ) : !scenario ? (
          <div className="empty-state" style={{ marginTop: '4rem' }}>
            <FileQuestion size={48} color="var(--muted)" />
            <h2>Scenario tidak ditemukan</h2>
            <button className="btn-primary" onClick={() => navigate('/community')} style={{ width: 'auto', marginTop: '1rem' }}>
              Kembali ke Community
            </button>
          </div>
        ) : !isOwner ? (
          <div className="empty-state" style={{ marginTop: '4rem' }}>
            <XCircle size={48} color="var(--muted)" />
            <h2>Akses ditolak</h2>
            <p>Hanya pemilik scenario yang dapat melihat submissions.</p>
            <button className="btn-primary" onClick={() => navigate('/community')} style={{ width: 'auto', marginTop: '1rem' }}>
              Kembali
            </button>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: '1.5rem' }}>
              <h1 style={{ fontSize: '1.5rem', margin: 0 }}>Submissions</h1>
              <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)', fontSize: '0.875rem' }}>
                {scenario.title} &mdash; {submissions.length} pengguna mengerjakan
              </p>
            </div>

            <div className="submissions-layout">
              {/* ── LEFT: Submission list ── */}
              <div className="submissions-list">
                {submissions.length === 0 ? (
                  <div className="empty-state" style={{ padding: '2rem 0' }}>
                    <Eye size={32} color="var(--muted)" />
                    <p>Belum ada submission.</p>
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {submissions.map(sub => {
                      const pct = scorePct(sub)
                      const isSelected = selectedSubmission?.id === sub.id
                      return (
                        <div
                          key={sub.id}
                          className="activity-item"
                          style={{
                            cursor: 'pointer',
                            borderRadius: '0.5rem',
                            border: isSelected ? '2px solid var(--primary)' : '2px solid transparent',
                          }}
                          onClick={() => handleSelectSubmission(sub)}
                        >
                          <div className="activity-text" style={{ flex: 1, padding: '0.25rem 0' }}>
                            <div className="title" style={{ fontSize: '0.875rem' }}>
                              {sub.user?.name || 'Unknown'}
                            </div>
                            <div className="meta" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', flexWrap: 'wrap', marginTop: '0.125rem' }}>
                              <span style={{ fontSize: '0.75rem', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                <User size={10} /> {sub.user?.email || '—'}
                              </span>
                              <span
                                className="scenario-badge"
                                style={{
                                  background: `${statusColors[sub.status]}1a`,
                                  color: statusColors[sub.status],
                                  border: `1px solid ${statusColors[sub.status]}33`,
                                  fontSize: '0.6875rem',
                                }}
                              >
                                {statusLabels[sub.status] || sub.status}
                              </span>
                              {pct != null && (
                                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--green)' }}>
                                  {pct}%
                                </span>
                              )}
                              {sub.completedAt && (
                                <span style={{ fontSize: '0.6875rem', color: 'var(--muted)', display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}>
                                  <Clock size={10} /> {timeAgo(sub.completedAt)}
                                </span>
                              )}
                            </div>
                          </div>
                          <Eye size={14} color="var(--muted)" style={{ flexShrink: 0 }} />
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>

              {/* ── RIGHT: Detail view ── */}
              <div className="submissions-detail">
                {detailLoading ? (
                  <div className="loading-state" style={{ padding: '3rem 0' }}>
                    <Loader2 size={32} className="spinner" />
                    <p>Memuat detail...</p>
                  </div>
                ) : !selectedSubmission ? (
                  <div className="empty-state" style={{ padding: '3rem 0' }}>
                    <Eye size={40} color="var(--muted)" />
                    <p>Pilih submission untuk melihat detail</p>
                  </div>
                ) : (
                  <div>
                    {/* User info */}
                    <div style={{ marginBottom: '1.5rem' }}>
                      <h2 style={{ fontSize: '1.125rem', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <User size={16} /> {selectedSubmission.user?.name || 'Unknown'}
                      </h2>
                      <p style={{ margin: '0.25rem 0 0', color: 'var(--muted)', fontSize: '0.8125rem' }}>
                        {selectedSubmission.user?.email || '—'}
                      </p>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.5rem' }}>
                        <span
                          className="scenario-badge"
                          style={{
                            background: `${statusColors[selectedSubmission.status]}1a`,
                            color: statusColors[selectedSubmission.status],
                            border: `1px solid ${statusColors[selectedSubmission.status]}33`,
                          }}
                        >
                          {statusLabels[selectedSubmission.status] || selectedSubmission.status}
                        </span>
                        {scorePct(selectedSubmission) != null && (
                          <span className="scenario-badge" style={{ background: 'var(--green)1a', color: 'var(--green)', border: '1px solid var(--green)33' }}>
                            <Award size={12} /> Skor: {scorePct(selectedSubmission)}%
                          </span>
                        )}
                      </div>
                      {selectedSubmission.feedback && (
                        <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: 'var(--surface-2)', borderRadius: '0.375rem', fontSize: '0.8125rem' }}>
                          <strong>Feedback:</strong>
                          <p style={{ margin: '0.25rem 0 0', whiteSpace: 'pre-wrap' }}>{selectedSubmission.feedback}</p>
                        </div>
                      )}
                    </div>

                    {/* Review controls */}
                    <div style={{ marginBottom: '1.5rem', padding: '1rem', background: 'var(--surface-2)', borderRadius: '0.5rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                        <label style={{ fontSize: '0.8125rem', fontWeight: 600, whiteSpace: 'nowrap' }}>Skor:</label>
                        <input
                          type="number"
                          style={{ width: '80px', padding: '0.375rem 0.5rem' }}
                          value={reviewScore}
                          onChange={e => setReviewScore(e.target.value)}
                          min={0}
                        />
                        {selectedSubmission.maxScore != null && (
                          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>/ {selectedSubmission.maxScore}</span>
                        )}
                        <button className="btn-primary" style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.8125rem' }} onClick={() => handleReview('score')}>
                          Update Skor
                        </button>
                        {selectedSubmission.status !== 'reviewed' && (
                          <button className="btn-secondary" style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.8125rem', marginLeft: 'auto' }} onClick={() => handleReview('status')}>
                            <CheckCircle size={12} /> Tandai Dinilai
                          </button>
                        )}
                      </div>
                      <div>
                        <label style={{ fontSize: '0.8125rem', fontWeight: 600, display: 'block', marginBottom: '0.375rem' }}>Feedback:</label>
                        <textarea
                          style={{ width: '100%', padding: '0.5rem', borderRadius: '0.375rem', border: '1px solid var(--border)', background: 'var(--surface-1)', color: 'var(--text)', fontSize: '0.8125rem', resize: 'vertical', minHeight: '60px' }}
                          value={reviewFeedback}
                          onChange={e => setReviewFeedback(e.target.value)}
                          placeholder="Berikan feedback untuk user..."
                        />
                      </div>
                    </div>

                    {/* Answers */}
                    <div>
                      <h3 style={{ fontSize: '1rem', marginBottom: '1rem' }}>Jawaban</h3>
                      {!selectedSubmission.answers ? (
                        <div className="empty-state" style={{ padding: '2rem 0' }}>
                          <FileQuestion size={32} color="var(--muted)" />
                          <p>Belum ada jawaban.</p>
                        </div>
                      ) : (
                        (() => {
                          const parsed = parseAnswers(selectedSubmission.answers, scenario.type)
                          if (!parsed) {
                            return (
                              <div className="empty-state" style={{ padding: '2rem 0' }}>
                                <FileQuestion size={32} color="var(--muted)" />
                                <p>Gagal memproses jawaban.</p>
                              </div>
                            )
                          }
                          if (parsed.kind === 'quiz') {
                            if (parsed.results.length === 0) {
                              return (
                                <div className="empty-state" style={{ padding: '2rem 0' }}>
                                  <FileQuestion size={32} color="var(--muted)" />
                                  <p>Tidak ada hasil kuis.</p>
                                </div>
                              )
                            }
                            return (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {parsed.results.map((r, idx) => (
                                  <div
                                    key={idx}
                                    className="community-quiz-card"
                                    style={{ borderLeft: `4px solid ${r.correct ? 'var(--green)' : 'var(--red)'}` }}
                                  >
                                    <div className="community-quiz-q" style={{ marginBottom: '0.5rem' }}>
                                      {idx + 1}. {r.question}
                                    </div>
                                    <div style={{ fontSize: '0.8125rem', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                        {r.correct ? (
                                          <CheckCircle size={14} color="var(--green)" />
                                        ) : (
                                          <XCircle size={14} color="var(--red)" />
                                        )}
                                        <span>
                                          Jawaban user: <strong style={{ color: r.correct ? 'var(--green)' : 'var(--red)' }}>{r.userAnswer}</strong>
                                        </span>
                                      </div>
                                      {!r.correct && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.125rem' }}>
                                          <CheckCircle size={14} color="var(--green)" />
                                          <span>
                                            Jawaban benar: <strong style={{ color: 'var(--green)' }}>{r.correctAnswer}</strong>
                                          </span>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )
                          }
                          // Lab
                          if (parsed.answers.length === 0) {
                            return (
                              <div className="empty-state" style={{ padding: '2rem 0' }}>
                                <Terminal size={32} color="var(--muted)" />
                                <p>Tidak ada perintah lab.</p>
                              </div>
                            )
                          }
                          return (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              {parsed.answers.map((a, idx) => (
                                <div key={idx} className="community-step-card">
                                  <div className="community-step-num">{a.stepIndex ?? idx + 1}</div>
                                  <div style={{ flex: 1, minWidth: 0 }}>
                                    <div className="community-step-cmd" style={{ fontSize: '0.8125rem' }}>
                                      <Terminal size={12} style={{ marginRight: '0.375rem', flexShrink: 0 }} />
                                      <code>{a.command}</code>
                                    </div>
                                    <pre
                                      style={{
                                        margin: '0.375rem 0 0',
                                        padding: '0.5rem',
                                        background: 'var(--surface-1)',
                                        borderRadius: '0.375rem',
                                        fontSize: '0.75rem',
                                        overflowX: 'auto',
                                        whiteSpace: 'pre-wrap',
                                        wordBreak: 'break-word',
                                        maxHeight: '200px',
                                        overflowY: 'auto',
                                      }}
                                    >
                                      {a.output || '(no output)'}
                                    </pre>
                                    {a.timestamp && (
                                      <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                                        <Clock size={10} /> {timeAgo(a.timestamp)}
                                      </div>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )
                        })()
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      <style>{`
        .submissions-layout {
          display: grid;
          grid-template-columns: 35% 65%;
          gap: 1.5rem;
          align-items: start;
        }
        .submissions-list {
          position: sticky;
          top: 1rem;
        }
        .submissions-detail {
          min-height: 300px;
        }
        @media (max-width: 768px) {
          .submissions-layout {
            grid-template-columns: 1fr;
          }
          .submissions-list {
            position: static;
          }
        }
      `}</style>
    </div>
  )
}
