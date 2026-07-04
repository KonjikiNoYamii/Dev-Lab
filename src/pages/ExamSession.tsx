import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { submitExamSession, recordFocusLoss } from '../api/exam'
import { showToast } from '../components/Toast'
import { useAuth } from '../api/auth'
import CommunityLabRunner from '../components/CommunityLabRunner'
import CommunityQuizPlayer from '../components/CommunityQuizPlayer'
import { Briefcase, FileText, CheckCircle2, ChevronRight, ShieldAlert, Check } from 'lucide-react'

export default function ExamSession() {
  const { candidateId } = useParams<{ candidateId: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)

  // Campaign & Scenarios details
  const [campaign, setCampaign] = useState<any>(null)
  const [scenarios, setScenarios] = useState<any[]>([])
  const [currentScenarioIndex, setCurrentScenarioIndex] = useState(0)

  // Candidate answers and logs tracking
  const [answers, setAnswers] = useState<Record<string, any>>({})
  const [candidateLogs, setCandidateLogs] = useState<Array<{ timestamp: string; type: string; command?: string }>>([])
  const [tabLostCount, setTabLostCount] = useState(0)
  const [assignmentIdMap, setAssignmentIdMap] = useState<Record<string, string>>({})

  // Active scenario runner states
  const [activeScenario, setActiveScenario] = useState<any>(null)
  const [scenComplete, setScenComplete] = useState(false)
  const [scenScore, setScenScore] = useState<number | null>(null)

  // Anti-cheat window tab detection
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const timeStr = new Date().toISOString()
        setTabLostCount(prev => prev + 1)

        setCandidateLogs(prev => [...prev, { timestamp: timeStr, type: 'tab_lost' }])

        if (candidateId) {
          recordFocusLoss(candidateId)
            .then(res => {
              showToast(`⚠️ Pindah tab terdeteksi! (${res.focusLossCount} kali)`, 'error')
            })
            .catch(() => {})
        }
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange)
  }, [candidateId])

  // Get session details via backend
  useEffect(() => {
    if (candidateId) {
      fetch(`/api/exams/session/${candidateId}`, { credentials: 'include' })
        .then(r => {
          if (r.ok) return r.json()
          throw new Error('Sesi tidak valid')
        })
        .then(data => {
          setCampaign(data.campaign)
          setScenarios(data.scenarios)
          setTabLostCount(data.candidate.focusLossCount || 0)
          setAssignmentIdMap(data.assignmentIdMap || {})
        })
        .catch((err) => {
          showToast(err.message || 'Sesi ujian tidak valid', 'error')
          navigate('/dashboard')
        })
        .finally(() => setLoading(false))
    }
  }, [candidateId, navigate])

  // Load current scenario from session data (already includes config)
  useEffect(() => {
    if (scenarios.length > 0 && currentScenarioIndex < scenarios.length) {
      const currentScen = scenarios[currentScenarioIndex]
      setActiveScenario(currentScen)
      setScenComplete(false)
      setScenScore(null)
    }
  }, [scenarios, currentScenarioIndex])

  function handleLabComplete(score: number) {
    setScenComplete(true)
    setScenScore(score)
    setAnswers(prev => ({ ...prev, [activeScenario.id]: { type: 'lab', completed: true, score } }))
  }

  function handleQuizComplete(score: number, quizResults: any[]) {
    setScenComplete(true)
    setScenScore(score)
    setAnswers(prev => ({ ...prev, [activeScenario.id]: { type: 'quiz', score, results: quizResults } }))
  }

  async function handleNext() {
    if (currentScenarioIndex < scenarios.length - 1) {
      setCurrentScenarioIndex(prev => prev + 1)
    } else {
      setSubmitting(true)
      const values = Object.values(answers)
      const totalScore = values.reduce((sum: number, item: any) => sum + (item.score || 0), 0)
      const avgScore = values.length > 0 ? Math.round(totalScore / scenarios.length) : 0

      try {
        await submitExamSession(candidateId!, {
          answers: Object.values(answers),
          logs: candidateLogs,
          score: avgScore,
          maxScore: 100,
        })
        showToast('Seluruh ujian berhasil dikumpulkan!', 'success')
        navigate('/dashboard')
      } catch {
        showToast('Gagal mengumpulkan ujian', 'error')
      } finally {
        setSubmitting(false)
      }
    }
  }

  if (loading) {
    return (
      <div className="page-content" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '80vh' }}>
        <div className="loading-spinner" />
      </div>
    )
  }

  if (!campaign) return null

  const config = activeScenario?.config || {}
  const steps = config.steps || []
  const questions = config.questions || []

  return (
    <div className="page-content" style={{ padding: 0 }}>
      {/* Header */}
      <header className="app-header" style={{ padding: '1rem 2rem', background: '#0a0a0f', borderBottom: '1px solid var(--border)' }}>
        <div className="app-header-left">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{ background: 'rgba(108,99,255,0.1)', padding: '0.35rem', borderRadius: '4px' }}>
              <Briefcase size={16} color="var(--purple)" />
            </div>
            <div>
              <h2 style={{ fontSize: '0.9375rem', fontWeight: 700, margin: 0 }}>{campaign.title}</h2>
              <span style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>
                Modul {currentScenarioIndex + 1} dari {scenarios.length}
              </span>
            </div>
          </div>
        </div>
        <div className="app-header-right" style={{ gap: '1rem' }}>
          <div style={{
            fontSize: '0.75rem', fontWeight: 600, color: 'var(--red)',
            display: 'flex', alignItems: 'center', gap: '0.25rem',
            background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)',
            padding: '0.35rem 0.75rem', borderRadius: '4px',
          }}>
            <ShieldAlert size={14} /> Pindah Tab: {tabLostCount} kali
          </div>
        </div>
      </header>

      {/* Main split layout - mengikuti panjang konten halaman */}
      <div style={{ display: 'flex', alignItems: 'flex-start', minHeight: 'calc(100vh - 65px)' }}>

        {/* Left: Instructions */}
        <div style={{
          flex: '1 1 45%',
          padding: '2rem',
          borderRight: '1px solid var(--border)',
          background: 'var(--surface-dark, #0d0d14)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
          paddingBottom: '3rem',
        }}>
          {activeScenario ? (
            <>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                  <h1 style={{ fontSize: '1.375rem', fontWeight: 800, margin: 0 }}>{activeScenario.title}</h1>
                  <span className="header-level" style={{ fontSize: '0.65rem', padding: '0.25rem 0.625rem' }}>
                    {activeScenario.type === 'multiple-choice' ? 'Kuis' : 'Lab Praktek'}
                  </span>
                </div>
                <p className="subtitle" style={{ fontSize: '0.875rem', margin: 0 }}>{activeScenario.desc}</p>
              </div>

              {/* Instructions block */}
              <div style={{
                padding: '1.25rem',
                borderRadius: '8px',
                background: 'var(--surface-light, #171725)',
                border: '1px solid var(--border)',
              }}>
                <h3 style={{ fontSize: '0.875rem', fontWeight: 700, margin: '0 0 0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileText size={14} color="var(--purple)" /> Petunjuk Soal
                </h3>
                <div style={{ fontSize: '0.8125rem', color: 'var(--muted)', lineHeight: 1.65, whiteSpace: 'pre-line' }}>
                  {activeScenario.instructions}
                </div>
              </div>

              {/* Lab step progress */}
              {steps.length > 0 && (
                <div>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 700, margin: '0 0 0.75rem' }}>
                    Langkah Lab
                  </h3>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    {steps.map((st: any, idx: number) => (
                      <div key={idx} style={{
                        display: 'flex', alignItems: 'flex-start', gap: '0.625rem',
                        padding: '0.625rem 0.875rem',
                        borderRadius: '6px',
                        border: '1px solid var(--border)',
                        background: 'var(--surface-dark, #0d0d14)',
                        fontSize: '0.75rem',
                        color: 'var(--muted)',
                      }}>
                        <span style={{
                          width: '18px', height: '18px', borderRadius: '50%',
                          background: '#2a2a45', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', flexShrink: 0, fontWeight: 700, fontSize: '0.65rem',
                        }}>{idx + 1}</span>
                        {st.instruction}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Completion banner */}
              {scenComplete && (
                <div style={{
                  background: 'rgba(16,185,129,0.07)',
                  border: '1px solid rgba(16,185,129,0.25)',
                  padding: '1.25rem',
                  borderRadius: '8px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <CheckCircle2 size={20} color="var(--green)" />
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--green)' }}>Modul Selesai!</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Nilai: {scenScore}%</div>
                    </div>
                  </div>
                  <button
                    className="btn-primary"
                    onClick={handleNext}
                    disabled={submitting}
                    style={{ width: 'auto', padding: '0.5rem 1.25rem', fontSize: '0.8125rem' }}
                  >
                    {submitting ? 'Menyimpan...' : currentScenarioIndex === scenarios.length - 1 ? 'Selesaikan Ujian ✓' : 'Lanjut Modul Berikutnya'}
                    <ChevronRight size={14} />
                  </button>
                </div>
              )}
            </>
          ) : null}
        </div>

        {/* Right: Interactive runner */}
        <div style={{ flex: '1 1 55%', minHeight: '400px', background: '#07070a' }}>
          {activeScenario ? (
            (() => {
              const asgmtId = assignmentIdMap[activeScenario.id] || candidateId!
              return (activeScenario.type === 'multiple-choice' || activeScenario.type === 'exam') ? (
                <div style={{ padding: '2rem' }}>
                  <CommunityQuizPlayer
                    assignmentId={asgmtId}
                    questions={questions}
                    onComplete={handleQuizComplete}
                  />
                </div>
              ) : (
                <CommunityLabRunner
                  assignmentId={asgmtId}
                  steps={steps}
                  onComplete={handleLabComplete}
                />
              )
            })()
          ) : null}
        </div>
      </div>
    </div>
  )
}
