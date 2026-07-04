import { useEffect, useState } from 'react'
import { X, Star } from 'lucide-react'
import { useSound } from '../hooks/useSound'

interface ToastMsg {
  id: number
  text: string
  type: 'xp' | 'success' | 'info' | 'error'
  xp?: number
  sound?: 'xp' | 'complete' | 'quizCorrect' | 'quizWrong' | 'step'
  exiting?: boolean
}

let toastListeners: ((msg: ToastMsg) => void)[] = []

export function showToast(text: string, type: 'xp' | 'success' | 'info' | 'error' = 'info', xp?: number, sound?: 'xp' | 'complete' | 'quizCorrect' | 'quizWrong' | 'step') {
  const msg: ToastMsg = { id: Date.now(), text, type, xp, sound }
  toastListeners.forEach(fn => fn(msg))
}

export function triggerConfetti() {
  const container = document.createElement('div')
  container.className = 'confetti-container'
  const colors = ['var(--yellow)', 'var(--green)', 'var(--blue-bright)', 'var(--purple)', 'var(--pink)', 'var(--orange)']
  for (let i = 0; i < 50; i++) {
    const piece = document.createElement('div')
    piece.className = 'confetti-piece'
    piece.style.left = Math.random() * 100 + '%'
    piece.style.background = colors[Math.floor(Math.random() * colors.length)]
    piece.style.animationDuration = (1.5 + Math.random() * 2) + 's'
    piece.style.animationDelay = Math.random() * 0.5 + 's'
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px'
    container.appendChild(piece)
  }
  document.body.appendChild(container)
  setTimeout(() => container.remove(), 4000)
}

export default function ToastContainer() {
  const [messages, setMessages] = useState<ToastMsg[]>([])
  const { playXp, playComplete, playQuizCorrect, playQuizWrong, playStepComplete } = useSound()

  useEffect(() => {
    const listener = (msg: ToastMsg) => {
      setMessages(prev => [...prev, msg])
      if (msg.sound === 'xp') playXp()
      else if (msg.sound === 'complete') playComplete()
      else if (msg.sound === 'quizCorrect') playQuizCorrect()
      else if (msg.sound === 'quizWrong') playQuizWrong()
      else if (msg.sound === 'step') playStepComplete()
      // Start exit animation 300ms before removal
      setTimeout(() => {
        setMessages(prev => prev.map(m => m.id === msg.id ? { ...m, exiting: true } : m))
      }, 2700)
      setTimeout(() => {
        setMessages(prev => prev.filter(m => m.id !== msg.id))
      }, 3000)
    }
    toastListeners.push(listener)
    return () => { toastListeners = toastListeners.filter(fn => fn !== listener) }
  }, [])

  return (
    <div className="toast-container">
      {messages.map(msg => (
        <div
          key={msg.id}
          className={`toast toast-${msg.type}`}
          style={{ animation: msg.exiting ? 'toastOut 0.3s ease-in forwards' : undefined }}
        >
          {msg.type === 'xp' && <Star size={16} />}
          <span>{msg.text}</span>
        </div>
      ))}
    </div>
  )
}
