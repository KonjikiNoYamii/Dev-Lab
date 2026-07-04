import { useState } from 'react'
import { submitQuizAssignment } from '../api/community'
import { CheckCircle2, XCircle } from 'lucide-react'
import { showToast } from './Toast'

interface CommunityQuizPlayerProps {
  assignmentId: string
  questions: Array<{ question: string; options: string[]; correctIndex: number; explanation?: string }>
  onComplete: (score: number, results: Array<{question: string; correct: boolean; userAnswer: number | null; correctAnswer: number}>) => void
}

export default function CommunityQuizPlayer({ assignmentId, questions, onComplete }: CommunityQuizPlayerProps) {
  const [answers, setAnswers] = useState<number[]>(new Array(questions.length).fill(-1))
  const [submitted, setSubmitted] = useState(false)
  const [results, setResults] = useState<Array<{question: string; correct: boolean; userAnswer: number | null; correctAnswer: number}>>([])
  const [submitting, setSubmitting] = useState(false)

  function handleSelect(qIndex: number, optionIndex: number) {
    if (submitted || submitting) return
    setAnswers(prev => {
      const next = [...prev]
      next[qIndex] = optionIndex
      return next
    })
  }

  async function handleSubmit() {
    if (submitting) return
    setSubmitting(true)
    try {
      const res = await submitQuizAssignment(assignmentId, answers)
      const computed = questions.map((q, i) => ({
        question: q.question,
        correct: answers[i] === q.correctIndex,
        userAnswer: answers[i] === -1 ? null : answers[i],
        correctAnswer: q.correctIndex,
      }))
      setResults(computed)
      setSubmitted(true)
      onComplete(res.score, computed)
    } catch (err: any) {
      console.error('Failed to submit quiz:', err)
      showToast(err.message || 'Gagal mengirimkan jawaban', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  const correctCount = results.filter(r => r.correct).length
  const pct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0

  return (
    <div className="community-quiz-player">
      {questions.map((q, qi) => {
        const result = results[qi]
        const isCorrect = result?.correct
        return (
          <div key={qi} className="community-quiz-player-question">
            <div className="community-quiz-player-q-text">{q.question}</div>
            {q.options.map((opt, oi) => {
              const isSelected = answers[qi] === oi
              let className = 'community-quiz-player-option'
              if (submitted && result) {
                if (oi === q.correctIndex) className += ' correct'
                else if (isSelected && oi !== q.correctIndex) className += ' wrong'
              }
              return (
                <label key={oi} className={className}>
                  <input
                    type="radio"
                    name={`q_${qi}`}
                    checked={isSelected}
                    onChange={() => handleSelect(qi, oi)}
                    disabled={submitted || submitting}
                  />
                  <span>{opt}</span>
                </label>
              )
            })}
            {submitted && result && (
              <div className="community-quiz-player-explanation" style={{ display: 'flex', alignItems: 'center', gap: '0.375rem', fontSize: '0.8125rem' }}>
                {isCorrect ? (
                  <>
                    <CheckCircle2 size={14} color="var(--green)" style={{ flexShrink: 0 }} />
                    <span style={{ color: 'var(--green)', fontWeight: 600 }}>Benar</span>
                  </>
                ) : (
                  <>
                    <XCircle size={14} color="var(--red)" style={{ flexShrink: 0 }} />
                    <span style={{ color: 'var(--red)', fontWeight: 600 }}>Salah</span>
                  </>
                )}
                <span style={{ margin: '0 0.25rem', color: 'var(--border)' }}>|</span>
                <span>{q.explanation || 'Tidak ada pembahasan.'}</span>
              </div>
            )}
          </div>
        )
      })}

      {!submitted && (
        <div className="community-quiz-player-submit">
          <button onClick={handleSubmit} disabled={submitting}>
            {submitting ? 'Submitting...' : 'Kumpulkan Jawaban'}
          </button>
        </div>
      )}

      {submitted && (
        <div className="community-quiz-player-score">
          {correctCount}/{questions.length} benar — {pct}%
        </div>
      )}
    </div>
  )
}
