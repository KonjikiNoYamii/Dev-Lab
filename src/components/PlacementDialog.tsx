import { useState } from 'react'
import { api } from '../api/auth'
import { Lightbulb, ArrowRight } from 'lucide-react'

interface Question {
  id: string
  question: string
  options: { value: string; label: string }[]
}

export default function PlacementDialog({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [result, setResult] = useState<{ message: string; goalMessage: string } | null>(null)
  const [questions, setQuestions] = useState<Question[]>([])
  const [loaded, setLoaded] = useState(false)

  if (!loaded) {
    api('/api/placement').then((d: any) => {
      setQuestions(d.questions || [])
      setLoaded(true)
    }).catch(() => setLoaded(true))
  }

  if (!loaded || questions.length === 0) return null

  if (result) {
    return (
      <div className="placement-overlay">
        <div className="placement-modal">
          <div className="placement-icon"><Lightbulb size={32} /></div>
          <h2>Hasil Tes Diagnostik</h2>
          <p className="placement-message">{result.message}</p>
          {result.goalMessage && <p className="placement-goal">{result.goalMessage}</p>}
          <button className="btn-primary" onClick={onDone}>
            Mulai Belajar <ArrowRight size={14} />
          </button>
        </div>
      </div>
    )
  }

  const q = questions[step]
  if (!q) return null

  const handleSelect = (value: string) => {
    const next = { ...answers, [q.id]: value }
    setAnswers(next)

    if (step < questions.length - 1) {
      setStep(step + 1)
    } else {
      setSubmitting(true)
      api('/api/placement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: next }),
      }).then((res: any) => {
        setResult({ message: res.message, goalMessage: res.goalMessage })
      }).catch(() => {
        setResult({ message: 'Terjadi kesalahan. Silakan coba lagi.', goalMessage: '' })
      }).finally(() => setSubmitting(false))
    }
  }

  return (
    <div className="placement-overlay">
      <div className="placement-modal">
        <div className="placement-step">{step + 1} / {questions.length}</div>
        <h2>{q.question}</h2>
        <div className="placement-options">
          {q.options.map(o => (
            <button
              key={o.value}
              className="placement-option"
              onClick={() => handleSelect(o.value)}
              disabled={submitting}
            >
              {o.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
