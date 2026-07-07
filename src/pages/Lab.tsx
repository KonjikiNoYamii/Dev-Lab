import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { BookOpen, Terminal, FileQuestion, Award, Zap, ArrowLeft, CheckCircle, Bot, RefreshCw, Lightbulb, X, AlertTriangle, Info, ArrowRight, Loader2, Undo2 } from 'lucide-react'
import StepGuide from '../components/StepGuide'
import Comments from '../components/Comments'
import AIChat from '../components/AIChat'
import { LabSession, ExecResult, getLabSession, execCommand, resetLab, goToStep, submitQuiz } from '../api/lab'
import { showToast, triggerConfetti } from '../components/Toast'
import { useSound } from '../hooks/useSound'
import { highlightGlossaryTerms } from '../data/glossary'

      type LabStep = { id: string; instruction: string; why?: string; hint?: string; expectedOutput?: string; explanation?: string }
      type QuizQuestion = { question: string; options: string[]; correctIndex: number; explanation: string }
      type Config = { questions?: QuizQuestion[]; question?: string; options?: string[]; correctIndex?: number; explanation?: string; sections?: Array<{ type: string; content: any; language?: string }>; steps?: LabStep[] }

function typeLabel(type: string) {
  switch (type) {
    case 'lesson': return 'Materi'
    case 'lesson-lab': return 'Materi + Lab'
    case 'terminal-lab': return 'Lab'
    case 'multiple-choice': return 'Kuis'
    case 'exam': return 'Ujian Akhir'
    default: return type
  }
}

export default function Lab() {
  const { scenarioId } = useParams()
  const navigate = useNavigate()
  const [session, setSession] = useState<LabSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [feedbackMsg, setFeedbackMsg] = useState('')
  const [selected, setSelected] = useState<number | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [correct, setCorrect] = useState(false)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [stepResults, setStepResults] = useState<Record<string, { total: number; passed: number; checks: Array<{ type: string; label: string; passed: boolean; error?: string }> }>>({})
  const [stepChecks, setStepChecks] = useState<Array<{ type: string; label: string; passed: boolean; error?: string }>>([])

  const [userAnswers, setUserAnswers] = useState<Record<number, number>>({})
  const [quizResults, setQuizResults] = useState<Record<number, 'correct' | 'wrong' | null>>({})
  const [allSubmitted, setAllSubmitted] = useState(false)
  const [allCorrect, setAllCorrect] = useState(false)

  const [loadError, setLoadError] = useState('')
  const { playStepComplete: playStepSound } = useSound()

  useEffect(() => {
    if (!scenarioId) return
    setLoading(true)
    setLoadError('')
    setSelected(null)
    setSubmitted(false)
    setCorrect(false)
    setFeedbackMsg('')
    setUserAnswers({})
    setQuizResults({})
    setAllSubmitted(false)
    setAllCorrect(false)
    getLabSession(scenarioId)
      .then(data => {
        setSession(data)
        if (data.completed) {
          if (data.terminalLab) setFeedbackMsg('Lab sudah selesai!')
          else { setSubmitted(true); setCorrect(true) }
        }
        setStepResults(data.stepResults || {})
        setLoading(false)
      })
      .catch((err) => {
        if (err.message === 'unauthorized') {
          navigate('/login')
          return
        }
        setLoadError(err.message || 'Gagal memuat lab')
        setLoading(false)
      })
  }, [scenarioId, navigate])

  async function handleCommand(command: string): Promise<string> {
    if (!scenarioId) return ''
    try {
      const result: ExecResult = await execCommand(scenarioId, command)
      setSession(prev => {
        if (!prev) return prev
        return { ...prev, state: { ...prev.state, prompt: result.prompt, stepIndex: result.stepIndex, totalSteps: result.totalSteps, currentStep: result.currentStep, completed: result.labComplete } }
      })
      if (result.stepResults) setStepResults(result.stepResults)
      if (result.stepChecks) setStepChecks(result.stepChecks)
      setValidationErrors(result.validationErrors || [])
      if (result.stepComplete && !result.labComplete) {
        setFeedbackMsg(`Langkah ${result.stepIndex}/${result.totalSteps} selesai!`)
        setValidationErrors([])
        setTimeout(() => setFeedbackMsg(''), 3000)
        playStepSound()
      }
      if (result.labComplete) {
        setFeedbackMsg('Selamat! Lab selesai!')
        showToast(`Selamat! Lab selesai! +${session?.xpReward || 0} XP`, 'xp', session?.xpReward, 'complete')
        triggerConfetti()
      }
      return result.output
    } catch (e: any) { return e.message || 'Error' }
  }

  async function handleReset() {
    if (!scenarioId) return
    await resetLab(scenarioId)
    setFeedbackMsg(''); setSelected(null); setSubmitted(false); setCorrect(false); setValidationErrors([]); setStepResults({})
    setUserAnswers({}); setQuizResults({}); setAllSubmitted(false); setAllCorrect(false)
    const data = await getLabSession(scenarioId)
    setSession(data)
  }

  async function handleGoToStep(stepIndex: number) {
    if (!scenarioId) return
    await goToStep(scenarioId, stepIndex)
    setFeedbackMsg(''); setValidationErrors([])
    const data = await getLabSession(scenarioId)
    setSession(data)
    setStepResults(data.stepResults || {})
  }

  async function handleMarkCompleteAndNext() {
    if (!scenarioId || !session) return
    await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenarioId, score: 100 }) })
    if (session.nextScenarioId) navigate(`/lab/${session.nextScenarioId}`)
    else navigate(`/modules/${session.trackSlug}`, { state: { moduleId: session.moduleId } })
  }

  async function handleSubmitMC() {
    if (selected === null || !session || correct) return
    const { score: serverScore } = await submitQuiz(scenarioId!, [selected])
    const isCorrect = serverScore === 100
    setCorrect(isCorrect)
    setSubmitted(true)
    if (isCorrect) {
      await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenarioId, score: 100 }) })
      setFeedbackMsg(`Benar! +${session.xpReward} XP`)
      showToast(`Benar! +${session.xpReward} XP`, 'xp', session.xpReward, 'quizCorrect')
    } else {
      setFeedbackMsg('Belum tepat, coba lagi!')
      showToast('Belum tepat', 'info', undefined, 'quizWrong')
    }
  }

  async function handleSubmitQuizSet() {
    if (!session) return
    const allAnswers: number[] = []
    const questions = (session.config as Config).questions || []
    for (let i = 0; i < questions.length; i++) {
      allAnswers.push(userAnswers[i] ?? -1)
    }
    const { score: serverScore, results: serverResults, correctCount } = await submitQuiz(scenarioId!, allAnswers)
    const results: Record<number, 'correct' | 'wrong'> = {}
    for (const [idx, correct] of Object.entries(serverResults)) {
      results[Number(idx)] = correct ? 'correct' : 'wrong'
    }
    setQuizResults(results)
    setAllSubmitted(true)
    await fetch('/api/progress', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ scenarioId, score: serverScore }) })
    if (correctCount === questions.length) {
      setAllCorrect(true)
      setFeedbackMsg(`Semua benar! Skor ${serverScore}/100! +${session.xpReward} XP`)
      showToast(`Semua benar! +${session.xpReward} XP`, 'xp', session.xpReward, 'quizCorrect')
    } else {
      setFeedbackMsg(`Skor: ${serverScore}/100. ${questions.length - correctCount} jawaban belum tepat, coba lagi.`)
      showToast('Ada yang salah, coba lagi', 'info', undefined, 'quizWrong')
    }
  }

  if (loading) return (
    <div>
      <header className="app-header">
        <div className="app-header-left"><div className="app-header-logo" onClick={() => navigate('/dashboard')}><Zap size={20} color="var(--yellow)" /><span>DevLab Academy</span></div></div>
      </header>
      <div className="loading-state">
        <Loader2 size={32} className="spinner" />
        <p>Memuat lab...</p>
      </div>
    </div>
  )

  if (loadError) return (
    <div>
      <header className="app-header">
        <div className="app-header-left"><div className="app-header-logo" onClick={() => navigate('/dashboard')}><Zap size={20} color="var(--yellow)" /><span>DevLab Academy</span></div></div>
      </header>
      <div className="loading-state">
        <AlertTriangle size={32} color="var(--red)" />
        <p style={{ color: 'var(--red)' }}>{loadError}</p>
        <button className="btn-primary" onClick={() => window.location.reload()} style={{ width: 'auto', marginTop: '1rem' }}>
          <RefreshCw size={14} /> Coba Lagi
        </button>
      </div>
    </div>
  )

  if (!session) return null

  const config = session.config as Config
  const isLesson = session.type === 'lesson' || session.type === 'lesson-lab'
  const isExam = session.type === 'exam'
  const hasExamSteps = isExam && (config.steps || []).length > 0

  // ── LESSON / MATERI ──
  if (isLesson) {
    return (
      <>
        <header className="app-header">
          <div className="app-header-left">
            <button className="btn-text" onClick={() => navigate(`/modules/${session.trackSlug}`, { state: { moduleId: session.moduleId } })}><ArrowLeft size={14} /> Kembali</button>
            <span style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginLeft: '0.5rem' }}>{session.title}</span>
          </div>
          <div className="app-header-right">
            <span className="header-level" style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem' }}><BookOpen size={12} /> {typeLabel(session.type)}</span>
            {session.type === 'lesson-lab' && <button onClick={handleReset} className="btn-text"><RefreshCw size={14} /> Reset</button>}
          </div>
        </header>

        <div className="container narrow">
          <h1>{session.title}</h1>
          <p className="subtitle">{session.desc}</p>

          {config.sections?.map((sec, i) => {
            if (sec.type === 'text') return <div key={i} className="lesson-section lesson-text" dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(sec.content).replace(/\n/g, '<br/>') }} />
            if (sec.type === 'note') return <div key={i} className="lesson-note"><Lightbulb size={16} color="var(--yellow)" style={{ flexShrink: 0 }} /> <span dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(sec.content) }} /></div>
            if (sec.type === 'tip') return <div key={i} className="lesson-tip"><CheckCircle size={16} color="var(--green)" /> <span dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(sec.content) }} /></div>
            if (sec.type === 'warning') return <div key={i} className="lesson-warning"><AlertTriangle size={16} color="var(--orange)" /> <span dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(sec.content) }} /></div>
            if (sec.type === 'info') return <div key={i} className="lesson-info"><Info size={16} color="var(--blue-bright)" /> <span dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(sec.content) }} /></div>
            if (sec.type === 'code') return <pre key={i} className="lesson-code" data-lang={sec.language || ''}><code>{sec.content}</code></pre>
            if (sec.type === 'subtitle') return <h3 key={i} className="lesson-subtitle">{sec.content}</h3>
            if (sec.type === 'table') {
              const t = sec.content as { headers: string[]; rows: string[][] }
              return (
                <div key={i} className="lesson-table-wrapper">
                  <table className="lesson-table">
                    <thead><tr>{t.headers.map((h: string, j: number) => <th key={j} dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(h) }} />)}</tr></thead>
                    <tbody>{t.rows.map((r: string[], j: number) => <tr key={j}>{r.map((c: string, k: number) => <td key={k} dangerouslySetInnerHTML={{ __html: highlightGlossaryTerms(c) }} />)}</tr>)}</tbody>
                  </table>
                </div>
              )
            }
            if (sec.type === 'grid') {
              const items = sec.content as Array<{ title: string; desc: string; icon?: string }>
              return (
                <div key={i} className="lesson-grid">
                  {items.map((item: any, j: number) => (
                    <div key={j} className="lesson-grid-card">
                      <div className="lesson-grid-icon">{item.icon || '📦'}</div>
                      <div className="lesson-grid-title">{item.title}</div>
                      <div className="lesson-grid-desc">{item.desc}</div>
                    </div>
                  ))}
                </div>
              )
            }
            if (sec.type === 'flow') {
              const items = sec.content as string[]
              return (
                <div key={i} className="lesson-flow">
                  {items.map((label: string, j: number) => (
                    <span key={j} className="lesson-flow-item">
                      <span className="lesson-flow-box">{label}</span>
                      {j < items.length - 1 && <ArrowRight size={16} className="lesson-flow-arrow" />}
                    </span>
                  ))}
                </div>
              )
            }
            return null
          })}

          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button className="btn-primary" onClick={handleMarkCompleteAndNext} style={{ width: 'auto', padding: '0.625rem 1.25rem' }}>
              Selanjutnya <ArrowRight size={16} />
            </button>
          </div>

          {session.type === 'lesson-lab' && (
            <div className="lab-terminal-container" style={{ marginTop: '2rem' }}>
              <div className="lab-layout">
                <div className="lab-sidebar">
                  <StepGuide
                    steps={(config.steps || []) as any}
                    currentIndex={session.state?.stepIndex || 0}
                    scenarioId={scenarioId!}
                    labCompleted={session.state?.completed || false}
                    validationErrors={validationErrors}
                    stepResults={stepResults}
                    onGoToStep={handleGoToStep}
                    stepChecks={stepChecks}
                  />
                  {feedbackMsg && (
                    <div style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem', color: feedbackMsg.includes('Selamat') || feedbackMsg.includes('selesai') ? 'var(--green)' : 'var(--red)' }}>
                      {feedbackMsg}
                    </div>
                  )}
                </div>
                <div className="lab-main">
                  <LabTerminal
                    prompt={session.state?.prompt || 'root@devlab:~$'}
                    onCommand={handleCommand}
                    disabled={session.state?.completed || false}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <Comments scenarioId={scenarioId!} />
        <AIChat scenarioId={scenarioId!} />
      </>
    )
  }

  // ── MULTIPLE CHOICE / EXAM ──
  if (!session.terminalLab) {
    return (
      <>
        <header className="app-header">
          <div className="app-header-left">
            <button className="btn-text" onClick={() => navigate(`/modules/${session.trackSlug}`, { state: { moduleId: session.moduleId } })}><ArrowLeft size={14} /> Kembali</button>
            <span style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginLeft: '0.5rem' }}>{session.title}</span>
          </div>
          <div className="app-header-right">
            <span className="header-level" style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem', background: isExam ? 'linear-gradient(135deg, var(--purple), var(--blue-bright))' : undefined, color: isExam ? '#fff' : undefined }}>
              {isExam ? <Award size={12} /> : <FileQuestion size={12} />} {typeLabel(session.type)}
            </span>
            <button onClick={handleReset} className="btn-text"><RefreshCw size={14} /> Reset</button>
          </div>
        </header>

        <div className={`container narrow ${isExam ? 'exam-container' : ''}`}>
          <div className="tags">
            <span className={`tag ${isExam ? 'tag-exam' : ''}`}>{isExam ? <Award size={12} /> : <FileQuestion size={12} />} {typeLabel(session.type)}</span>
            <span className="tag">{session.xpReward} XP</span>
          </div>

          <h1>{session.title}</h1>
          <p className="subtitle">{session.desc}</p>

          <div className="card instructions" style={{ marginTop: '1.5rem' }}>
            <h3>Instruksi</h3>
            <pre>{session.instructions}</pre>
          </div>

          {config.questions && config.questions.length > 0 ? (
            <QuizSection questions={config.questions} allSubmitted={allSubmitted} allCorrect={allCorrect} quizResults={quizResults} userAnswers={userAnswers} setUserAnswers={setUserAnswers} onSubmit={handleSubmitQuizSet} />
          ) : config.question && (
            <div className="card" style={{ marginTop: '1.5rem' }}>
              <h3 style={{ fontSize: '1rem', color: 'var(--fg)', fontWeight: 600, marginBottom: '1rem' }}>{config.question}</h3>
              <div className="options">
                {config.options?.map((opt, i) => {
                  let cls = 'option'
                  if (correct) cls += ' disabled'
                  else if (submitted) {
                    if (i === config.correctIndex) cls += ' correct'
                    else if (i === selected && !correct) cls += ' wrong'
                    else cls += ' disabled'
                  } else if (i === selected) cls += ' selected'
                  return (
                    <div key={i} className={cls} onClick={() => {
                      if (correct) return
                      setSelected(i)
                      if (submitted) setSubmitted(false)
                    }}>
                      <span className="option-letter">{String.fromCharCode(65 + i)}</span>
                      <pre className="option-text">{opt}</pre>
                    </div>
                  )
                })}
              </div>
              {!correct && <button className="btn-primary" disabled={selected === null} onClick={handleSubmitMC} style={{ marginTop: '0.5rem' }}>Submit Jawaban</button>}
            </div>
          )}

          {feedbackMsg && allSubmitted && (
            <div className={`feedback ${allCorrect ? 'feedback-correct' : 'feedback-wrong'} ${isExam ? 'feedback-exam' : ''}`}>
              <div className="feedback-icon">{allCorrect ? <Award size={20} /> : <X size={20} />}</div>
              <div>
                <strong>{allCorrect ? `${isExam ? 'Ujian selesai!' : 'Semua benar!'} +${session.xpReward} XP` : 'Belum tepat semua'}</strong>
                <p>{allCorrect ? isExam ? 'Selamat! Anda lulus ujian akhir modul ini.' : 'Kuis selesai! Lanjut ke materi berikutnya.' : 'Cek feedback di atas, perbaiki jawaban yang salah.'}</p>
              </div>
            </div>
          )}

          {feedbackMsg && !allSubmitted && !config.questions && (
            <div className={`feedback ${correct ? 'feedback-correct' : 'feedback-wrong'}`}>
              <div className="feedback-icon">{correct ? <CheckCircle size={20} /> : <X size={20} />}</div>
              <div>
                <strong>{correct ? `Benar! +${session.xpReward} XP` : 'Belum tepat'}</strong>
                <p>{config.explanation}</p>
              </div>
            </div>
          )}

          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
            <button className="btn-primary" disabled={!allCorrect && !correct} onClick={handleMarkCompleteAndNext} style={{ width: 'auto', padding: '0.625rem 1.25rem' }}>
              Selanjutnya <ArrowRight size={16} />
            </button>
          </div>
        </div>

        <Comments scenarioId={scenarioId!} />
        <AIChat scenarioId={scenarioId!} />
      </>
    )
  }

  // ── TERMINAL LAB ──
  // For exam with lab steps: two-phase rendering (terminal + quiz)
  if (isExam && hasExamSteps) {
    const labDone = session.state?.completed || false
    const questions = config.questions || []
    const quizDone = questions.length === 0 || allCorrect
    const examAllDone = labDone && quizDone

    return (
      <>
        <header className="app-header">
          <div className="app-header-left">
            <button className="btn-text" onClick={() => navigate(`/modules/${session.trackSlug}`, { state: { moduleId: session.moduleId } })}><ArrowLeft size={14} /> Kembali</button>
            <span style={{ fontSize: '0.8125rem', fontWeight: 500, marginLeft: '0.5rem' }}>{session.title}</span>
          </div>
          <div className="app-header-right">
            <span className="header-level" style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem', background: 'linear-gradient(135deg, var(--purple), var(--blue-bright))', color: '#fff' }}>
              <Award size={12} /> {typeLabel(session.type)}
            </span>
            <button onClick={handleReset} className="btn-text"><RefreshCw size={14} /> Reset</button>
          </div>
        </header>

        <div className="exam-container">
          <div className="tags" style={{ padding: '0 1.5rem', marginTop: '0.75rem' }}>
            <span className="tag tag-exam"><Award size={12} /> {typeLabel(session.type)}</span>
            <span className="tag">{session.xpReward} XP</span>
          </div>

          <h1 style={{ padding: '0 1.5rem' }}>{session.title}</h1>
          <p className="subtitle" style={{ padding: '0 1.5rem' }}>{session.desc}</p>

          {/* Phase 1: Lab Terminal */}
          <div className="lab-terminal-container" style={{ borderTop: labDone ? '2px solid var(--green)' : 'none' }}>
            <div className="lab-layout">
              <div className="lab-sidebar">
                <StepGuide
                  steps={(config.steps || []) as any}
                  currentIndex={session.state?.stepIndex || 0}
                  scenarioId={scenarioId!}
                  labCompleted={labDone}
                  validationErrors={validationErrors}
                  stepResults={stepResults}
                  onGoToStep={handleGoToStep}
                  stepChecks={stepChecks}
                />
                {feedbackMsg && !allSubmitted && (
                  <div style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem', color: feedbackMsg.includes('Selamat') || feedbackMsg.includes('selesai') ? 'var(--green)' : 'var(--red)' }}>
                    {feedbackMsg}
                  </div>
                )}
              </div>
              <div className="lab-main">
                <LabTerminal
                  prompt={session.state?.prompt || 'root@devlab:~$'}
                  onCommand={handleCommand}
                  disabled={labDone}
                />
              </div>
            </div>
          </div>

          {/* Phase 2: Quiz (shown after lab is complete) */}
          {labDone && questions.length > 0 && (
            <div className="container narrow" style={{ marginTop: '2rem' }}>
              <div className="card" style={{ borderTop: '3px solid var(--purple)' }}>
                <h3 style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <FileQuestion size={18} /> Soal Ujian
                </h3>
                <QuizSection questions={questions} allSubmitted={allSubmitted} allCorrect={allCorrect} quizResults={quizResults} userAnswers={userAnswers} setUserAnswers={setUserAnswers} onSubmit={handleSubmitQuizSet} />
              </div>
            </div>
          )}

          {/* Exam completion feedback */}
          {feedbackMsg && allSubmitted && (
            <div className="container narrow" style={{ marginTop: '1rem' }}>
              <div className={`feedback feedback-exam`}>
                <div className="feedback-icon">{allCorrect ? <Award size={20} /> : <X size={20} />}</div>
                <div>
                  <strong>{allCorrect ? `Ujian selesai! +${session.xpReward} XP` : 'Belum tepat semua'}</strong>
                  <p>{allCorrect ? 'Selamat! Anda lulus ujian akhir modul ini.' : 'Cek feedback di atas, perbaiki jawaban yang salah.'}</p>
                </div>
              </div>
            </div>
          )}

          {/* Next button */}
          <div style={{ marginTop: '2rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', padding: '0 1.5rem 1.5rem' }}>
            <button className="btn-primary" disabled={!examAllDone} onClick={handleMarkCompleteAndNext} style={{ width: 'auto', padding: '0.625rem 1.25rem' }}>
              Selanjutnya <ArrowRight size={16} />
            </button>
          </div>
        </div>

        <Comments scenarioId={scenarioId!} />
        <AIChat scenarioId={scenarioId!} />
      </>
    )
  }

  return (
    <>
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate(`/modules/${session.trackSlug}`, { state: { moduleId: session.moduleId } })}><ArrowLeft size={14} /> Kembali</button>
          <span style={{ fontSize: '0.8125rem', fontWeight: 500, marginLeft: '0.5rem' }}>{session.title}</span>
        </div>
        <div className="app-header-right">
          <span className="header-level" style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem' }}><Terminal size={12} /> Lab</span>
          <button onClick={handleReset} className="btn-text"><RefreshCw size={14} /> Reset</button>
        </div>
      </header>

      <div className="lab-terminal-container">
        <div className="lab-layout">
          <div className="lab-sidebar">
            <StepGuide
              steps={(config.steps || []) as any}
              currentIndex={session.state?.stepIndex || 0}
              scenarioId={scenarioId!}
              labCompleted={session.state?.completed || false}
              validationErrors={validationErrors}
              stepResults={stepResults}
              onGoToStep={handleGoToStep}
              stepChecks={stepChecks}
            />
            {feedbackMsg && (
              <div style={{ padding: '0.5rem 1rem', fontSize: '0.8125rem', color: feedbackMsg.includes('Selamat') || feedbackMsg.includes('selesai') ? 'var(--green)' : 'var(--red)' }}>
                {feedbackMsg}
              </div>
            )}
          </div>
          <div className="lab-main">
            <LabTerminal
              prompt={session.state?.prompt || 'root@devlab:~$'}
              onCommand={handleCommand}
              disabled={session.state?.completed || false}
            />
          </div>
        </div>
        <div style={{ marginTop: '1rem', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', padding: '0 1rem 1rem' }}>
          <button className="btn-primary" disabled={!session.state?.completed} onClick={handleMarkCompleteAndNext} style={{ width: 'auto', padding: '0.625rem 1.25rem' }}>
            Selanjutnya <ArrowRight size={16} />
          </button>
        </div>
      </div>

      <Comments scenarioId={scenarioId!} />
      <AIChat scenarioId={scenarioId!} />
    </>
  )
}

function QuizSection({ questions, allSubmitted, allCorrect, quizResults, userAnswers, setUserAnswers, onSubmit }: {
  questions: QuizQuestion[]; allSubmitted: boolean; allCorrect: boolean;
  quizResults: Record<number, 'correct' | 'wrong' | null>; userAnswers: Record<number, number>;
  setUserAnswers: (fn: (prev: Record<number, number>) => Record<number, number>) => void;
  onSubmit: () => void;
}) {
  return (
    <>
      {questions.map((q, qi) => {
        const isCorrect = quizResults[qi] === 'correct'
        const isWrong = quizResults[qi] === 'wrong'
        const selectedAns = userAnswers[qi]
        return (
          <div key={qi} style={{ marginBottom: qi < questions.length - 1 ? '2rem' : 0, paddingBottom: qi < questions.length - 1 ? '2rem' : 0, borderBottom: qi < questions.length - 1 ? '1px solid var(--border)' : 'none' }}>
            <h3 style={{ fontSize: '1rem', color: 'var(--fg)', fontWeight: 600, marginBottom: '1rem' }}>
              {qi + 1}. {q.question}
            </h3>
            <div className="options">
              {q.options.map((opt, oi) => {
                let cls = 'option'
                if (allCorrect) cls += ' disabled'
                else if (allSubmitted) {
                  if (oi === q.correctIndex) cls += ' correct'
                  else if (oi === selectedAns && isWrong) cls += ' wrong'
                  else cls += ' disabled'
                } else if (oi === selectedAns) cls += ' selected'
                return (
                  <div key={oi} className={cls} onClick={() => {
                    if (allSubmitted) return
                    setUserAnswers(prev => ({ ...prev, [qi]: oi }))
                  }}>
                    <span className="option-letter">{String.fromCharCode(65 + oi)}</span>
                    <pre className="option-text">{opt}</pre>
                  </div>
                )
              })}
            </div>
            {allSubmitted && (
              <div style={{ marginTop: '0.75rem', padding: '0.75rem', borderRadius: '0.5rem', background: isCorrect ? 'rgba(34,197,94,0.1)' : 'rgba(239,68,68,0.1)', border: `1px solid ${isCorrect ? 'var(--green)' : 'var(--red)'}` }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                  {isCorrect ? <CheckCircle size={16} color="var(--green)" /> : <X size={16} color="var(--red)" />}
                  <strong style={{ color: isCorrect ? 'var(--green)' : 'var(--red)', fontSize: '0.875rem' }}>
                    {isCorrect ? 'Benar!' : 'Salah'}
                  </strong>
                </div>
                <p style={{ margin: 0, fontSize: '0.8125rem', color: 'var(--muted)' }}>{q.explanation}</p>
              </div>
            )}
          </div>
        )
      })}
      {!allCorrect && (
        <button className="btn-primary" disabled={Object.keys(userAnswers).length < questions.length} onClick={onSubmit} style={{ marginTop: '0.5rem' }}>
          Submit Semua Jawaban
        </button>
      )}
    </>
  )
}

function LabTerminal({ prompt, onCommand, disabled }: { prompt: string; onCommand: (cmd: string) => Promise<string>; disabled: boolean }) {
  const [lines, setLines] = useState<{ type: string; text: string }[]>([
    { type: 'system', text: 'DevLab Academy - Terminal Lab' },
    { type: 'system', text: 'Ketik perintah Linux di bawah untuk menyelesaikan lab.' },
    { type: 'system', text: '' },
  ])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const [running, setRunning] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  function focusInput() {
    inputRef.current?.focus()
  }

  useEffect(() => {
    if (!disabled) focusInput()
  }, [disabled])

  useEffect(() => {
    if (!running) focusInput()
  }, [lines.length, running])

  async function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && input.trim()) {
      const cmd = input.trim()
      setLines(prev => [...prev, { type: 'input', text: `${prompt}${cmd}` }])
      setHistory(prev => [...prev, cmd])
      setHistoryIdx(-1)
      setInput('')
      setRunning(true)
      const output = await onCommand(cmd)
      if (output) {
        setLines(prev => [...prev, ...output.split('\n').map(l => ({ type: l.toLowerCase().includes('error') ? 'error' : 'output', text: l }))])
      }
      setRunning(false)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (history.length > 0) {
        const newIdx = historyIdx < history.length - 1 ? historyIdx + 1 : historyIdx
        setHistoryIdx(newIdx)
        setInput(history[history.length - 1 - newIdx] || '')
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIdx > 0) {
        const newIdx = historyIdx - 1
        setHistoryIdx(newIdx)
        setInput(history[history.length - 1 - newIdx] || '')
      } else {
        setHistoryIdx(-1)
        setInput('')
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      setLines([])
    }
  }

  return (
    <div className="terminal-wrapper" onClick={focusInput}>
      <div className="terminal-bar">
        <span className="terminal-dot red" />
        <span className="terminal-dot yellow" />
        <span className="terminal-dot green" />
        <span className="terminal-title"><Terminal size={12} /> Terminal</span>
      </div>
      <div className="terminal-content">
        {lines.map((line, i) => (
          <div key={i} className={`terminal-line ${line.type === 'input' ? 'terminal-input' : line.type === 'error' ? 'terminal-error' : 'terminal-output'}`}>
            <pre>{line.text}</pre>
          </div>
        ))}
        {!disabled && !running && (
          <div className="terminal-input-line">
            <span className="terminal-prompt">{prompt}</span>
            <input
              ref={inputRef}
              className="terminal-input"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              autoFocus
              spellCheck={false}
            />
          </div>
        )}
      </div>
    </div>
  )
}
