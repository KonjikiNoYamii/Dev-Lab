import { useState } from 'react'
import { Bot, X, Send } from 'lucide-react'
import { chatWithAI } from '../api/lab'
import { marked } from 'marked'

function md(text: string): string {
  return marked.parse(text, { async: false }) as string
}

export default function AIChat({ scenarioId }: { scenarioId: string }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState<{ role: string; text: string }[]>([{ role: 'ai', text: 'Halo! Saya asisten AI kamu. Tanya apa pun tentang lab ini!' }])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSend() {
    if (!input.trim() || loading) return
    const msg = input.trim()
    setInput('')
    setMessages(prev => [...prev, { role: 'user', text: msg }])
    setLoading(true)
    try {
      const r = await chatWithAI(scenarioId, msg)
      setMessages(prev => [...prev, { role: 'ai', text: r.reply }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: 'Maaf, sedang tidak bisa terhubung ke AI.' }])
    }
    setLoading(false)
  }

  return (
    <>
      {open && (
        <div className="ai-chat">
          <div className="ai-chat-header">
            <span><Bot size={16} /> AI Tutor</span>
            <button onClick={() => setOpen(false)}><X size={16} /></button>
          </div>
          <div className="ai-chat-messages">
            {messages.map((m, i) => (
              <div key={i} className={`chat-message ${m.role === 'user' ? 'chat-user' : 'chat-ai'}`}>
                <div className="chat-bubble" dangerouslySetInnerHTML={{ __html: md(m.text) }} />
              </div>
            ))}
            {loading && (
              <div className="chat-message chat-ai">
                <div className="chat-bubble">
                  <div className="chat-typing-dots">
                    <span /><span /><span />
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="ai-chat-input">
            <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSend()} placeholder="Tanya AI..." />
            <button onClick={handleSend} disabled={loading || !input.trim()}><Send size={14} /></button>
          </div>
        </div>
      )}
      <button
        className="ai-chat-toggle"
        style={{ animation: open ? 'none' : undefined }}
        onClick={() => setOpen(!open)}
      >
        <Bot size={18} /> {open ? 'Tutup' : 'AI Tutor'}
      </button>
    </>
  )
}
