import { useEffect, useState } from 'react'
import { useParams, useNavigate, useLocation } from 'react-router-dom'
import { BookOpen, Terminal, FileQuestion, Award, CheckCircle, ChevronRight, ChevronDown, Zap, BarChart3, ArrowLeft, Play, Loader2, Sun, Moon, RefreshCw, Lightbulb } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'

type Scenario = { id: string; title: string; desc: string; order: number; type: string; xpReward: number; completed: boolean; attempts: number; difficulty?: string; inProgress?: boolean }
type Module = { id: string; title: string; desc: string; order: number; xpReward: number; totalScenarios: number; completedScenarios: number; scenarios: Scenario[] }

function typeIcon(type: string) {
  switch (type) {
    case 'lesson': return <BookOpen size={16} />
    case 'lesson-lab': return <><BookOpen size={16} /><Terminal size={16} /></>
    case 'terminal-lab': return <Terminal size={16} />
    case 'multiple-choice': return <FileQuestion size={16} />
    case 'exam': return <Award size={16} />
    default: return <FileQuestion size={16} />
  }
}

function typeLabel(type: string) {
  switch (type) {
    case 'lesson': return 'Materi'
    case 'lesson-lab': return 'Materi + Lab'
    case 'terminal-lab': return 'Lab'
    case 'multiple-choice': return 'Kuis'
    case 'exam': return 'Ujian Akhir'
    default: return type
  }
}

function typeBadgeClass(type: string) {
  if (type === 'lesson' || type === 'lesson-lab') return 'lesson'
  if (type === 'multiple-choice' || type === 'exam') return 'quiz'
  if (type === 'terminal-lab') return 'lab'
  return ''
}

function difficultyLabel(d: string) {
  const map: Record<string, string> = { beginner: 'Pemula', intermediate: 'Menengah', advanced: 'Lanjutan' }
  return map[d] || d
}

export default function Modules() {
  const { trackSlug } = useParams()
  const navigate = useNavigate()
  const location = useLocation()
  const { theme, toggle: toggleTheme } = useTheme()
  const [track, setTrack] = useState<{ name: string; icon: string; modules: Module[]; placement?: { done: boolean; recommendedModule: number; answers: any } } | null>(null)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [scrollToModule, setScrollToModule] = useState<string | null>(null)
  const [filterType, setFilterType] = useState<string>('all')
  const [filterStatus, setFilterStatus] = useState<string>('all')

  useEffect(() => {
    fetch(`/api/tracks/${trackSlug}`)
      .then(r => r.json())
      .then((d) => {
        setTrack(d)
        const state = location.state as { moduleId?: string } | null
        if (state?.moduleId && d.modules.some((m: Module) => m.id === state.moduleId)) {
          setExpanded({ [state.moduleId]: true })
          setScrollToModule(state.moduleId)
        } else {
          const firstIncomplete = d.modules.find((m: Module) => m.completedScenarios < m.totalScenarios)
          if (firstIncomplete) setExpanded({ [firstIncomplete.id]: true })
          else if (d.modules.length > 0) setExpanded({ [d.modules[0].id]: true })
        }
      })
      .catch(() => navigate('/login'))
  }, [trackSlug, navigate, location.state])

  useEffect(() => {
    if (!scrollToModule) return
    const el = document.getElementById(`module-${scrollToModule}`)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      setScrollToModule(null)
    }
  }, [scrollToModule, expanded])

  if (!track) return (
    <div>
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
      </header>
      <div className="loading-state" style={{ marginTop: '4rem' }}>
        <Loader2 size={40} className="spinner" />
        <p>Memuat modul...</p>
      </div>
    </div>
  )

  const totalScenarios = (track?.modules || []).reduce((s, m) => s + m.totalScenarios, 0)
  const completedScenarios = (track?.modules || []).reduce((s, m) => s + m.completedScenarios, 0)
  const overallPct = totalScenarios > 0 ? Math.round(completedScenarios / totalScenarios * 100) : 0

  function findNextScenario() {
    if (!track) return null
    // Prefer in-progress scenario first
    for (const mod of track.modules) {
      const resume = mod.scenarios.find(s => s.inProgress)
      if (resume) return resume
    }
    // Fallback to first incomplete
    for (const mod of track.modules) {
      const next = mod.scenarios.find(s => !s.completed)
      if (next) return next
    }
    return null
  }

  function toggleModule(id: string) {
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }))
  }

  const nextScenario = findNextScenario()
  const resumedScenario = (() => {
    if (!track) return null
    for (const mod of track.modules) {
      const s = mod.scenarios.find(s => s.inProgress)
      if (s) return s
    }
    return null
  })()

  // Count scenarios by type for filter
  const allScenarios = track.modules.flatMap(m => m.scenarios)
  const typeCounts: Record<string, number> = {}
  const statusCounts: Record<string, number> = { completed: 0, notCompleted: 0 }
  allScenarios.forEach(s => {
    typeCounts[s.type] = (typeCounts[s.type] || 0) + 1
    if (s.completed) statusCounts.completed++
    else statusCounts.notCompleted++
  })

  function filteredScenarios(scenarios: Scenario[]) {
    return scenarios.filter(s => {
      if (filterType !== 'all' && s.type !== filterType) return false
      if (filterStatus === 'completed' && !s.completed) return false
      if (filterStatus === 'notCompleted' && s.completed) return false
      return true
    })
  }

  return (
    <div className="page-content">
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
        <div className="app-header-right">
          <button className="btn-text" onClick={() => navigate('/dashboard')}><ArrowLeft size={14} /> Dashboard</button>
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <div className="container">
        <div className="track-header">
          <div className="track-header-info" style={{ flex: 1 }}>
            <h1>{track.name}</h1>
            <p>{totalScenarios} skenario &middot; {completedScenarios} selesai</p>
            <div className="track-header-stats">
              <div className="track-stat">
                <div className="track-stat-value">{overallPct}%</div>
                <div className="track-stat-label">Progress</div>
              </div>
              <div className="track-stat">
                <div className="track-stat-value">{track.modules.length}</div>
                <div className="track-stat-label">Modul</div>
              </div>
              <div className="track-stat">
                <div className="track-stat-value">{totalScenarios}</div>
                <div className="track-stat-label">Skenario</div>
              </div>
            </div>
          </div>
          {nextScenario && (
            <button className="btn-primary" onClick={() => navigate(`/lab/${nextScenario.id}`)} style={{ width: 'auto', padding: '0.625rem 1.25rem', flexShrink: 0 }}>
              <Play size={16} /> Lanjutkan
            </button>
          )}
        </div>

        {resumedScenario && (
          <div className="resume-banner" onClick={() => navigate(`/lab/${resumedScenario.id}`)}>
            <div className="resume-banner-left">
              <div className="resume-banner-icon"><RefreshCw size={16} /></div>
              <div className="resume-banner-text">
                <span className="resume-banner-title">{resumedScenario.title}</span>
                <span className="resume-banner-sub">Sedang dikerjakan — lanjutkan?</span>
              </div>
            </div>
            <button className="btn-primary btn-resume" onClick={(e) => { e.stopPropagation(); navigate(`/lab/${resumedScenario.id}`) }} style={{ width: 'auto' }}>
              <Play size={14} /> Lanjutkan
            </button>
          </div>
        )}

        <div className="xp-bar-container" style={{ marginBottom: '1.5rem' }}>
          <div className="xp-bar-header">
            <span className="label"><BarChart3 size={14} /> Progress Track</span>
            <span className="value">{completedScenarios}/{totalScenarios}</span>
          </div>
          <div className="xp-bar-track">
            <div className="xp-bar-fill" style={{ width: `${overallPct}%` }} />
          </div>
        </div>

        {track.placement?.done && track.placement.recommendedModule > 1 && (
          <div className="placement-banner">
            <Lightbulb size={16} />
            <span>Berdasarkan tes diagnostik, Anda bisa mulai dari <strong>Modul {track.placement.recommendedModule}</strong>. Modul sebelumnya tetap bisa diakses kapan saja.</span>
          </div>
        )}

        <div className="filter-bar">
          <div className={`filter-btn ${filterType === 'all' ? 'active' : ''}`} onClick={() => setFilterType('all')}>
            Semua <span className="filter-count">{allScenarios.length}</span>
          </div>
          {['lesson', 'lesson-lab', 'terminal-lab', 'multiple-choice', 'exam'].map(type => (
            <div key={type} className={`filter-btn ${filterType === type ? 'active' : ''}`} onClick={() => setFilterType(filterType === type ? 'all' : type)}>
              {typeIcon(type)} {typeLabel(type)} <span className="filter-count">{typeCounts[type] || 0}</span>
            </div>
          ))}
          <div style={{ flex: 1 }} />
          <div className={`filter-btn ${filterStatus === 'completed' ? 'active' : ''}`} onClick={() => setFilterStatus(filterStatus === 'completed' ? 'all' : 'completed')}>
            <CheckCircle size={12} /> Selesai <span className="filter-count">{statusCounts.completed}</span>
          </div>
          <div className={`filter-btn ${filterStatus === 'notCompleted' ? 'active' : ''}`} onClick={() => setFilterStatus(filterStatus === 'notCompleted' ? 'all' : 'notCompleted')}>
            Belum <span className="filter-count">{statusCounts.notCompleted}</span>
          </div>
        </div>

        {track.modules.map(mod => {
          const pct = mod.totalScenarios > 0 ? Math.round(mod.completedScenarios / mod.totalScenarios * 100) : 0
          const isOpen = expanded[mod.id]
          const allDone = mod.completedScenarios === mod.totalScenarios
          const visibleScenarios = filteredScenarios(mod.scenarios)
          if (visibleScenarios.length === 0) return null
          return (
            <div key={mod.id} id={`module-${mod.id}`} className={`module-card ${allDone ? 'module-done' : ''}`}>
              <div className="module-header" onClick={() => toggleModule(mod.id)}>
                <div className="module-header-left">
                  <h2>Modul {mod.order}: {mod.title}</h2>
                  <div className="desc">{mod.desc}</div>
                  <div className="module-meta">
                    <span>{mod.totalScenarios} skenario</span>
                    <span>&middot;</span>
                    <span>{mod.xpReward} XP</span>
                    <div className="module-progress-compact">
                      <span>&middot;</span>
                      <div className="mini-bar"><div className="mini-fill" style={{ width: `${pct}%` }} /></div>
                      <span>{mod.completedScenarios}/{mod.totalScenarios}</span>
                    </div>
                    {allDone && <CheckCircle size={14} color="var(--green)" />}
                  </div>
                </div>
                <div className="module-expand">
                  {isOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </div>
              </div>

              {isOpen && (
                <div className="scenario-list">
                  {visibleScenarios.map((s, idx) => {
                    const isNext = !s.completed && !mod.scenarios.slice(0, idx).some(prev => !prev.completed) && !track.modules
                      .slice(0, track.modules.indexOf(mod))
                      .some(m2 => m2.scenarios.some(s2 => !s2.completed))
                    return (
                      <div key={s.id} className={`scenario-item ${s.completed ? 'completed' : ''} ${s.inProgress ? 'in-progress' : ''} ${isNext ? 'scenario-next' : ''}`}
                        onClick={() => navigate(`/lab/${s.id}`)}>
                        <div className="scenario-type-icon">{typeIcon(s.type)}</div>
                        <div className="scenario-info">
                          <div className="title">{idx + 1}. {s.title}</div>
                          <div className="meta">
                            <span className={`scenario-badge ${typeBadgeClass(s.type)}`}>{typeLabel(s.type)}</span>
                            {s.difficulty && s.difficulty !== 'beginner' && (
                              <span className={`difficulty-badge ${s.difficulty}`}>{difficultyLabel(s.difficulty)}</span>
                            )}
                            {s.attempts > 0 && <span>{s.attempts}x coba</span>}
                            {s.inProgress && <span className="resume-badge">Lanjutkan</span>}
                          </div>
                        </div>
                        <div className="scenario-xp">+{s.xpReward} XP</div>
                        <div className={`scenario-check ${s.completed ? 'done' : ''} ${s.inProgress ? 'resume' : ''}`}>
                          {s.completed ? <CheckCircle size={14} /> : s.inProgress ? <Play size={12} /> : isNext ? <Play size={12} /> : null}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
