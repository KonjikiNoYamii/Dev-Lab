import { useState, useRef, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Terminal, Zap, ArrowLeft, RefreshCw, Table, Play, RotateCcw, Database, ChevronRight, ChevronDown, Info, AlertTriangle, CheckCircle, XCircle, Clock, List } from 'lucide-react'
import { useAuth } from '../api/auth'

interface QueryResult {
  columns: string[]
  values: any[][]
  affectedRows: number
  error?: string
}

interface TableSchema {
  name: string
  type: string
  nullable: boolean
  pk: boolean
}

interface SchemaInfo {
  tables: string[]
  schema: Record<string, TableSchema[]>
}

export default function SQLPlayground() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [sessionId, setSessionId] = useState<string | null>(null)
  const [schema, setSchema] = useState<SchemaInfo | null>(null)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<QueryResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [history, setHistory] = useState<string[]>([])
  const [historyIdx, setHistoryIdx] = useState(-1)
  const [showSchema, setShowSchema] = useState(true)
  const [expandedTables, setExpandedTables] = useState<Record<string, boolean>>({})
  const [initLoading, setInitLoading] = useState(true)
  const [error, setError] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const startSession = useCallback(async () => {
    setInitLoading(true)
    setError('')
    try {
      const res = await fetch('/api/playground/sql/start', { method: 'POST' })
      if (!res.ok) throw new Error('Gagal memulai sesi')
      const data = await res.json()
      setSessionId(data.sessionId)
      setSchema({ tables: data.tables, schema: data.schema })
      setResult(null)
      setQuery('')
      setHistory([])
      setHistoryIdx(-1)
      localStorage.setItem('sql-playground-session', data.sessionId)
    } catch (e: any) {
      setError(e.message || 'Gagal memulai sesi SQL')
    }
    setInitLoading(false)
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem('sql-playground-session')
    if (saved) {
      fetch('/api/playground/sql/schema', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId: saved }),
      }).then(r => r.json()).then(data => {
        if (data.tables && data.tables.length > 0) {
          setSessionId(saved)
          setSchema({ tables: data.tables, schema: data.schema })
          setInitLoading(false)
          return
        }
        startSession()
      }).catch(() => startSession())
    } else {
      startSession()
    }
  }, [startSession])

  async function handleExecute() {
    const trimmed = query.trim()
    if (!trimmed || !sessionId) return

    setLoading(true)
    setError('')
    setHistory(prev => [...prev, trimmed])
    setHistoryIdx(-1)

    try {
      const res = await fetch('/api/playground/sql/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionId, query: trimmed }),
      })
      const data: QueryResult = await res.json()
      setResult(data)
    } catch (e: any) {
      setResult({ columns: [], values: [], affectedRows: 0, error: e.message || 'Error' })
    }
    setLoading(false)
  }

  async function handleReset() {
    localStorage.removeItem('sql-playground-session')
    await startSession()
  }

  async function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      await handleExecute()
    } else if (e.key === 'ArrowUp' && history.length > 0) {
      if (!e.shiftKey && e.currentTarget === textareaRef.current) return
      e.preventDefault()
      const newIdx = historyIdx < history.length - 1 ? historyIdx + 1 : historyIdx
      setHistoryIdx(newIdx)
      setQuery(history[history.length - 1 - newIdx] || '')
    } else if (e.key === 'ArrowDown') {
      if (historyIdx > 0) {
        e.preventDefault()
        const newIdx = historyIdx - 1
        setHistoryIdx(newIdx)
        setQuery(history[history.length - 1 - newIdx] || '')
      } else {
        setHistoryIdx(-1)
        setQuery('')
      }
    }
  }

  function toggleTable(name: string) {
    setExpandedTables(prev => ({ ...prev, [name]: !prev[name] }))
  }

  function getTypeColor(type: string) {
    const t = type.toUpperCase()
    if (t.includes('INT') || t.includes('REAL') || t.includes('FLOAT') || t.includes('DOUBLE') || t.includes('NUMERIC')) return 'var(--orange)'
    if (t.includes('CHAR') || t.includes('TEXT') || t.includes('VARCHAR')) return 'var(--blue-bright)'
    if (t.includes('DATE') || t.includes('TIME')) return 'var(--green)'
    if (t.includes('BOOL')) return 'var(--purple)'
    return 'var(--muted)'
  }

  function renderValue(val: any): string {
    if (val === null || val === undefined) return 'NULL'
    return String(val)
  }

  const recentHistory = history.slice(-20)

  if (initLoading) return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
      </header>
      <div className="loading-state">
        <Database size={32} className="spinner" />
        <p>Menyiapkan SQL Playground...</p>
      </div>
    </div>
  )

  return (
    <div className="page-content" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
          <div className="app-header-logo" style={{ fontSize: '1rem', marginLeft: '0.5rem' }}>
            <Database size={16} color="var(--green)" />
            <span>SQL Playground</span>
          </div>
        </div>
        <div className="app-header-right">
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Ctrl+Enter untuk menjalankan</span>
          <button className="btn-text" onClick={() => setShowSchema(s => !s)} style={{ fontSize: '0.75rem' }}>
            <Info size={14} /> {showSchema ? 'Sembunyikan' : 'Tampilkan'} Skema
          </button>
          <button className="btn-text" onClick={handleReset} style={{ fontSize: '0.75rem', color: 'var(--orange)' }}>
            <RotateCcw size={14} /> Reset DB
          </button>
        </div>
      </header>

      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Left: Schema panel */}
        {showSchema && (
          <div style={{
            width: '280px', borderRight: '1px solid var(--border)',
            overflow: 'auto', padding: '0.75rem', flexShrink: 0,
            background: 'var(--bg)',
          }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
              <Table size={14} /> Tabel ({schema?.tables.length || 0})
            </div>
            {schema?.tables.map(name => (
              <div key={name} style={{ marginBottom: '0.25rem' }}>
                <div
                  onClick={() => toggleTable(name)}
                  style={{
                    display: 'flex', alignItems: 'center', gap: '0.375rem',
                    padding: '0.375rem 0.5rem', borderRadius: '6px', cursor: 'pointer',
                    fontSize: '0.8125rem', fontWeight: 600,
                    transition: 'background 0.15s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-hover, rgba(255,255,255,0.04))' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}
                >
                  {expandedTables[name] ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                  <Database size={12} color="var(--green)" />
                  {name}
                </div>
                {expandedTables[name] && (
                  <div style={{ marginLeft: '1.25rem' }}>
                    {(schema?.schema[name] || []).map(col => (
                      <div key={col.name} style={{
                        display: 'flex', alignItems: 'center', gap: '0.25rem',
                        padding: '0.25rem 0.5rem', fontSize: '0.6875rem',
                      }}>
                        <span style={{ flex: 1 }}>{col.name}</span>
                        <span style={{ color: getTypeColor(col.type), fontSize: '0.625rem' }}>{col.type}</span>
                        {col.pk && <span style={{ color: 'var(--yellow)', fontSize: '0.5625rem', fontWeight: 700 }}>PK</span>}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {/* Quick samples */}
            <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                <List size={14} /> Contoh Query
              </div>
              {[
                'SELECT * FROM products;',
                'SELECT p.name, c.name FROM products p JOIN categories c ON p.category_id = c.id;',
                'SELECT department, AVG(salary) FROM employees GROUP BY department;',
                'SELECT u.name, COUNT(o.id) FROM users u LEFT JOIN orders o ON u.id = o.user_id GROUP BY u.id;',
              ].map((q, i) => (
                <div key={i} onClick={() => { setQuery(q); textareaRef.current?.focus() }} style={{
                  padding: '0.375rem 0.5rem', fontSize: '0.6875rem', borderRadius: '4px',
                  cursor: 'pointer', color: 'var(--muted)', marginBottom: '0.125rem',
                  fontFamily: 'monospace', transition: 'background 0.15s',
                }}
                  onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-hover, rgba(255,255,255,0.04))'; e.currentTarget.style.color = 'var(--fg)' }}
                  onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--muted)' }}>
                  {q}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Right: Editor + Results */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {/* Query editor */}
          <div style={{
            padding: '0.75rem', borderBottom: '1px solid var(--border)',
            background: 'var(--bg)',
          }}>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <textarea
                ref={textareaRef}
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Tulis query SQL di sini... (Ctrl+Enter untuk jalankan)"
                rows={3}
                style={{
                  flex: 1, resize: 'vertical', minHeight: '60px',
                  padding: '0.625rem', borderRadius: '8px',
                  border: '1px solid var(--border)',
                  background: 'var(--card, rgba(255,255,255,0.04))',
                  color: 'var(--fg)', fontSize: '0.875rem',
                  fontFamily: '"JetBrains Mono", "Fira Code", monospace',
                  outline: 'none', lineHeight: 1.5,
                }}
              />
              <button
                className="btn-primary"
                onClick={handleExecute}
                disabled={loading || !query.trim()}
                style={{ width: 'auto', padding: '0.625rem 1rem', alignSelf: 'flex-start', whiteSpace: 'nowrap' }}
              >
                {loading ? <RefreshCw size={14} className="spinner" /> : <Play size={14} />}
                Jalankan
              </button>
            </div>
          </div>

          {/* Results */}
          <div style={{ flex: 1, overflow: 'auto', padding: '0.75rem', background: 'var(--bg)' }}>
            {result && result.error && (
              <div style={{
                padding: '0.75rem 1rem', borderRadius: '8px',
                background: 'rgba(239,68,68,0.08)',
                border: '1px solid rgba(239,68,68,0.2)',
                color: 'var(--red)', fontSize: '0.8125rem',
                display: 'flex', alignItems: 'flex-start', gap: '0.5rem',
              }}>
                <XCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
                <div>
                  <strong>Error:</strong> {result.error}
                </div>
              </div>
            )}

            {result && !result.error && result.columns.length === 0 && result.affectedRows > 0 && (
              <div style={{
                padding: '0.75rem 1rem', borderRadius: '8px',
                background: 'rgba(34,197,94,0.08)',
                border: '1px solid rgba(34,197,94,0.2)',
                color: 'var(--green)', fontSize: '0.8125rem',
                display: 'flex', alignItems: 'center', gap: '0.5rem',
              }}>
                <CheckCircle size={16} />
                Query berhasil. {result.affectedRows} baris terpengaruh.
              </div>
            )}

            {result && !result.error && result.columns.length > 0 && (
              <div>
                <div style={{ marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', color: 'var(--muted)' }}>
                  <Info size={12} />
                  <span>{result.values.length} baris hasil</span>
                  {result.affectedRows > 0 && <span>&middot; {result.affectedRows} baris terpengaruh</span>}
                </div>
                <div style={{ overflowX: 'auto', borderRadius: '8px', border: '1px solid var(--border)' }}>
                  <table style={{
                    width: '100%', borderCollapse: 'collapse',
                    fontSize: '0.8125rem',
                  }}>
                    <thead>
                      <tr style={{
                        background: 'rgba(59,130,246,0.06)',
                        borderBottom: '2px solid var(--border)',
                      }}>
                        <th style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--muted)', whiteSpace: 'nowrap' }}>#</th>
                        {result.columns.map(col => (
                          <th key={col} style={{ padding: '0.5rem 0.75rem', textAlign: 'left', fontWeight: 700, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {result.values.length === 0 ? (
                        <tr>
                          <td colSpan={result.columns.length + 1} style={{ padding: '2rem', textAlign: 'center', color: 'var(--muted)', fontSize: '0.75rem' }}>
                            Tidak ada data
                          </td>
                        </tr>
                      ) : (
                        result.values.map((row, ri) => (
                          <tr key={ri} style={{
                            borderBottom: '1px solid var(--border)',
                            transition: 'background 0.1s',
                          }}
                            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(59,130,246,0.03)' }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
                            <td style={{ padding: '0.5rem 0.75rem', color: 'var(--muted)', fontSize: '0.6875rem', whiteSpace: 'nowrap' }}>
                              {ri + 1}
                            </td>
                            {row.map((val: any, ci: number) => (
                              <td key={ci} style={{
                                padding: '0.5rem 0.75rem',
                                color: val === null ? 'var(--muted)' : 'var(--fg)',
                                fontStyle: val === null ? 'italic' : 'normal',
                                whiteSpace: 'nowrap',
                                maxWidth: '300px',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}>
                                {val === null ? <span style={{ color: 'var(--muted)', opacity: 0.5 }}>NULL</span> : renderValue(val)}
                              </td>
                            ))}
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {!result && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                height: '100%', minHeight: '200px', color: 'var(--muted)', gap: '0.75rem',
              }}>
                <Database size={40} style={{ opacity: 0.3 }} />
                <div style={{ textAlign: 'center' }}>
                  <h3 style={{ margin: '0 0 0.25rem', fontSize: '1rem', fontWeight: 600 }}>SQL Playground</h3>
                  <p style={{ margin: 0, fontSize: '0.8125rem', maxWidth: '400px' }}>
                    Tulis query SQL di editor di atas, lalu tekan <kbd style={{ padding: '0.125rem 0.375rem', background: 'var(--card)', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '0.6875rem' }}>Ctrl+Enter</kbd> untuk menjalankan.
                  </p>
                </div>
              </div>
            )}

            {/* History */}
            {recentHistory.length > 0 && (
              <div style={{ marginTop: '1rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <Clock size={14} /> Riwayat Query
                </div>
                {recentHistory.slice().reverse().map((q, i) => (
                  <div key={i} onClick={() => setQuery(q)} style={{
                    padding: '0.375rem 0.5rem', fontSize: '0.75rem', borderRadius: '4px',
                    cursor: 'pointer', color: 'var(--muted)', marginBottom: '0.125rem',
                    fontFamily: 'monospace', transition: 'background 0.15s',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-hover, rgba(255,255,255,0.04))'; e.currentTarget.style.color = 'var(--fg)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--muted)' }}>
                    {q}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
