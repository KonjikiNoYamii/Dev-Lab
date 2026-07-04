import { useState } from 'react'
import { Sparkles, Loader2, ChevronDown, ChevronUp, Lightbulb } from 'lucide-react'
import { generateContent, type AIGeneratedContent } from '../api/community'
import { showToast } from './Toast'

interface AISetupProps {
  onGenerate: (data: AIGeneratedContent) => void
  difficulty?: string
  language?: string
}

const examples = [
  'Buat lab terminal tentang Docker: 5 langkah dari pull image sampai running container dengan nginx',
  'Buat kuis 5 soal tentang Linux dasar untuk pemula',
  'Buat materi pembelajaran tentang pengenalan DevOps dan CI/CD',
  'Buat lab terminal Git: inisialisasi repo, commit, branch, merge. Sertakan file contoh',
]

const statusMessages = [
  'Menganalisis prompt...',
  'Membuat struktur konten...',
  'Menulis materi pembelajaran...',
  'Mengisi file dan konfigurasi...',
  'Menyelesaikan konten...',
]

export default function AISetup({ onGenerate, difficulty, language }: AISetupProps) {
  const [prompt, setPrompt] = useState('')
  const [loading, setLoading] = useState(false)
  const [expanded, setExpanded] = useState(true)
  const [explanation, setExplanation] = useState('')
  const [statusIndex, setStatusIndex] = useState(0)

  async function handleGenerate() {
    if (!prompt.trim()) return
    setLoading(true)
    setExplanation('')
    setStatusIndex(0)

    const interval = setInterval(() => {
      setStatusIndex(i => (i + 1) % statusMessages.length)
    }, 4000)

    try {
      const result = await generateContent(prompt.trim(), difficulty, language)
      setExplanation(result.explanation)
      onGenerate(result)
      showToast('Konten berhasil digenerate!', 'success')
    } catch (e) {
      showToast('Gagal generate konten', 'error')
    } finally {
      clearInterval(interval)
      setLoading(false)
    }
  }

  function applyExample(example: string) {
    setPrompt(example)
  }

  return (
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      overflow: 'hidden',
      background: 'var(--card)',
      marginBottom: '1.5rem',
    }}>
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.75rem 1rem',
          cursor: 'pointer',
          userSelect: 'none',
          background: 'linear-gradient(135deg, rgba(168,85,247,0.06), rgba(236,72,153,0.06))',
          borderBottom: expanded ? '1px solid var(--border)' : 'none',
        }}
      >
        <Sparkles size={16} style={{ color: 'var(--purple)' }} />
        <span style={{ flex: 1, fontSize: '0.875rem', fontWeight: 600 }}>
          Generate dengan AI
        </span>
        <span style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>
          Buat konten instan pakai AI
        </span>
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </div>

      {expanded && (
        <div style={{ padding: '1rem' }}>
          <label style={{ fontSize: '0.8125rem', color: 'var(--muted)', marginBottom: '0.375rem', display: 'block', fontWeight: 500 }}>
            Deskripsikan konten yang ingin dibuat:
          </label>
          <textarea
            value={prompt}
            onChange={e => setPrompt(e.target.value)}
            placeholder={`Contoh: "Buat lab terminal tentang Docker dasar dengan 5 langkah, mulai dari docker pull sampai run container nginx. Sertakan file README.md dan konfigurasi port."`}
            rows={3}
            style={{
              width: '100%',
              padding: '0.625rem 0.875rem',
              background: 'var(--bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--fg)',
              fontFamily: 'inherit',
              fontSize: '0.875rem',
              outline: 'none',
              resize: 'vertical',
            }}
          />

          <div style={{ display: 'flex', gap: '0.375rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
            {examples.map((ex, i) => (
              <span
                key={i}
                onClick={() => applyExample(ex)}
                style={{
                  fontSize: '0.6875rem',
                  padding: '0.25rem 0.5rem',
                  background: 'rgba(168,85,247,0.08)',
                  border: '1px solid rgba(168,85,247,0.15)',
                  borderRadius: '999px',
                  color: 'var(--purple)',
                  cursor: 'pointer',
                  transition: 'all 0.12s',
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.background = 'rgba(168,85,247,0.15)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.background = 'rgba(168,85,247,0.08)'}
              >
                <Lightbulb size={10} style={{ display: 'inline', marginRight: '0.25rem' }} />
                {ex.length > 60 ? ex.slice(0, 60) + '...' : ex}
              </span>
            ))}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem' }}>
            <button
              className="btn-primary"
              onClick={handleGenerate}
              disabled={loading || !prompt.trim()}
              style={{
                width: 'auto',
                padding: '0.5rem 1.25rem',
                fontSize: '0.8125rem',
                background: !loading ? 'linear-gradient(135deg, var(--purple), var(--pink))' : undefined,
              }}
            >
              {loading ? (
                <Loader2 size={14} className="spinner" />
              ) : (
                <Sparkles size={14} />
              )}
              {loading ? 'Generate...' : 'Generate Konten'}
            </button>
          </div>

          {loading && (
            <div style={{
              marginTop: '0.75rem',
              padding: '0.625rem 1rem',
              background: 'linear-gradient(135deg, rgba(168,85,247,0.08), rgba(236,72,153,0.08))',
              border: '1px solid rgba(168,85,247,0.15)',
              borderRadius: 'var(--radius-sm)',
              fontSize: '0.8125rem',
              color: 'var(--muted)',
              display: 'flex',
              alignItems: 'center',
              gap: '0.625rem',
              animation: 'slideUpFade 0.35s ease-out',
            }}>
              <span style={{
                width: 6, height: 6, borderRadius: '50%',
                background: 'var(--purple)', flexShrink: 0,
              }} />
              {statusMessages[statusIndex]}
            </div>
          )}

          {explanation && (
            <div style={{
              marginTop: '0.75rem',
              padding: '0.75rem 1rem',
              background: 'rgba(16,185,129,0.08)',
              border: '1px solid rgba(16,185,129,0.2)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--green)',
              fontSize: '0.875rem',
              lineHeight: '1.5',
              display: 'flex',
              alignItems: 'flex-start',
              gap: '0.5rem',
            }}>
              <Sparkles size={14} style={{ flexShrink: 0, marginTop: '0.125rem' }} />
              <span>{explanation}</span>
            </div>
          )}
        </div>
      )}
    </div>
  )
}