import { useState } from 'react'
import { Bot, X, Send, Lightbulb, Info, Terminal, Eye, Copy, RefreshCw, CheckCircle, AlertTriangle, HelpCircle, Undo2 } from 'lucide-react'
import { getAIHint } from '../api/lab'

interface Step {
  id: string
  instruction: string
  why?: string
  hint?: string
  expectedOutput?: string
  explanation?: string
}

interface CheckResult {
  type: string
  label: string
  passed: boolean
  error?: string
}

interface StepResult {
  total: number
  passed: number
  checks: CheckResult[]
}

interface StepGuideProps {
  steps: Step[]
  currentIndex: number
  scenarioId: string
  labCompleted: boolean
  validationErrors?: string[]
  stepResults?: Record<string, StepResult>
  onGoToStep?: (stepIndex: number) => void
  stepChecks?: CheckResult[]
}

export default function StepGuide({ steps, currentIndex, scenarioId, labCompleted, validationErrors, stepResults, onGoToStep, stepChecks }: StepGuideProps) {
  const [aiHint, setAiHint] = useState('')
  const [hintLoading, setHintLoading] = useState(false)
  const [expandedStep, setExpandedStep] = useState<string | null>(null)

  async function handleAIHint() {
    setHintLoading(true)
    try {
      const result = await getAIHint(scenarioId)
      setAiHint(result.hint)
    } catch {
      const step = steps[currentIndex]
      setAiHint(step?.hint || 'Tidak ada hint untuk step ini.')
    }
    setHintLoading(false)
  }

  if (steps.length === 0) return null

  const current = steps[currentIndex]

  function stepQuality(stepId: string): 'full' | 'partial' | 'none' {
    const r = stepResults?.[stepId]
    if (!r) return 'none'
    if (r.passed === 0) return 'none'
    if (r.passed >= r.total) return 'full'
    return 'partial'
  }

  return (
    <div className="step-guide">
      <div className="step-guide-header">
        <h3>Panduan Lab</h3>
        <span className="step-count">{Math.min(currentIndex + 1, steps.length)}/{steps.length}</span>
      </div>

      {/* Step list */}
      <div className="step-list">
        {steps.map((step, i) => {
          const isActive = i === currentIndex
          const isDone = i < currentIndex
          const quality = stepQuality(step.id)
          const isPartial = quality === 'partial'
          const isFull = quality === 'full'

          let indicatorIcon: React.ReactNode
          if (isFull) indicatorIcon = <CheckCircle size={14} color="var(--green)" />
          else if (isPartial) indicatorIcon = <AlertTriangle size={14} color="var(--orange)" />
          else if (isActive) indicatorIcon = <span style={{ fontSize: '0.625rem' }}>►</span>
          else indicatorIcon = <span style={{ fontSize: '0.6875rem' }}>{i + 1}</span>

          return (
            <div
              key={step.id}
              className={`step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''} ${isPartial ? 'partial' : ''}`}
              onClick={() => {
                if (isDone && onGoToStep) setExpandedStep(expandedStep === step.id ? null : step.id)
              }}
              title={isPartial ? 'Terselesaikan sebagian — klik untuk detail' : undefined}
            >
              <div className="step-indicator">
                {indicatorIcon}
              </div>
              <div className="step-content">
                <p className="step-text">{step.instruction}</p>
                {isPartial && (
                  <span className="step-badge step-badge-partial">Sebagian</span>
                )}
              </div>
              {isDone && onGoToStep && (
                <button
                  className="step-retry"
                  onClick={(e) => { e.stopPropagation(); onGoToStep(i) }}
                  title="Ulangi langkah ini"
                >
                  <Undo2 size={12} />
                </button>
              )}
              {isPartial && expandedStep === step.id && stepResults?.[step.id] && (
                <div className="step-check-detail">
                  {stepResults[step.id].checks.map((c, ci) => (
                    <div key={ci} className={`step-check-item ${c.passed ? 'check-pass' : 'check-fail'}`}>
                      {c.passed ? <CheckCircle size={10} /> : <X size={10} />}
                      <span>{c.label}</span>
                      {!c.passed && c.error && <span className="check-error">— {c.error}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Detail panel untuk step aktif */}
      {current && (
        <div className="step-detail">

          {current.why && (
            <div className="step-detail-section">
              <div className="step-detail-label"><Info size={13} /> Kenapa?</div>
              <p className="step-detail-text">{current.why}</p>
            </div>
          )}

          {current.hint && (
            <div className="step-detail-section">
              <div className="step-detail-label"><Terminal size={13} /> Perintah</div>
              <pre className="step-detail-code" style={{ position: 'relative' }}>
                {current.hint}
                <button className="copy-btn" onClick={() => navigator.clipboard.writeText(current.hint!)} title="Salin perintah">
                  <Copy size={12} />
                </button>
              </pre>
            </div>
          )}

          {current.expectedOutput && (
            <div className="step-detail-section">
              <div className="step-detail-label"><Eye size={13} /> Output yang Diharapkan</div>
              <pre className="step-detail-output">{current.expectedOutput}</pre>
            </div>
          )}

          {current.explanation && (
            <div className="step-detail-section step-detail-explain">
              <div className="step-detail-label"><Lightbulb size={13} /> Penjelasan</div>
              <p className="step-detail-text">{current.explanation}</p>
            </div>
          )}

          {onGoToStep && currentIndex > 0 && !labCompleted && (
            <div className="step-detail-section">
              <button className="btn-text step-retry-btn" onClick={() => onGoToStep(currentIndex)} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                <Undo2 size={12} /> Ulangi Langkah Ini
              </button>
            </div>
          )}

          {stepChecks && stepChecks.length > 0 && (
            <div className="step-detail-section">
              <div className="step-detail-label"><CheckCircle size={13} /> Pengecekan</div>
              <div className="step-checks-list">
                {stepChecks.map((c, ci) => (
                  <div key={ci} className={`step-check-item ${c.passed ? 'check-pass' : 'check-fail'}`}>
                    {c.passed ? <CheckCircle size={11} /> : <AlertTriangle size={11} />}
                    <span>{c.label}</span>
                    {!c.passed && c.error && <span className="check-error">— {c.error}</span>}
                  </div>
                ))}
              </div>
            </div>
          )}

          {validationErrors && validationErrors.length > 0 && (
            <div className="step-detail-section step-detail-errors">
              <div className="step-detail-label"><X size={13} /> Validasi Gagal</div>
              {validationErrors.map((err, i) => (
                <p key={i} className="step-detail-error-text">{err}</p>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="step-hint-area">
        <button className="hint-btn" onClick={handleAIHint} disabled={hintLoading}>
          {hintLoading ? '...' : <><Lightbulb size={14} /> AI Hint</>}
        </button>
        {aiHint && <p className="hint-text">{aiHint}</p>}
      </div>

      {labCompleted && (
        <div className="step-complete-banner">Lab selesai! Semua langkah telah dikerjakan.</div>
      )}
    </div>
  )
}
