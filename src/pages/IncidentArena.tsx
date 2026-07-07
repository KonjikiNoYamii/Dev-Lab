import { useState, useRef, useEffect } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Terminal, Zap, ArrowLeft, CheckCircle, XCircle, AlertTriangle, Loader2, Lightbulb, Flag, Clock, Sun, Moon } from 'lucide-react'
import { useAuth } from '../api/auth'
import { useTheme } from '../hooks/useTheme'
import { startIncident, execIncidentCommand, finishIncident, getIncidentHint, getIncidentDetail } from '../api/incident'
import type { IncidentDetail, StartResult, ExecResult, FinishResult } from '../api/incident'

export default function IncidentArena() {
  const { slug } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { theme, toggle } = useTheme()

  const [scenario, setScenario] = useState<IncidentDetail | null>(null)
  const [attempt, setAttempt] = useState<StartResult | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [lines, setLines] = useState<{ type: string; text: string }[]>([])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const [running, setRunning] = useState(false)
  const [checks, setChecks] = useState<ExecResult['checks']>([])
  const [allPassed, setAllPassed] = useState(false)
  const [startTime, setStartTime] = useState(0)
  const [timeSpent, setTimeSpent] = useState(0)
  const [finishing, setFinishing] = useState(false)
  const [result, setResult] = useState<FinishResult | null>(null)

  const [hint, setHint] = useState('')
  const [hintNum, setHintNum] = useState(0)
  const [hintTotal, setHintTotal] = useState(0)
  const [showHint, setShowHint] = useState(false)
  const [hintLoading, setHintLoading] = useState(false)

  const [autoSubmitCountdown, setAutoSubmitCountdown] = useState(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const termRef = useRef<HTMLDivElement>(null)
  const startedRef = useRef(false)
  const allPassedRef = useRef(false)

  useEffect(() => {
    init()
  }, [slug])

  useEffect(() => {
    if (!result && startTime) {
      const interval = setInterval(() => {
        const elapsed = Math.floor((Date.now() - startTime) / 1000)
        setTimeSpent(elapsed)
        if (scenario?.timeLimit && elapsed >= scenario.timeLimit && !finishing) {
          handleFinish()
        }
      }, 1000)
      return () => clearInterval(interval)
    }
  }, [startTime, result, scenario?.timeLimit])

  useEffect(() => {
    if (termRef.current) {
      termRef.current.scrollTop = termRef.current.scrollHeight
    }
  }, [lines])

  useEffect(() => {
    if (allPassed && !finishing && !result) {
      const countdown = 3
      setAutoSubmitCountdown(countdown)
      const timer = setInterval(() => {
        setAutoSubmitCountdown(prev => {
          if (prev <= 1) {
            clearInterval(timer)
            handleFinish()
            return 0
          }
          return prev - 1
        })
      }, 1000)
      return () => clearInterval(timer)
    }
  }, [allPassed])

  async function init() {
    if (!slug) return
    setLoading(true)
    setError('')
    setResult(null)
    setAllPassed(false)
    setAllPassed(false)
    setAutoSubmitCountdown(0)
    try {
      const detail = await getIncidentDetail(slug)
      setScenario(detail)

      const res = await startIncident(slug)
      setAttempt(res)
      setLines([
        { type: 'system', text: '' },
        { type: 'system', text: `╔══════════════════════════════════════╗` },
        { type: 'system', text: `║  ${detail.title.padEnd(37)}║` },
        { type: 'system', text: `╚══════════════════════════════════════╝` },
        { type: 'system', text: '' },
        { type: 'system', text: detail.description },
        { type: 'system', text: '' },
        { type: 'system', text: 'Gunakan perintah Linux untuk mendiagnosis dan memperbaiki masalah.' },
        { type: 'system', text: 'Ketik "help" untuk daftar perintah yang tersedia.' },
        { type: 'system', text: '' },
      ])
      setTimeSpent(res.timeSpent || 0)
    } catch (e: any) {
      setError(e.message || 'Gagal memuat skenario')
    }
    setLoading(false)
    setTimeout(() => inputRef.current?.focus(), 100)
  }

  async function handleCommand(cmd: string) {
    if (!attempt) return

    if (!startedRef.current) {
      startedRef.current = true
      setStartTime(Date.now())
    }

    setLines(prev => [...prev, { type: 'input', text: `root@incident:~$${cmd}` }])
    setHistory(prev => [...prev, cmd])
    setHistoryIdx(-1)
    setInput('')
    setRunning(true)

    try {
      const res: ExecResult = await execIncidentCommand(attempt.attemptId, cmd)
      if (res.output) {
        setLines(prev => [...prev, ...res.output.split('\n').map((l: string) => ({
          type: l.toLowerCase().includes('error') ? 'error' : 'output',
          text: l,
        }))])
      }
      if (res.checks) {
        setChecks(res.checks)
        const passed = res.allPassed
        allPassedRef.current = passed
        setAllPassed(passed)
      }
    } catch (err: any) {
      setLines(prev => [...prev, { type: 'error', text: err.message || 'Error' }])
    }
    setRunning(false)
  }

  async function handleFinish() {
    if (!attempt || finishing) return
    window.removeEventListener('keydown', handleKeyDown_global)
    setFinishing(true)
    try {
      const currentSession = Math.floor((Date.now() - startTime) / 1000)
      const totalTime = (attempt.timeSpent || 0) + currentSession
      const res = await finishIncident(attempt.attemptId, totalTime)
      setResult(res)
    } catch (e: any) {
      setLines(prev => [...prev, { type: 'error', text: e.message || 'Gagal menyelesaikan' }])
    }
    setFinishing(false)
  }

  async function handleHint() {
    if (!attempt || hintLoading) return
    setHintLoading(true)
    try {
      const res = await getIncidentHint(attempt.attemptId)
      setHint(res.hint)
      setHintNum(res.hintNumber)
      setHintTotal(res.totalHints)
      setShowHint(true)
      setTimeout(() => setShowHint(false), 15000)
    } catch (e: any) {
      setLines(prev => [...prev, { type: 'error', text: e.message || 'Gagal mengambil petunjuk' }])
    }
    setHintLoading(false)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (result) return
    if (e.ctrlKey && e.key === 'h') {
      e.preventDefault()
      handleHint()
      return
    }
    if (e.key === 'Enter' && input.trim()) {
      handleCommand(input.trim())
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

  function handleKeyDown_global(e: KeyboardEvent) {
    if (result) return
    if (e.ctrlKey && e.key === 'h') {
      e.preventDefault()
      handleHint()
    }
  }

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown_global)
    return () => window.removeEventListener('keydown', handleKeyDown_global)
  }, [attempt, result, hintLoading])

  function formatTime(sec: number): string {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  function getTimerClass(): string {
    if (!scenario?.timeLimit) return ''
    const pct = timeSpent / scenario.timeLimit
    if (pct >= 1) return 'timer-critical'
    if (pct >= 0.8) return 'timer-warning'
    return ''
  }

  const diffLabel: Record<string, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' }

  if (loading) return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/incidents')}><ArrowLeft size={14} /> Kembali</button>
        </div>
      </header>
      <div className="loading-state"><Loader2 size={32} className="spinner" /><p>Memuat skenario...</p></div>
    </div>
  )

  if (error) return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/incidents')}><ArrowLeft size={14} /> Kembali</button>
        </div>
      </header>
      <div className="loading-state"><AlertTriangle size={32} color="var(--red)" /><p style={{ color: 'var(--red)' }}>{error}</p></div>
    </div>
  )

  if (result) {
    const hintPenalty = (result.hintsUsed || 0) * 8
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
            <button className="btn-text" onClick={() => navigate('/incidents')}><ArrowLeft size={14} /> Skenario</button>
            <button className="theme-toggle" onClick={toggle} title="Toggle theme">{theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}</button>
          </div>
        </header>
        <div className="container narrow" style={{ paddingTop: '2rem' }}>
          <div className="card" style={{ padding: '2rem', textAlign: 'center' }}>
            <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>
              {result.score >= 80 ? '🏆' : result.score >= 50 ? '⭐' : '💪'}
            </div>
            <h2>{result.score >= 80 ? 'Luar Biasa!' : result.score >= 50 ? 'Bagus!' : 'Terus Belajar!'}</h2>
            <p className="subtitle" style={{ marginTop: '0.25rem' }}>{scenario?.title}</p>

            <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', margin: '2rem 0' }}>
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--green)' }}>{result.score}</div>
                <div className="subtitle">Skor</div>
              </div>
              <div style={{ width: 1, background: 'var(--border)' }} />
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--blue-bright)' }}>{result.passedChecks}/{result.totalChecks}</div>
                <div className="subtitle">Cek</div>
              </div>
              <div style={{ width: 1, background: 'var(--border)' }} />
              <div>
                <div style={{ fontSize: '2.5rem', fontWeight: 700, color: 'var(--yellow)' }}>{result.xpEarned > 0 ? `+${result.xpEarned}` : '0'}</div>
                <div className="subtitle">XP</div>
              </div>
            </div>

            <div style={{ background: 'var(--surface-2)', borderRadius: 'var(--radius)', padding: '1rem', marginBottom: '1.5rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.75rem', fontWeight: 600 }}>RINCIAN SKOR</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                <span style={{ fontSize: '0.8125rem' }}>Skor Dasar</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{result.baseScore}%</span>
              </div>
              {result.hintsUsed > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                  <span style={{ fontSize: '0.8125rem', color: 'var(--yellow)' }}>Petunjuk ({result.hintsUsed}x)</span>
                  <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: 'var(--red)' }}>-{hintPenalty}</span>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                <span style={{ fontSize: '0.8125rem' }}>Kualitas</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>{result.qualityScore}%</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.375rem' }}>
                <span style={{ fontSize: '0.8125rem' }}>Bonus Waktu</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600, color: result.timeBonus > 0 ? 'var(--green)' : undefined }}>{result.timeBonus > 0 ? `+${result.timeBonus}` : '0'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '0.375rem', borderTop: '1px solid var(--border)' }}>
                <span style={{ fontSize: '0.8125rem', fontWeight: 600 }}>Total Skor</span>
                <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--green)' }}>{result.score}</span>
              </div>
            </div>

            <div style={{ marginBottom: '1.5rem', textAlign: 'left' }}>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.5rem', fontWeight: 600 }}>VALIDASI</div>
              {result.checks.map((c: any) => (
                <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.375rem 0' }}>
                  {c.passed ? <CheckCircle size={14} color="var(--green)" /> : <XCircle size={14} color="var(--red)" />}
                  <span style={{ fontSize: '0.8125rem', color: c.passed ? 'var(--fg)' : 'var(--muted)' }}>{c.label}</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--muted)' }}>+{c.earned}</span>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button className="btn-primary" onClick={() => navigate('/incidents')} style={{ width: 'auto', padding: '0.5rem 1.5rem' }}>
                <ArrowLeft size={14} /> Skenario Lain
              </button>
              <button className="btn-text" onClick={() => navigate('/dashboard')} style={{ padding: '0.5rem 1.5rem' }}>
                Dashboard
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/incidents')}><ArrowLeft size={14} /> Skenario</button>
        </div>
        <div className="app-header-right">
          <span style={{
            fontSize: '0.75rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.25rem',
            color: getTimerClass() === 'timer-critical' ? 'var(--red)' : getTimerClass() === 'timer-warning' ? 'var(--yellow)' : 'var(--muted)',
            animation: getTimerClass() === 'timer-critical' ? 'pulse 1s ease-in-out infinite' : undefined,
            fontWeight: getTimerClass() ? 600 : undefined,
          }}>
            <Clock size={12} /> {formatTime(timeSpent)}{scenario?.timeLimit ? ` / ${formatTime(scenario.timeLimit)}` : ''}
          </span>
          <button className="btn-text" onClick={handleHint} disabled={hintLoading || !!result} title="Petunjuk (Ctrl+H)">
            <Lightbulb size={14} /> {hintNum > 0 ? `Petunjuk ${hintNum}/${hintTotal}` : 'Petunjuk'}
          </button>
          <button className="btn-primary" onClick={handleFinish} disabled={finishing || !!result} style={{ width: 'auto', padding: '0.375rem 0.75rem', fontSize: '0.75rem' }}>
            {finishing ? <Loader2 size={14} className="spinner" /> : <Flag size={14} />}
            Selesai
          </button>
          <button className="theme-toggle" onClick={toggle} title="Toggle theme">{theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}</button>
        </div>
      </header>

      {showHint && hint && (
        <div style={{ padding: '0.75rem 1rem', background: 'rgba(234,179,8,0.1)', borderBottom: '1px solid rgba(234,179,8,0.2)', display: 'flex', gap: '0.5rem', alignItems: 'flex-start' }}>
          <Lightbulb size={16} color="var(--yellow)" style={{ marginTop: '0.125rem', flexShrink: 0 }} />
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--yellow)' }}>Petunjuk {hintNum}/{hintTotal}: </span>
            <span style={{ fontSize: '0.8125rem' }}>{hint}</span>
          </div>
          <button className="btn-text" onClick={() => setShowHint(false)} style={{ marginLeft: 'auto', flexShrink: 0 }}>Tutup</button>
        </div>
      )}

      <div style={{ display: 'flex', minHeight: 'calc(100vh - 3.5rem)' }}>
        <div className="lab-sidebar" style={{ width: '300px', padding: '1rem', overflowY: 'auto' }}>
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
              <span className={`difficulty-badge ${scenario?.difficulty}`}>{diffLabel[scenario?.difficulty || ''] || scenario?.difficulty}</span>
              <span className="subtitle" style={{ fontSize: '0.6875rem' }}>{scenario?.track}</span>
            </div>
            <h3 style={{ fontSize: '1rem', margin: 0 }}>{scenario?.title}</h3>
          </div>

          <div style={{ marginBottom: '1rem' }}>
            <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', marginBottom: '0.5rem' }}>Validasi</div>
            {checks.length === 0 && (
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Jalankan perintah untuk memulai...</div>
            )}
            {checks.map(c => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.375rem 0', opacity: c.passed ? 1 : 0.6 }}>
                {c.passed ? <CheckCircle size={14} color="var(--green)" /> : <div style={{ width: 14, height: 14, borderRadius: '50%', border: '2px solid var(--border)' }} />}
                <span style={{ fontSize: '0.75rem', color: c.passed ? 'var(--fg)' : 'var(--muted)' }}>{c.label}</span>
              </div>
            ))}
            {allPassed && !result && (
              <div style={{ marginTop: '0.75rem', padding: '0.5rem', background: 'rgba(16,185,129,0.1)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16,185,129,0.2)', textAlign: 'center' }}>
                <CheckCircle size={16} color="var(--green)" style={{ marginBottom: '0.25rem' }} />
                <div style={{ fontSize: '0.75rem', color: 'var(--green)', fontWeight: 600 }}>Semua validasi terpenuhi!</div>
                <div style={{ fontSize: '0.6875rem', color: 'var(--muted)', marginTop: '0.25rem' }}>
                  {autoSubmitCountdown > 0 ? `Menyelesaikan otomatis dalam ${autoSubmitCountdown}...` : 'Klik "Selesai" untuk mengirim'}
                </div>
              </div>
            )}
          </div>

          <div>
            <div style={{ fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', marginBottom: '0.5rem' }}>Info</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0' }}>
                <span>Batas Waktu</span>
                <span style={{ color: 'var(--fg)' }}>{scenario?.timeLimit ? formatTime(scenario.timeLimit) : 'Tidak terbatas'}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0' }}>
                <span>Hadiah XP</span>
                <span style={{ color: 'var(--yellow)' }}>{scenario?.xpReward || 0} XP</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0.25rem 0' }}>
                <span>Perintah</span>
                <span style={{ color: 'var(--fg)' }}>{attempt?.commands.length || 0}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="lab-main" style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ flex: 1, padding: '0.75rem', display: 'flex', flexDirection: 'column' }}>
            <div className="terminal-wrapper" onClick={() => inputRef.current?.focus()} style={{ flex: 1, borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
              <div className="terminal-bar">
                <span className="terminal-dot red" />
                <span className="terminal-dot yellow" />
                <span className="terminal-dot green" />
                <span className="terminal-title"><Terminal size={12} /> Incident Shell — {scenario?.title || 'Memuat...'}</span>
              </div>
              <div className="terminal-content" ref={termRef}>
                {lines.map((line, i) => (
                  <div key={i} className={`terminal-line ${line.type === 'input' ? 'terminal-input' : line.type === 'error' ? 'terminal-error' : 'terminal-output'}`}>
                    <pre>{line.text}</pre>
                  </div>
                ))}
                {!running && !result && (
                  <div className="terminal-input-line">
                    <span className="terminal-prompt">root@incident:~$</span>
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
          </div>
        </div>
      </div>
    </div>
  )
}
