import { useState, useRef, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Terminal, Zap, ArrowLeft, Play, RotateCcw, Clock, CheckCircle, XCircle, AlertTriangle, Copy, Trash2 } from 'lucide-react'

interface RunResult {
  output: string
  error: string | null
  exitCode: number | null
  duration: number
}

const LANGUAGES = [
  { id: 'javascript', label: 'JavaScript', icon: '🟨', color: 'var(--yellow)' },
  { id: 'python', label: 'Python', icon: '🐍', color: 'var(--green)' },
  { id: 'shell', label: 'Shell', icon: '🐚', color: 'var(--muted)' },
]

const EXAMPLES: Record<string, string[]> = {
  javascript: [
    `// Faktorial dengan rekursi\nfunction faktorial(n) {\n  if (n <= 1) return 1\n  return n * faktorial(n - 1)\n}\n\nfor (let i = 1; i <= 10; i++) {\n  console.log(i + '! = ' + faktorial(i))\n}`,
    `// Filter data array\nconst users = [\n  { name: 'Andi', age: 25, active: true },\n  { name: 'Budi', age: 17, active: false },\n  { name: 'Citra', age: 30, active: true },\n  { name: 'Dian', age: 15, active: true },\n]\n\nconst aktif = users.filter(u => u.active && u.age >= 18)\nconsole.log('User aktif (18+):')\naktif.forEach(u => console.log(' - ' + u.name + ' (' + u.age + ')'))\n\nconst rata = users.reduce((s, u) => s + u.age, 0) / users.length\nconsole.log('\\nRata-rata usia: ' + rata.toFixed(1))`,
    `// Sorting & Searching\nconst arr = [64, 34, 25, 12, 22, 11, 90]\n\nfunction bubbleSort(a) {\n  const n = [...a]\n  for (let i = 0; i < n.length; i++) {\n    for (let j = 0; j < n.length - i - 1; j++) {\n      if (n[j] > n[j + 1]) {\n        [n[j], n[j + 1]] = [n[j + 1], n[j]]\n      }\n    }\n  }\n  return n\n}\n\nconsole.log('Sebelum:', arr)\nconsole.log('Sesudah:', bubbleSort(arr))`,
  ],
  python: [
    `# Analisis data sederhana\npenjualan = [\n    {"produk": "Laptop", "qty": 12, "harga": 15999000},\n    {"produk": "Mouse", "qty": 45, "harga": 250000},\n    {"produk": "Keyboard", "qty": 30, "harga": 450000},\n    {"produk": "Monitor", "qty": 8, "harga": 3500000},\n]\n\nprint("Laporan Penjualan")\nprint("=" * 40)\ntotal_revenue = 0\nfor item in penjualan:\n    revenue = item["qty"] * item["harga"]\n    total_revenue += revenue\n    print(f"{item['produk']:10} x{item['qty']:3} = Rp{revenue:>12,}")\n\nprint("=" * 40)\nprint(f"{'TOTAL':10} {'':4} Rp{total_revenue:>12,}")\nprint(f"Rata-rata: Rp{total_revenue/len(penjualan):>10,}")`,
    `# Fibonacci generator\ndef fibonacci(n):\n    a, b = 0, 1\n    for _ in range(n):\n        yield a\n        a, b = b, a + b\n\nn = 20\nprint(f"Deret Fibonacci ({n} bilangan):")\nfor i, fib in enumerate(fibonacci(n)):\n    print(f"  {i+1:2}. {fib:>5}")`,
    `# Manipulasi string\nkalimat = "Halo Dunia! Selamat belajar Python di DevLab Academy"\n\n# Hitung frekuensi huruf\nfrom collections import Counter\nhuruf = [c.lower() for c in kalimat if c.isalpha()]\nfreq = Counter(huruf)\n\nprint("Frekuensi huruf:")\nfor h, count in freq.most_common(5):\n    print(f"  '{h}': {'#' * count} ({count}x)")`,
  ],
  shell: [
    `# Info sistem\necho "Hostname: $(hostname)"\necho "User: $(whoami)"\necho "Kernel: $(uname -r)"\necho "OS: $(uname -s)"\necho ""\necho "Memori:"\nfree -h | head -2\necho ""\necho "Disk:"\ndf -h / | tail -1`,
    `# Manipulasi file\necho "Membuat file-file demo..."\ntouch file1.txt file2.txt file3.log\nls -la\n\necho -e "\\nMenulis ke file..."\necho "Halo dari shell" > file1.txt\ncat file1.txt\n\necho -e "\\nMencari file .txt:"\nfind . -name "*.txt" -type f\n\necho -e "\\nMembersihkan..."\nrm -f file1.txt file2.txt file3.log\nls -la`,
    `# Loop & parsing\nfor i in {1..10}; do\n  if [ $((i % 2)) -eq 0 ]; then\n    echo "$i adalah genap"\n  else\n    echo "$i adalah ganjil"\n  fi\ndone`,
  ],
}

export default function CodePlayground() {
  const navigate = useNavigate()
  const [language, setLanguage] = useState('javascript')
  const [code, setCode] = useState('')
  const [result, setResult] = useState<RunResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [outputTab, setOutputTab] = useState<'output' | 'error'>('output')
  const [history, setHistory] = useState<Array<{ language: string; code: string; result: RunResult }>>([])
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    setCode(EXAMPLES[language][0])
    setResult(null)
  }, [language])

  async function handleRun() {
    if (!code.trim()) return

    setLoading(true)
    setResult(null)

    try {
      const res = await fetch('/api/playground/code/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ language, code }),
      })
      const data: RunResult = await res.json()
      setResult(data)
      setOutputTab(data.error ? 'error' : 'output')
      setHistory(prev => [{ language, code, result: data }, ...prev].slice(0, 50))
    } catch (e: any) {
      setResult({ output: '', error: e.message || 'Gagal menjalankan code', exitCode: 1, duration: 0 })
      setOutputTab('error')
    }
    setLoading(false)
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleRun()
    }
  }

  function loadExample(index: number) {
    const examples = EXAMPLES[language]
    if (examples && examples[index]) {
      setCode(examples[index])
      setResult(null)
    }
  }

  return (
    <div className="page-content" style={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
      <header className="app-header">
        <div className="app-header-left">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
          <div className="app-header-logo" style={{ fontSize: '1rem', marginLeft: '0.5rem' }}>
            <Terminal size={16} color="var(--purple)" />
            <span>Code Playground</span>
          </div>
        </div>
        <div className="app-header-right">
          <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Ctrl+Enter untuk menjalankan</span>
          <button className="btn-text" onClick={() => { setCode(''); setResult(null) }} style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
            <Trash2 size={14} /> Bersihkan
          </button>
        </div>
      </header>

      {/* Language tabs */}
      <div style={{
        display: 'flex', gap: '0.375rem', padding: '0.625rem 1rem',
        borderBottom: '1px solid var(--border)', background: 'var(--bg)',
      }}>
        {LANGUAGES.map(l => (
          <button
            key={l.id}
            onClick={() => setLanguage(l.id)}
            style={{
              display: 'flex', alignItems: 'center', gap: '0.375rem',
              padding: '0.375rem 0.75rem', borderRadius: '6px',
              border: `1px solid ${language === l.id ? l.color : 'var(--border)'}`,
              background: language === l.id ? `${l.color}15` : 'transparent',
              color: language === l.id ? l.color : 'var(--muted)',
              fontWeight: language === l.id ? 700 : 400,
              fontSize: '0.8125rem', cursor: 'pointer',
              transition: 'all 0.15s',
            }}
          >
            <span>{l.icon}</span> {l.label}
          </button>
        ))}
        <div style={{ flex: 1 }} />
        {/* Example snippets */}
        {EXAMPLES[language]?.map((_, i) => (
          <button
            key={i}
            className="btn-text"
            onClick={() => loadExample(i)}
            style={{ fontSize: '0.6875rem', padding: '0.25rem 0.5rem', color: 'var(--muted)' }}
          >
            Contoh {i + 1}
          </button>
        ))}
      </div>

      {/* Main area */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
        {/* Editor */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', borderRight: '1px solid var(--border)' }}>
          <div style={{
            padding: '0.5rem 0.75rem', fontSize: '0.6875rem', color: 'var(--muted)',
            borderBottom: '1px solid var(--border)', background: 'var(--bg)',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <span style={{ fontWeight: 600 }}>EDITOR</span>
            <span style={{ opacity: 0.5 }}>&middot;</span>
            <span>{LANGUAGES.find(l => l.id === language)?.label}</span>
          </div>
          <textarea
            ref={textareaRef}
            value={code}
            onChange={e => setCode(e.target.value)}
            onKeyDown={handleKeyDown}
            spellCheck={false}
            style={{
              flex: 1, border: 'none', outline: 'none', resize: 'none',
              padding: '0.75rem', background: 'var(--bg)',
              color: 'var(--fg)', fontSize: '0.875rem', lineHeight: 1.6,
              fontFamily: '"JetBrains Mono", "Fira Code", "Cascadia Code", monospace',
              tabSize: 2,
            }}
          />
          <div style={{
            padding: '0.5rem 0.75rem', borderTop: '1px solid var(--border)',
            background: 'var(--bg)', display: 'flex', justifyContent: 'flex-end',
          }}>
            <button
              className="btn-primary"
              onClick={handleRun}
              disabled={loading || !code.trim()}
              style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.8125rem' }}
            >
              {loading ? <RotateCcw size={14} className="spinner" /> : <Play size={14} />}
              Jalankan
            </button>
          </div>
        </div>

        {/* Output panel */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: 'var(--bg)' }}>
          <div style={{
            display: 'flex', alignItems: 'center', gap: '0.5rem',
            padding: '0.5rem 0.75rem', fontSize: '0.6875rem', color: 'var(--muted)',
            borderBottom: '1px solid var(--border)',
          }}>
            <button
              onClick={() => setOutputTab('output')}
              style={{
                padding: '0.25rem 0.5rem', borderRadius: '4px', cursor: 'pointer',
                background: outputTab === 'output' ? 'var(--card)' : 'transparent',
                color: outputTab === 'output' ? 'var(--fg)' : 'var(--muted)',
                fontWeight: outputTab === 'output' ? 600 : 400,
                border: 'none', fontSize: '0.6875rem',
                display: 'flex', alignItems: 'center', gap: '0.25rem',
              }}
            >
              <CheckCircle size={12} color="var(--green)" /> Output
            </button>
            <button
              onClick={() => setOutputTab('error')}
              style={{
                padding: '0.25rem 0.5rem', borderRadius: '4px', cursor: 'pointer',
                background: outputTab === 'error' ? 'var(--card)' : 'transparent',
                color: outputTab === 'error' ? 'var(--fg)' : 'var(--muted)',
                fontWeight: outputTab === 'error' ? 600 : 400,
                border: 'none', fontSize: '0.6875rem',
                display: 'flex', alignItems: 'center', gap: '0.25rem',
              }}
            >
              <XCircle size={12} color="var(--red)" /> Error
            </button>
            <div style={{ flex: 1 }} />
            {result && (
              <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.625rem' }}>
                <Clock size={10} /> {result.duration}ms
                <span style={{ opacity: 0.5 }}>&middot;</span>
                Exit: {result.exitCode ?? '-'}
              </span>
            )}
          </div>

          <div style={{ flex: 1, overflow: 'auto', padding: '0.75rem' }}>
            {!result && (
              <div style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                height: '100%', minHeight: '150px', color: 'var(--muted)', gap: '0.5rem', opacity: 0.6,
              }}>
                <Terminal size={36} />
                <p style={{ margin: 0, fontSize: '0.8125rem' }}>Tulis code lalu tekan <kbd style={{ padding: '0.125rem 0.375rem', background: 'var(--card)', borderRadius: '4px', border: '1px solid var(--border)', fontSize: '0.6875rem' }}>Ctrl+Enter</kbd></p>
              </div>
            )}

            {result && (
              <div>
                {result.error && outputTab === 'error' && (
                  <div style={{
                    padding: '0.75rem 1rem', borderRadius: '8px', marginBottom: '0.75rem',
                    background: 'rgba(239,68,68,0.08)',
                    border: '1px solid rgba(239,68,68,0.2)',
                    color: 'var(--red)', fontSize: '0.8125rem', fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap', lineHeight: 1.5,
                  }}>
                    {result.error}
                  </div>
                )}
                {outputTab === 'output' && (
                  <div style={{
                    padding: '0.75rem 1rem', borderRadius: '8px',
                    background: 'rgba(34,197,94,0.04)',
                    border: '1px solid var(--border)',
                    fontSize: '0.8125rem', fontFamily: 'monospace',
                    whiteSpace: 'pre-wrap', lineHeight: 1.5, color: 'var(--fg)',
                    minHeight: '50px',
                  }}>
                    {result.output || <span style={{ color: 'var(--muted)', fontStyle: 'italic' }}>Tidak ada output</span>}
                  </div>
                )}
                {/* Status */}
                <div style={{
                  marginTop: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.75rem',
                  fontSize: '0.75rem', color: 'var(--muted)',
                }}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    {result.exitCode === 0 ? <CheckCircle size={12} color="var(--green)" /> : <XCircle size={12} color="var(--red)" />}
                    Exit code: {result.exitCode ?? 'N/A'}
                  </span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <Clock size={12} /> {result.duration}ms
                  </span>
                </div>
              </div>
            )}

            {/* History */}
            {history.length > 0 && (
              <div style={{ marginTop: '1.5rem', borderTop: '1px solid var(--border)', paddingTop: '0.75rem' }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--muted)', marginBottom: '0.5rem' }}>
                  Riwayat ({history.length})
                </div>
                {history.slice(0, 10).map((h, i) => (
                  <div key={i} onClick={() => { setLanguage(h.language); setCode(h.code); setResult(h.result) }} style={{
                    padding: '0.375rem 0.5rem', borderRadius: '4px', cursor: 'pointer',
                    fontSize: '0.6875rem', fontFamily: 'monospace',
                    color: 'var(--muted)', marginBottom: '0.125rem',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    transition: 'background 0.15s',
                  }}
                    onMouseEnter={e => { e.currentTarget.style.background = 'var(--card-hover, rgba(255,255,255,0.04))'; e.currentTarget.style.color = 'var(--fg)' }}
                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--muted)' }}>
                    <span style={{ opacity: 0.5, marginRight: '0.5rem' }}>[{h.language}]</span>
                    {h.code.split('\n')[0].slice(0, 80)}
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
