import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getTechArticles, getMyTechQuizResults, submitTechArticleQuiz, type TechArticle } from '../api/techhub'
import { useAuth } from '../api/auth'
import { showToast } from '../components/Toast'
import { ArrowLeft, BookOpen, Zap, CheckCircle2, XCircle, ChevronDown, ChevronUp, Sparkles, Cpu, Globe, Code2, RotateCcw, User, Calendar, Tag } from 'lucide-react'

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  general: <Cpu size={18} />,
  web: <Globe size={18} />,
  programming: <Code2 size={18} />,
}

function formatDate(d: string) {
  try { return new Date(d).toLocaleDateString('id-ID', { year: 'numeric', month: 'short', day: 'numeric' }) } catch { return d }
}

export default function TechHub() {
  const navigate = useNavigate()
  const { user } = useAuth()

  const [articles, setArticles] = useState<TechArticle[]>([])
  const [loading, setLoading] = useState(true)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [quizAnswers, setQuizAnswers] = useState<Record<string, number | null>>({})
  const [quizResults, setQuizResults] = useState<Record<string, { correct: boolean; correctIndex: number; explanation: string } | null>>({})
  const [submitting, setSubmitting] = useState<Record<string, boolean>>({})

  useEffect(() => {
    Promise.all([
      getTechArticles(),
      getMyTechQuizResults(),
    ])
      .then(([arts, results]) => {
        setArticles(arts)
        // Restore persisted results
        const restored: Record<string, { correct: boolean; correctIndex: number; explanation: string } | null> = {}
        for (const art of arts) {
          if (results[art.id] !== undefined) {
            restored[art.id] = {
              correct: results[art.id],
              correctIndex: art.quizCorrectIndex,
              explanation: results[art.id] ? 'Kuis sudah dijawab benar!' : '',
            }
          }
        }
        setQuizResults(restored)
      })
      .catch(() => showToast('Gagal memuat artikel', 'error'))
      .finally(() => setLoading(false))
  }, [])

  async function handleSubmitQuiz(articleId: string) {
    const answer = quizAnswers[articleId]
    if (answer === null || answer === undefined) {
      showToast('Pilih jawaban terlebih dahulu', 'error')
      return
    }
    setSubmitting(prev => ({ ...prev, [articleId]: true }))
    try {
      const res = await submitTechArticleQuiz(articleId, answer)
      setQuizResults(prev => ({ ...prev, [articleId]: res }))
      if (res.correct) {
        showToast('+20 XP diperoleh! Jawaban benar! 🎉', 'success')
      } else {
        showToast('Jawaban kurang tepat. Pelajari kembali artikelnya!', 'error')
      }
    } catch {
      showToast('Gagal mengirim jawaban kuis', 'error')
    } finally {
      setSubmitting(prev => ({ ...prev, [articleId]: false }))
    }
  }

  function handleRetry(articleId: string) {
    setQuizResults(prev => ({ ...prev, [articleId]: null }))
    setQuizAnswers(prev => ({ ...prev, [articleId]: null }))
  }

  function toggleExpand(articleId: string) {
    setExpandedId(prev => prev === articleId ? null : articleId)
  }

  if (loading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}>
            <ArrowLeft size={14} /> Dashboard
          </button>
        </div>
        <div className="app-header-right">
          <span className="header-xp"><Sparkles size={14} /> Tech Hub</span>
        </div>
      </header>

      <div className="container" style={{ paddingBottom: '4rem' }}>
        {/* Hero */}
        <div style={{
          padding: '3rem 2rem',
          borderRadius: 'var(--radius-lg, 16px)',
          background: 'linear-gradient(135deg, rgba(59,130,246,0.08) 0%, rgba(139,92,246,0.12) 50%, rgba(16,185,129,0.08) 100%)',
          border: '1px solid rgba(139,92,246,0.15)',
          marginBottom: '2.5rem',
          textAlign: 'center',
          position: 'relative',
          overflow: 'hidden',
        }}>
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', width: '140px', height: '140px', background: 'radial-gradient(circle, rgba(108,99,255,0.15), transparent)', borderRadius: '50%' }} />
          <div style={{ position: 'absolute', bottom: '-30px', left: '-30px', width: '120px', height: '120px', background: 'radial-gradient(circle, rgba(16,185,129,0.1), transparent)', borderRadius: '50%' }} />
          <div style={{ position: 'relative', zIndex: 1 }}>
            <div style={{ width: '60px', height: '60px', borderRadius: '50%', background: 'linear-gradient(135deg, rgba(108,99,255,0.3), rgba(59,130,246,0.3))', border: '1px solid rgba(108,99,255,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1rem' }}>
              <Sparkles size={28} color="var(--purple)" />
            </div>
            <h1 style={{ fontSize: '2rem', fontWeight: 900, margin: '0 0 0.5rem', letterSpacing: '-0.02em' }}>Tech Hub</h1>
            <p className="subtitle" style={{ fontSize: '1rem', maxWidth: '500px', margin: '0 auto' }}>
              Pelajari tren teknologi terkini di dunia pemrograman. Baca artikel & jawab kuis cepat untuk dapatkan XP bonus!
            </p>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginTop: '1rem', padding: '0.375rem 1rem', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)', borderRadius: '999px', fontSize: '0.75rem', color: 'var(--green)' }}>
              <Zap size={12} /> +20 XP untuk setiap kuis yang dijawab benar!
            </div>
          </div>
        </div>

        {articles.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '4rem', color: 'var(--muted)' }}>
            <BookOpen size={48} style={{ marginBottom: '1rem', opacity: 0.4 }} />
            <p>Belum ada artikel tersedia. Coba lagi nanti!</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            {articles.map(article => {
              const isExpanded = expandedId === article.id
              const selectedAnswer = quizAnswers[article.id] ?? null
              const result = quizResults[article.id] || null
              const hasResult = result !== null
              const isSubmitting = submitting[article.id] || false
              const icon = CATEGORY_ICONS[article.category] || <BookOpen size={18} />

              return (
                <div key={article.id} style={{
                  borderRadius: 'var(--radius-md, 12px)',
                  background: 'var(--surface-dark, #13131e)',
                  border: `1px solid ${isExpanded ? 'rgba(108,99,255,0.3)' : 'var(--border)'}`,
                  overflow: 'hidden',
                  transition: 'border-color 0.2s, box-shadow 0.2s',
                  boxShadow: isExpanded ? '0 4px 24px rgba(108,99,255,0.1)' : 'none',
                }}>
                  {/* Header */}
                  <button
                    onClick={() => toggleExpand(article.id)}
                    style={{
                      width: '100%', padding: '1.5rem',
                      background: 'transparent', border: 'none', cursor: 'pointer',
                      display: 'flex', alignItems: 'center', gap: '1rem',
                      textAlign: 'left', color: 'var(--fg)',
                    }}
                  >
                    <div style={{
                      width: '44px', height: '44px', borderRadius: '10px', flexShrink: 0,
                      background: 'linear-gradient(135deg, rgba(108,99,255,0.15), rgba(59,130,246,0.15))',
                      border: '1px solid rgba(108,99,255,0.2)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: 'var(--purple)',
                    }}>
                      {icon}
                    </div>

                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h3 style={{ fontSize: '1.0625rem', fontWeight: 700, margin: '0 0 0.25rem' }}>
                        {article.title}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
                        {article.author && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <User size={10} /> {article.author.name}
                          </span>
                        )}
                        <span style={{ fontSize: '0.7rem', color: 'var(--muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Calendar size={10} /> {formatDate(article.createdAt)}
                        </span>
                        {article.tags.length > 0 && (
                          <span style={{ fontSize: '0.7rem', color: 'var(--blue-bright)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <Tag size={10} /> {article.tags.slice(0, 2).join(', ')}{article.tags.length > 2 ? ` +${article.tags.length - 2}` : ''}
                          </span>
                        )}
                      </div>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.375rem', flexShrink: 0 }}>
                      {hasResult && result!.correct && (
                        <CheckCircle2 size={18} color="var(--green)" />
                      )}
                      {hasResult && !result!.correct && (
                        <XCircle size={18} color="var(--red)" />
                      )}
                      {!hasResult && (
                        <span style={{
                          fontSize: '0.65rem', fontWeight: 700, padding: '0.2rem 0.5rem',
                          background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.2)',
                          borderRadius: '4px', color: 'var(--green)',
                        }}>
                          +20 XP
                        </span>
                      )}
                      {isExpanded ? <ChevronUp size={16} color="var(--muted)" /> : <ChevronDown size={16} color="var(--muted)" />}
                    </div>
                  </button>

                  {/* Expanded content */}
                  {isExpanded && (
                    <div style={{ padding: '0 1.5rem 1.5rem' }}>
                      <div style={{
                        padding: '1.25rem',
                        borderRadius: '8px',
                        background: 'var(--surface-light, #1d1d2b)',
                        border: '1px solid var(--border)',
                        fontSize: '0.875rem',
                        lineHeight: 1.7,
                        color: 'var(--fg-muted)',
                        marginBottom: '1.5rem',
                        whiteSpace: 'pre-line',
                      }}>
                        {article.content}
                      </div>

                      {/* Quiz section */}
                      <div style={{
                        borderRadius: '10px',
                        background: 'linear-gradient(135deg, rgba(16,185,129,0.04), rgba(108,99,255,0.04))',
                        border: `1px solid ${hasResult && result!.correct ? 'rgba(16,185,129,0.3)' : 'rgba(108,99,255,0.15)'}`,
                        padding: '1.25rem',
                      }}>
                        <h4 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <Zap size={16} color="var(--yellow)" /> Kuis Cepat
                        </h4>
                        <p style={{ fontSize: '0.875rem', color: 'var(--fg)', margin: '0 0 1rem', fontWeight: 500 }}>
                          {article.quizQuestion}
                        </p>

                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                          {article.quizOptions.map((opt, optIdx) => {
                            let borderColor = 'var(--border)'
                            let bgColor = 'transparent'
                            let textColor = 'var(--muted)'

                            if (hasResult) {
                              if (optIdx === result!.correctIndex) {
                                borderColor = 'rgba(16,185,129,0.5)'
                                bgColor = 'rgba(16,185,129,0.08)'
                                textColor = 'var(--green)'
                              } else if (optIdx === selectedAnswer && !result!.correct) {
                                borderColor = 'rgba(239,68,68,0.4)'
                                bgColor = 'rgba(239,68,68,0.06)'
                                textColor = 'var(--red)'
                              }
                            } else if (selectedAnswer === optIdx) {
                              borderColor = 'rgba(108,99,255,0.5)'
                              bgColor = 'rgba(108,99,255,0.08)'
                              textColor = 'var(--purple)'
                            }

                            return (
                              <label key={optIdx} style={{
                                display: 'flex', alignItems: 'center', gap: '0.75rem',
                                padding: '0.75rem 1rem', borderRadius: '6px',
                                border: `1px solid ${borderColor}`, background: bgColor,
                                cursor: (hasResult && result!.correct) ? 'default' : 'pointer',
                                transition: 'all 0.15s ease', color: textColor, fontSize: '0.8125rem',
                              }}>
                                <input
                                  type="radio"
                                  name={`quiz-${article.id}`}
                                  value={optIdx}
                                  disabled={hasResult && result!.correct}
                                  checked={selectedAnswer === optIdx}
                                  onChange={() => setQuizAnswers(prev => ({ ...prev, [article.id]: optIdx }))}
                                  style={{ accentColor: 'var(--purple)' }}
                                />
                                {opt}
                                {hasResult && optIdx === result!.correctIndex && (
                                  <CheckCircle2 size={14} color="var(--green)" style={{ marginLeft: 'auto' }} />
                                )}
                              </label>
                            )
                          })}
                        </div>

                        {/* Result / feedback */}
                        {hasResult ? (
                          <div>
                            <div style={{
                              padding: '0.875rem 1rem', borderRadius: '6px',
                              background: result!.correct ? 'rgba(16,185,129,0.07)' : 'rgba(239,68,68,0.07)',
                              border: `1px solid ${result!.correct ? 'rgba(16,185,129,0.2)' : 'rgba(239,68,68,0.2)'}`,
                              display: 'flex', alignItems: 'center', gap: '0.5rem',
                              fontSize: '0.8125rem', color: result!.correct ? 'var(--green)' : 'var(--red)',
                            }}>
                              {result!.correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                              {result!.explanation || (result!.correct ? '+20 XP diperoleh! Jawaban kamu benar!' : '')}
                            </div>
                            {!result!.correct && (
                              <button className="btn-text" onClick={() => handleRetry(article.id)}
                                style={{ marginTop: '0.75rem', fontSize: '0.8125rem', display: 'inline-flex', alignItems: 'center', gap: '0.375rem' }}>
                                <RotateCcw size={14} /> Coba Lagi
                              </button>
                            )}
                          </div>
                        ) : (
                          <button
                            className="btn-primary"
                            onClick={() => handleSubmitQuiz(article.id)}
                            disabled={isSubmitting || selectedAnswer === null}
                            style={{ width: 'auto', padding: '0.5rem 1.5rem', fontSize: '0.8125rem' }}
                          >
                            {isSubmitting ? 'Mengirim...' : 'Kirim Jawaban'}
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
