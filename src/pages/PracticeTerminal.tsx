import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Terminal, Zap, ArrowLeft, RefreshCw } from 'lucide-react'
import { api } from '../api/auth'

export default function PracticeTerminal() {
  const navigate = useNavigate()
  const [lines, setLines] = useState<{ type: string; text: string }[]>([
    { type: 'system', text: 'DevLab Academy — Practice Terminal' },
    { type: 'system', text: 'Gunakan terminal ini untuk bereksperimen dengan perintah Linux.' },
    { type: 'system', text: 'Ketik "help" untuk daftar perintah yang tersedia.' },
    { type: 'system', text: '' },
  ])
  const [input, setInput] = useState('')
  const [history, setHistory] = useState<string[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const [running, setRunning] = useState(false)
  const [prompt, setPrompt] = useState('root@devlab:~$')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => { inputRef.current?.focus() }, [])

  async function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && input.trim()) {
      const cmd = input.trim()
      setLines(prev => [...prev, { type: 'input', text: `${prompt}${cmd}` }])
      setHistory(prev => [...prev, cmd])
      setHistoryIdx(-1)
      setInput('')
      setRunning(true)

      try {
        const res = await api('/api/terminal/exec', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: cmd }),
        })
        if (res.output) {
          setLines(prev => [...prev, ...res.output.split('\n').map((l: string) => ({
            type: l.toLowerCase().includes('error') ? 'error' : 'output',
            text: l
          }))])
        }
        if (res.prompt) setPrompt(res.prompt)
      } catch (err: any) {
        setLines(prev => [...prev, { type: 'error', text: err.message || 'Error' }])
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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh' }}>
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
        </div>
        <div className="app-header-right">
          <span className="header-level" style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem' }}><Terminal size={12} /> Practice Terminal</span>
        </div>
      </header>
      <div style={{ flex: 1, padding: '0.75rem', display: 'flex', flexDirection: 'column' }}>
        <div className="terminal-wrapper" onClick={() => inputRef.current?.focus()} style={{ flex: 1, borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
          <div className="terminal-bar">
            <span className="terminal-dot red" />
            <span className="terminal-dot yellow" />
            <span className="terminal-dot green" />
            <span className="terminal-title"><Terminal size={12} /> Practice Terminal — bebas bereksperimen</span>
          </div>
          <div className="terminal-content">
            {lines.map((line, i) => (
              <div key={i} className={`terminal-line ${line.type === 'input' ? 'terminal-input' : line.type === 'error' ? 'terminal-error' : 'terminal-output'}`}>
                <pre>{line.text}</pre>
              </div>
            ))}
            {!running && (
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
      </div>
    </div>
  )
}
