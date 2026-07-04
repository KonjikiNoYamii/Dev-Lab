import { useEffect, useState, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, BookOpen, Terminal, FileQuestion, Award, Users, X } from 'lucide-react'
import { api } from '../api/auth'

interface SearchResult {
  id: string
  title: string
  type: string
  moduleTitle: string
  trackSlug: string
}

interface CommunityResult {
  id: string
  title: string
  type: string
  user: { name: string }
}

export default function SearchModal({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [communityResults, setCommunityResults] = useState<CommunityResult[]>([])
  const [loading, setLoading] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    if (query.length < 2) { setResults([]); setCommunityResults([]); return }
    setLoading(true)
    Promise.all([
      api(`/api/search?q=${encodeURIComponent(query)}`).then(d => d.results || []),
      api(`/api/community/search?q=${encodeURIComponent(query)}`).then(d => d.results || []),
    ])
      .then(([official, community]) => {
        setResults(official)
        setCommunityResults(community)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [query])

  function typeIcon(type: string) {
    if (type === 'lesson') return <BookOpen size={14} />
    if (type === 'terminal-lab') return <Terminal size={14} />
    if (type === 'exam') return <Award size={14} />
    return <FileQuestion size={14} />
  }

  const hasResults = results.length > 0 || communityResults.length > 0

  return (
    <div className="search-overlay" onClick={onClose}>
      <div className="search-modal" onClick={e => e.stopPropagation()}>
        <div className="search-input-wrap">
          <Search size={18} color="var(--muted)" />
          <input
            ref={inputRef}
            className="search-input"
            placeholder="Cari skenario, modul, topik, atau komunitas..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
          <button className="search-close" onClick={onClose}><X size={18} /></button>
        </div>
        {loading && <div className="search-loading">Mencari...</div>}
        {hasResults && (
          <div className="search-results">
            {results.length > 0 && (
              <>
                <div className="search-section-label">Kurikulum Resmi</div>
                {results.map(r => (
                  <div key={r.id} className="search-item" onClick={() => { onClose(); navigate(`/lab/${r.id}`) }}>
                    <div className="search-item-icon">{typeIcon(r.type)}</div>
                    <div className="search-item-info">
                      <div className="search-item-title">{r.title}</div>
                      <div className="search-item-meta">{r.moduleTitle}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {communityResults.length > 0 && (
              <>
                <div className="search-section-label">Komunitas</div>
                {communityResults.map(r => (
                  <div key={r.id} className="search-item" onClick={() => { onClose(); navigate(`/community/${r.id}`) }}>
                    <div className="search-item-icon"><Users size={14} /></div>
                    <div className="search-item-info">
                      <div className="search-item-title">{r.title}</div>
                      <div className="search-item-meta">oleh {r.user?.name || 'Anonymous'}</div>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>
        )}
        {query.length >= 2 && !loading && !hasResults && (
          <div className="search-empty">
            <div className="empty-icon" style={{ marginBottom: '0.5rem' }}><Search size={24} /></div>
            <p>Tidak ditemukan untuk "<strong>{query}</strong>"</p>
            <p style={{ fontSize: '0.75rem', marginTop: '0.25rem', color: 'var(--muted)' }}>Coba gunakan kata kunci lain yang lebih spesifik.</p>
          </div>
        )}
        {query.length < 2 && (
          <div className="search-hint">
            <div className="empty-icon" style={{ marginBottom: '0.5rem' }}><Search size={24} /></div>
            <p>Ketik minimal 2 karakter untuk mencari skenario, modul, atau topik.</p>
          </div>
        )}
      </div>
    </div>
  )
}
