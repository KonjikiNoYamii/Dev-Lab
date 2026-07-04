import { useState } from 'react'
import { Terminal, Play, Loader2, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { initLabState } from '../api/community'
import { showToast } from './Toast'

interface CLITerminalProps {
  onStateChange: (data: {
    files: Record<string, string>
    envVars: Record<string, string>
    dockerImages: string[]
  }) => void
}

export default function CLITerminal({ onStateChange }: CLITerminalProps) {
  const [commands, setCommands] = useState('')
  const [output, setOutput] = useState('')
  const [running, setRunning] = useState(false)
  const [expanded, setExpanded] = useState(false)

  async function handleRun() {
    const lines = commands.split('\n').filter(l => l.trim())
    if (lines.length === 0) return

    setRunning(true)
    setOutput('')

    try {
      const result = await initLabState(lines)
      setOutput(result.output || '(no output)')
      onStateChange({
        files: result.files,
        envVars: result.envVars,
        dockerImages: result.dockerImages,
      })
      showToast('State berhasil diinisialisasi!', 'success')
    } catch (e) {
      setOutput('Error: Gagal menjalankan commands')
      showToast('Gagal menjalankan commands', 'error')
    } finally {
      setRunning(false)
    }
  }

  function handleClear() {
    setCommands('')
    setOutput('')
  }

  return (
    <div style={{
      border: '1px solid var(--border)',
      borderRadius: 'var(--radius)',
      overflow: 'hidden',
      background: 'var(--card)',
      marginTop: '0.75rem',
    }}>
      {/* Header */}
      <div
        onClick={() => setExpanded(!expanded)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
          padding: '0.625rem 0.75rem',
          cursor: 'pointer',
          userSelect: 'none',
          background: 'var(--card)',
          borderBottom: expanded ? '1px solid var(--border)' : 'none',
        }}
      >
        <Terminal size={14} style={{ color: 'var(--green)' }} />
        <span style={{ flex: 1, fontSize: '0.8125rem', fontWeight: 600 }}>CLI Terminal</span>
        <span style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Setup environment via CLI</span>
        {expanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </div>

      {expanded && (
        <div style={{ padding: '0.75rem' }}>
          {/* Command input */}
          <div style={{ marginBottom: '0.5rem' }}>
            <label style={{ fontSize: '0.75rem', color: 'var(--muted)', marginBottom: '0.25rem', display: 'block' }}>
              Ketik commands (satu per baris):
            </label>
            <textarea
              value={commands}
              onChange={e => setCommands(e.target.value)}
              placeholder={`mkdir -p /app/src\necho "console.log('hello')" > /app/src/index.js\nexport DB_HOST=localhost\ndocker pull node:18\ntouch /app/.env`}
              rows={4}
              spellCheck={false}
              style={{
                width: '100%',
                padding: '0.5rem 0.75rem',
                background: 'var(--terminal-bg)',
                border: '1px solid var(--border)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--green)',
                fontFamily: 'monospace',
                fontSize: '0.8125rem',
                outline: 'none',
                resize: 'vertical',
                lineHeight: '1.5',
              }}
            />
          </div>

          {/* Action buttons */}
          <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
            <button
              className="btn-primary"
              onClick={handleRun}
              disabled={running || !commands.trim()}
              style={{ width: 'auto', padding: '0.375rem 1rem', fontSize: '0.75rem' }}
            >
              {running ? (
                <Loader2 size={12} className="spinner" />
              ) : (
                <Play size={12} />
              )}
              {running ? 'Menjalankan...' : 'Jalankan'}
            </button>
            <button
              className="btn-text"
              onClick={handleClear}
              style={{ fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}
            >
              <Trash2 size={12} /> Bersihkan
            </button>
          </div>

          {/* Output */}
          {output && (
            <div style={{
              padding: '0.625rem 0.75rem',
              background: 'var(--terminal-bg)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--green)',
              fontFamily: 'monospace',
              fontSize: '0.75rem',
              lineHeight: '1.5',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              maxHeight: '200px',
              overflow: 'auto',
            }}>
              {output}
            </div>
          )}

          <div style={{ marginTop: '0.5rem', fontSize: '0.6875rem', color: 'var(--muted)', lineHeight: '1.4' }}>
            <strong>Tips:</strong> Hasil CLI akan otomatis mengisi File Manager, Environment Variables, dan Docker Images di atas.
            Gunakan command seperti <code>mkdir</code>, <code>touch</code>, <code>echo</code>, <code>export</code>, <code>docker pull</code>.
          </div>
        </div>
      )}
    </div>
  )
}