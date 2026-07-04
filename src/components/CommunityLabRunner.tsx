import { useState, useRef, useEffect } from 'react'
import { Terminal, Lightbulb, Info, AlertCircle, XCircle, Check, X } from 'lucide-react'
import { execAssignment } from '../api/community'

interface Step {
  id?: string
  instruction: string
  hint?: string
  why?: string
}

interface CommunityLabRunnerProps {
  assignmentId: string
  steps: Step[]
  onComplete: (score: number) => void
}

export default function CommunityLabRunner({ assignmentId, steps, onComplete }: CommunityLabRunnerProps) {
  const [output, setOutput] = useState<Array<{ command: string; output: string }>>([])
  const [currentInput, setCurrentInput] = useState('')
  const [stepIndex, setStepIndex] = useState(0)
  const [history, setHistory] = useState<string[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const [isComplete, setIsComplete] = useState(false)
  const [running, setRunning] = useState(false)
  const [prompt, setPrompt] = useState('user@devlab:~$')
  const [stepChecks, setStepChecks] = useState<Array<{ type: string; label: string; passed: boolean; error?: string }>>([])
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const outputRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (!running) {
      inputRef.current?.focus()
    }
  }, [running])

  useEffect(() => {
    outputRef.current?.scrollTo({ top: outputRef.current.scrollHeight, behavior: 'smooth' })
  }, [output])

  async function handleSubmit(cmd: string) {
    if (!cmd.trim() || running) return
    const trimmed = cmd.trim()
    setOutput(prev => [...prev, { command: trimmed, output: '' }])
    setHistory(prev => [...prev, trimmed])
    setHistoryIdx(-1)
    setCurrentInput('')
    setRunning(true)

    try {
      const res = await execAssignment(assignmentId, trimmed)
      setOutput(prev => {
        const updated = [...prev]
        const last = { ...updated[updated.length - 1], output: res.output }
        updated[updated.length - 1] = last
        if (res.stepComplete) {
          updated.push({ command: '', output: `✓ Step ${stepIndex + 1} passed!` })
        }
        if (res.labComplete) {
          updated.push({ command: '', output: '🏁 Lab complete! All steps finished.' })
        }
        return updated
      })
      if (res.state?.prompt) setPrompt(res.state.prompt)
      if (res.stepComplete && res.stepIndex !== undefined) {
        setStepIndex(res.stepIndex)
        setStepChecks([])
        setValidationErrors([])
      } else if (!res.labComplete) {
        setStepChecks(res.stepChecks || [])
        setValidationErrors(res.validationErrors || [])
      }
      if (res.labComplete) {
        setIsComplete(true)
        const score = Math.round(((res.stepIndex ?? steps.length) / steps.length) * 100)
        onComplete(score)
      }
    } catch (err: any) {
      setOutput(prev => {
        const updated = [...prev]
        const last = { ...updated[updated.length - 1], output: err.message || 'Error executing command' }
        updated[updated.length - 1] = last
        return updated
      })
    }
    setRunning(false)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter') {
      handleSubmit(currentInput)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (history.length > 0) {
        const newIdx = historyIdx < history.length - 1 ? historyIdx + 1 : historyIdx
        setHistoryIdx(newIdx)
        setCurrentInput(history[history.length - 1 - newIdx] || '')
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      if (historyIdx > 0) {
        const newIdx = historyIdx - 1
        setHistoryIdx(newIdx)
        setCurrentInput(history[history.length - 1 - newIdx] || '')
      } else {
        setHistoryIdx(-1)
        setCurrentInput('')
      }
    } else if (e.key === 'l' && e.ctrlKey) {
      setOutput([])
    }
  }

  return (
    <div className="community-lab-runner">
      <div className="community-step-guide">
        <div style={{ padding: '1rem' }}>
          <h3 style={{ margin: '0 0 1rem', fontSize: '0.9rem', color: '#e0e0e0' }}>
            Lab Steps ({Math.min(stepIndex + (isComplete ? 0 : 1), steps.length)}/{steps.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {steps.map((step, i) => {
              const isActive = i === stepIndex && !isComplete
              const isDone = i < stepIndex || (isComplete && i < steps.length)
              return (
                <div
                  key={step.id || i}
                  className={`step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}
                  style={{
                    padding: '0.6rem 0.75rem',
                    borderRadius: '6px',
                    background: isActive ? '#2a2a4a' : isDone ? '#1a2a1a' : 'transparent',
                    border: `1px solid ${isActive ? '#6c63ff' : isDone ? '#2a5a2a' : '#2a2a3e'}`,
                    cursor: 'pointer',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span style={{
                      width: '22px', height: '22px', borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '0.7rem', fontWeight: 700, flexShrink: 0,
                      background: isDone ? '#2ecc40' : isActive ? '#6c63ff' : '#3a3a5a',
                      color: '#fff',
                    }}>
                      {isDone ? '✓' : i + 1}
                    </span>
                    <span style={{
                      fontSize: '0.78rem', color: isActive ? '#fff' : isDone ? '#8a8' : '#aaa',
                      lineHeight: 1.3,
                    }}>
                      {step.instruction}
                    </span>
                  </div>
                  {isActive && (
                    <div style={{ marginTop: '0.5rem', padding: '0.5rem', background: '#1a1a2e', borderRadius: '4px', fontSize: '0.75rem', color: '#ccc', border: '1px solid #3a3a5e' }}>
                      <div style={{ fontWeight: 600, color: '#6c63ff', marginBottom: '0.25rem' }}>Current Step</div>
                      <div>{step.instruction}</div>
                      {step.hint && (
                        <div style={{ marginTop: '0.35rem', color: '#b8a', fontStyle: 'italic', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Lightbulb size={12} color="#b8a" /> {step.hint}
                        </div>
                      )}
                      {step.why && (
                        <div style={{ marginTop: '0.35rem', color: '#8ac', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                          <Info size={12} color="#8ac" /> {step.why}
                        </div>
                      )}
                      {stepChecks.length > 0 && !stepChecks.every(c => c.passed) && (
                        <div style={{ marginTop: '0.5rem' }}>
                          <div style={{ fontWeight: 600, color: '#ff5f56', marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                            <XCircle size={12} color="#ff5f56" /> Validasi Gagal
                          </div>
                          {stepChecks.map((c, ci) => (
                            <div key={ci} style={{
                              display: 'flex', alignItems: 'center', gap: '0.25rem',
                              padding: '0.2rem 0', color: c.passed ? 'var(--green)' : '#ff5f56',
                            }}>
                              <span style={{ display: 'flex', alignItems: 'center' }}>
                                {c.passed ? <Check size={12} color="var(--green)" /> : <X size={12} color="#ff5f56" />}
                              </span>
                              <span>{c.label || c.type}{c.error ? `: ${c.error}` : ''}</span>
                            </div>
                          ))}
                        </div>
                      )}
                      {validationErrors.length > 0 && (
                        <div style={{ marginTop: '0.35rem', color: '#ff5f56', fontStyle: 'italic' }}>
                          {validationErrors.map((err, i) => (
                            <div key={i}>{err}</div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
          {isComplete && (
            <div style={{
              marginTop: '1rem', padding: '0.75rem', borderRadius: '6px',
              background: '#1a3a1a', border: '1px solid #2ecc40', color: '#2ecc40',
              textAlign: 'center', fontWeight: 700, fontSize: '0.85rem',
            }}>
              ✓ All Steps Complete
            </div>
          )}
        </div>
      </div>

      <div className="terminal-wrapper" onClick={() => inputRef.current?.focus()}>
        <div className="terminal-bar">
          <span className="terminal-dot red" />
          <span className="terminal-dot yellow" />
          <span className="terminal-dot green" />
          <span className="terminal-title"><Terminal size={12} /> Community Lab — {assignmentId.slice(0, 8)}</span>
        </div>
        <div className="terminal-content" ref={outputRef}>
          {output.length === 0 && (
            <div className="terminal-line" style={{ color: 'var(--muted)', fontStyle: 'italic', userSelect: 'none' }}>
              Type a command to begin the lab...
            </div>
          )}
          {output.map((entry, i) => (
            <div key={i} className="terminal-line">
              {entry.command && (
                <pre>
                  <span className="terminal-prompt">{prompt}</span>
                  {entry.command}
                </pre>
              )}
              {entry.output && (
                <pre style={{
                  color: entry.output.startsWith('✓') ? 'var(--green)' : entry.output.startsWith('🏁') ? '#ffbd2e' : undefined,
                }}>
                  {entry.output}
                </pre>
              )}
            </div>
          ))}
          {running && (
            <div className="terminal-line">
              <span className="terminal-prompt">{prompt}</span>
              <span style={{ animation: 'blink 1s step-end infinite' }}>▊</span>
            </div>
          )}
          {!isComplete && !running && (
            <div className="terminal-input-line">
              <span className="terminal-prompt">{prompt}</span>
              <input
                ref={inputRef}
                className="terminal-input"
                type="text"
                value={currentInput}
                onChange={e => setCurrentInput(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                spellCheck={false}
                autoComplete="off"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
