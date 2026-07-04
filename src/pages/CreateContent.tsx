import { useEffect, useState, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Zap, ArrowLeft, Save, Globe, Sun, Moon, Plus, Trash2, Eye, X, Loader2, ChevronDown, ChevronUp, Lock, Terminal, CheckCircle, FileQuestion, Bot, Check, AlertCircle, Info, Lightbulb, XCircle, AlertTriangle } from 'lucide-react'
import { useTheme } from '../hooks/useTheme'
import { useAuth } from '../api/auth'
import { createCommunity, updateCommunity, getCommunityDetail, publishCommunity, deleteCommunity, evaluateCommunity, previewExec, previewSubmitQuiz, type CommunityScenario, type AIGeneratedContent } from '../api/community'
import { showToast } from '../components/Toast'
import FileManager from '../components/FileManager'
import CLITerminal from '../components/CLITerminal'
import AISetup from '../components/AISetup'

interface LabStep {
  id: string
  instruction: string
  hint?: string
  why?: string
  validation?: string
}

interface QuizQuestion {
  question: string
  options: string[]
  correctIndex: number
  explanation: string
}

interface EnvFile {
  path: string
  content: string
}

interface EnvVar {
  key: string
  value: string
}

type ContentType = 'lesson' | 'terminal-lab' | 'lesson-lab' | 'multiple-choice'

const typeOptions: { value: ContentType; label: string }[] = [
  { value: 'lesson', label: 'Materi' },
  { value: 'terminal-lab', label: 'Lab Terminal' },
  { value: 'lesson-lab', label: 'Materi + Lab' },
  { value: 'multiple-choice', label: 'Kuis' },
]

function makeId() { return 's' + Date.now() }

const VALIDATION_TYPES = [
  { value: 'command_history', label: 'Perintah diketik', fields: ['command'] as const, desc: 'Pastikan user pernah mengetik perintah tertentu (contoh: whoami)' },
  { value: 'output_contains', label: 'Output mengandung', fields: ['contains'] as const, desc: 'Pastikan output dari perintah mengandung teks tertentu (contoh: root)' },
  { value: 'file_exists', label: 'File sudah ada', fields: ['path'] as const, desc: 'Pastikan file sudah dibuat (contoh: /home/project/file.txt)' },
  { value: 'file_contains', label: 'Isi file', fields: ['path', 'contains'] as const, desc: 'Pastikan file berisi teks tertentu' },
  { value: 'dir_exists', label: 'Folder sudah ada', fields: ['path'] as const, desc: 'Pastikan direktori sudah dibuat' },
  { value: 'docker_image', label: 'Docker Image', fields: ['contains'] as const, desc: 'Pastikan image sudah di-pull' },
  { value: 'docker_container', label: 'Container ada', fields: ['command'] as const, desc: 'Pastikan container sudah dibuat' },
  { value: 'docker_container_running', label: 'Container running', fields: ['command'] as const, desc: 'Pastikan container sedang berjalan' },
]

function ValidationBuilder({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  let rules: any[] = []
  try { rules = JSON.parse(value || '[]') } catch { rules = [] }
  if (!Array.isArray(rules)) rules = []

  function addRule(type: string) {
    const t = VALIDATION_TYPES.find(v => v.value === type)
    if (!t) return
    const rule: any = { type }
    if (t.fields.includes('command')) rule.command = ''
    if (t.fields.includes('path')) rule.path = ''
    if (t.fields.includes('contains')) rule.contains = ''
    onChange(JSON.stringify([...rules, rule], null, 2))
  }

  function updateRule(idx: number, field: string, val: string) {
    const next = [...rules]
    next[idx] = { ...next[idx], [field]: val }
    onChange(JSON.stringify(next, null, 2))
  }

  function removeRule(idx: number) {
    onChange(JSON.stringify(rules.filter((_: any, i: number) => i !== idx), null, 2))
  }

  const emptyState = rules.length === 0

  return (
    <div className="validation-builder">
      <div className="validation-types">
        {VALIDATION_TYPES.map(t => (
          <button key={t.value} type="button" className="validation-add-btn" onClick={() => addRule(t.value)} title={t.desc}>
            + {t.label}
          </button>
        ))}
      </div>
      {!emptyState ? (
        <>
          <div className="validation-rules">
            {rules.map((rule: any, idx: number) => {
              const t = VALIDATION_TYPES.find(v => v.value === rule.type)
              if (!t) return null
              return (
                <div key={idx} className="validation-rule-card">
                  <div className="validation-rule-info">
                    <span className="validation-rule-type">{t.label}</span>
                    <span className="validation-rule-desc">{t.desc}</span>
                  </div>
                  <div className="validation-rule-fields">
                    {t.fields.map(f => (
                      <input key={f} type="text"
                        value={rule[f] || ''}
                        onChange={e => updateRule(idx, f, e.target.value)}
                        placeholder={f === 'command' ? 'contoh: whoami' : f === 'path' ? '/home/file.txt' : f === 'contains' ? 'teks' : '...'}
                      />
                    ))}
                  </div>
                  <button type="button" className="validation-rule-remove" onClick={() => removeRule(idx)}>
                    <Trash2 size={12} />
                  </button>
                </div>
              )
            })}
          </div>
          <p className="validation-count">{rules.length} aturan validasi — semua harus lolos agar langkah dianggap benar</p>
        </>
      ) : (
        <p className="validation-empty">Kosong = langkah dianggap benar dengan perintah apapun</p>
      )}
    </div>
  )
}

export default function CreateContent() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { theme, toggle: toggleTheme } = useTheme()
  const { user } = useAuth()

  const [title, setTitle] = useState('')
  const [desc, setDesc] = useState('')
  const [instructions, setInstructions] = useState('')
  const [type, setType] = useState<ContentType>('lesson')
  const [language, setLanguage] = useState('id')
  const [difficulty, setDifficulty] = useState('beginner')
  const [tagsStr, setTagsStr] = useState('')
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(false)
  const [visibility, setVisibility] = useState<'public' | 'private'>('public')
  const [aiEvalState, setAiEvalState] = useState<'idle' | 'evaluating' | 'success' | 'fallback'>('idle')
  const [aiEvalScore, setAiEvalScore] = useState(0)

  const [environmentFiles, setEnvironmentFiles] = useState<EnvFile[]>([])
  const [envVars, setEnvVars] = useState<EnvVar[]>([])
  const [dockerImages, setDockerImages] = useState<string[]>([])
  const [dockerInput, setDockerInput] = useState('')

  const [timeLimit, setTimeLimit] = useState(60)
  const [maxAttempts, setMaxAttempts] = useState(1)
  const [passingScore, setPassingScore] = useState(70)

  const [showEnvSettings, setShowEnvSettings] = useState(false)
  const [showTestSettings, setShowTestSettings] = useState(false)

  // Lab: steps
  const [steps, setSteps] = useState<LabStep[]>([{ id: makeId(), instruction: '', hint: '', why: '', validation: '' }])

  // Quiz: questions
  const [questions, setQuestions] = useState<QuizQuestion[]>([{ question: '', options: ['', ''], correctIndex: 0, explanation: '' }])

  // Preview / edit mode for lab steps
  const [expandedStep, setExpandedStep] = useState<string | null>(null)

  // Interactive preview mode
  const [previewMode, setPreviewMode] = useState(false)
  const [previewRunning, setPreviewRunning] = useState(false)
  const [previewComplete, setPreviewComplete] = useState(false)
  const [previewInput, setPreviewInput] = useState('')
  const [previewHistory, setPreviewHistory] = useState<string[]>([])
  const [previewHistoryIdx, setPreviewHistoryIdx] = useState(-1)
  const previewOutputRef = useRef<HTMLDivElement>(null)
  const previewInputRef = useRef<HTMLInputElement>(null)
  const aiSetupRef = useRef<HTMLDivElement>(null)

  // Unsaved changes
  const [isDirty, setIsDirty] = useState(false)
  const initialRef = useRef('')
  useEffect(() => {
    const current = JSON.stringify({ title, desc, instructions, type, tagsStr, language, difficulty, visibility, steps, questions, environmentFiles, envVars, dockerImages, timeLimit, maxAttempts, passingScore })
    if (!initialRef.current) { initialRef.current = current; return }
    setIsDirty(current !== initialRef.current)
  }, [title, desc, instructions, type, tagsStr, language, difficulty, visibility, steps, questions, environmentFiles, envVars, dockerImages, timeLimit, maxAttempts, passingScore])

  useEffect(() => {
    if (!isDirty) return
    const handler = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = '' }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  function confirmLeave() {
    if (isDirty) return window.confirm('Ada perubahan yang belum disimpan. Yakin ingin meninggalkan halaman ini?')
    return true
  }

  // Lesson preview
  const [showLessonPreview, setShowLessonPreview] = useState(false)

  // Keyboard shortcuts — use ref to avoid stale closure on fast Ctrl+S
  const handleSaveRef = useRef(handleSave)
  handleSaveRef.current = handleSave
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault()
        handleSaveRef.current(false)
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [])

  // Lab preview state
  const [previewLabState, setPreviewLabState] = useState<any>(null)
  const [previewStepIndex, setPreviewStepIndex] = useState(0)
  const [previewOutput, setPreviewOutput] = useState<Array<{ command: string; output: string }>>([])
  const [previewPrompt, setPreviewPrompt] = useState('root@devlab:~$')
  const [previewStepChecks, setPreviewStepChecks] = useState<any[]>([])
  const [previewValidationErrors, setPreviewValidationErrors] = useState<string[]>([])

  // Quiz preview state
  const [previewQuizAnswers, setPreviewQuizAnswers] = useState<Record<number, number>>({})
  const [previewQuizSubmitted, setPreviewQuizSubmitted] = useState(false)
  const [previewQuizResults, setPreviewQuizResults] = useState<any[] | null>(null)
  const [previewQuizScore, setPreviewQuizScore] = useState(0)

  const isEdit = !!id

  useEffect(() => {
    previewOutputRef.current?.scrollTo({ top: previewOutputRef.current.scrollHeight, behavior: 'smooth' })
  }, [previewOutput])

  useEffect(() => {
    if (previewMode && previewInputRef.current) previewInputRef.current.focus()
  }, [previewMode])

  useEffect(() => {
    if (id) {
      setLoading(true)
      getCommunityDetail(id)
        .then(s => {
          setTitle(s.title)
          setDesc(s.desc)
          setInstructions(s.instructions)
          setType(s.type as ContentType)
          setLanguage(s.language)
          setDifficulty(s.difficulty)
          try { const t = JSON.parse(s.tags); setTagsStr(Array.isArray(t) ? t.join(', ') : '') } catch { setTagsStr('') }
          if (s.type === 'terminal-lab' || s.type === 'lesson-lab') {
            try {
              const cfg = typeof s.config === 'string' ? JSON.parse(s.config) : s.config
              if (cfg.steps) setSteps(cfg.steps.map((st: LabStep) => ({ ...st, id: st.id || makeId() })))
              if (cfg.environment?.files) {
                const files = Object.entries(cfg.environment.files).map(([path, content]) => ({ path, content: content as string }))
                setEnvironmentFiles(files)
              }
              if (cfg.environment?.envVars) {
                setEnvVars(cfg.environment.envVars.map((v: { key: string; value: string }) => ({ key: v.key, value: v.value })))
              }
              if (cfg.environment?.dockerImages) {
                setDockerImages(cfg.environment.dockerImages)
              }
              if (cfg.settings?.timeLimit !== undefined) setTimeLimit(cfg.settings.timeLimit)
              if (cfg.settings?.maxAttempts !== undefined) setMaxAttempts(cfg.settings.maxAttempts)
              if (cfg.settings?.passingScore !== undefined) setPassingScore(cfg.settings.passingScore)
            } catch {}
          }
          if (s.type === 'multiple-choice') {
            try {
              const cfg = typeof s.config === 'string' ? JSON.parse(s.config) : s.config
              if (cfg.questions) setQuestions(cfg.questions)
              if (cfg.settings?.timeLimit !== undefined) setTimeLimit(cfg.settings.timeLimit)
              if (cfg.settings?.maxAttempts !== undefined) setMaxAttempts(cfg.settings.maxAttempts)
              if (cfg.settings?.passingScore !== undefined) setPassingScore(cfg.settings.passingScore)
            } catch {}
          }
        })
        .catch(() => navigate('/community'))
        .finally(() => setLoading(false))
    }
  }, [id, navigate])

  function handleAIGenerate(data: AIGeneratedContent) {
    // Only update metadata on first generation (or if still empty)
    setTitle(prev => prev || data.title)
    setDesc(prev => prev || data.desc)
    setInstructions(prev => prev || data.instructions)
    setType(prev => prev || data.type as ContentType)
    setTagsStr(prev => prev || data.tags.join(', '))
    setDifficulty(prev => prev || data.difficulty)

    // Append steps (dedup by instruction text)
    if (data.steps?.length > 0) {
      setSteps(prev => {
        // If existing steps are only the default empty one, replace them
        const allEmpty = prev.every(s => !s.instruction.trim())
        if (allEmpty) {
          return data.steps.map((st: any) => ({
            id: makeId(),
            instruction: st.instruction || '',
            hint: st.hint || '',
            why: st.why || '',
            validation: st.validation ? JSON.stringify(st.validation) : '',
          }))
        }
        const existing = new Set(prev.map(s => s.instruction.trim().toLowerCase()))
        const mapped = data.steps
          .filter((st: any) => !existing.has(st.instruction?.trim().toLowerCase()))
          .map((st: any) => ({
            id: makeId(),
            instruction: st.instruction || '',
            hint: st.hint || '',
            why: st.why || '',
            validation: st.validation ? JSON.stringify(st.validation) : '',
          }))
        return [...prev, ...mapped]
      })
    }

    // Append questions
    if (data.questions?.length > 0) {
      setQuestions(prev => {
        const existing = new Set(prev.map(q => q.question.trim().toLowerCase()))
        const qs = data.questions
          .filter((q: any) => !existing.has(q.question?.trim().toLowerCase()))
          .map((q: any) => ({
            question: q.question || '',
            options: Array.isArray(q.options) ? q.options : ['', ''],
            correctIndex: typeof q.correctIndex === 'number' ? q.correctIndex : 0,
            explanation: q.explanation || '',
          }))
        return [...prev, ...qs]
      })
    }

    // Merge files (new path = add, existing path = overwrite)
    if (data.files) {
      setEnvironmentFiles(prev => {
        const existing = new Map(prev.map(f => [f.path, f]))
        for (const [path, content] of Object.entries(data.files)) {
          existing.set(path, { path, content: content as string })
        }
        return Array.from(existing.values())
      })
    }

    // Merge env vars (new key = add, existing key = overwrite)
    if (data.envVars) {
      setEnvVars(prev => {
        const existing = new Map(prev.map(v => [v.key, v]))
        for (const [key, value] of Object.entries(data.envVars)) {
          if (['PATH', 'HOME', 'USER', 'SHELL', 'TERM', 'LANG'].includes(key)) continue
          existing.set(key, { key, value: value as string })
        }
        return Array.from(existing.values())
      })
    }

    // Append docker images (unique)
    if (data.dockerImages?.length > 0) {
      setDockerImages(prev => {
        const existing = new Set(prev)
        return [...prev, ...data.dockerImages.filter((img: string) => !existing.has(img))]
      })
    }

    // Settings (only if not yet set)
    if (data.settings) {
      setTimeLimit(prev => prev === 60 && data.settings.timeLimit ? data.settings.timeLimit : prev)
      setMaxAttempts(prev => prev === 1 && data.settings.maxAttempts ? data.settings.maxAttempts : prev)
      setPassingScore(prev => prev === 70 && data.settings.passingScore ? data.settings.passingScore : prev)
    }
  }

  function buildConfig(): Record<string, unknown> {
    const config: Record<string, unknown> = {}

    const isLab = type === 'terminal-lab' || type === 'lesson-lab'
    const isQuiz = type === 'multiple-choice'

    if (isLab) {
      config.steps = steps.filter(s => s.instruction.trim()).map(s => ({
        ...s,
        validation: (() => { try { const p = JSON.parse(s.validation || '[]'); return Array.isArray(p) ? p : [] } catch { return [] } })(),
      }))
    }
    if (isQuiz) {
      config.questions = questions.filter(q => q.question.trim())
    }
    if (type === 'lesson' || type === 'lesson-lab') {
      const sections = instructions.split('\n\n').filter(Boolean).map((content, i) => ({
        type: 'text',
        content,
        language: content.startsWith('```') ? content.match(/```(\w+)/)?.[1] : undefined,
      }))
      config.sections = sections
    }

    if (isLab || isQuiz) {
      const envFilesObj: Record<string, string> = {}
      environmentFiles.forEach(f => { if (f.path.trim()) envFilesObj[f.path.trim()] = f.content })
      const env: Record<string, unknown> = {}
      if (Object.keys(envFilesObj).length > 0) env.files = envFilesObj
      const filteredEnvVars = envVars.filter(v => v.key.trim())
      if (filteredEnvVars.length > 0) env.envVars = filteredEnvVars
      if (dockerImages.length > 0) env.dockerImages = dockerImages
      if (Object.keys(env).length > 0) config.environment = env

      config.settings = { timeLimit, maxAttempts, passingScore }
    }

    return config
  }

  function addDockerImage() {
    const img = dockerInput.trim()
    if (img && !dockerImages.includes(img)) {
      setDockerImages(prev => [...prev, img])
    }
    setDockerInput('')
  }

  function removeDockerImage(img: string) {
    setDockerImages(prev => prev.filter(i => i !== img))
  }

  function validate(): string | null {
    if (!title.trim()) return 'Judul wajib diisi'
    if ((type === 'terminal-lab' || type === 'lesson-lab') && steps.filter(s => s.instruction.trim()).length === 0) return 'Tambahkan minimal 1 langkah lab'
    if (type === 'multiple-choice') {
      const validQs = questions.filter(q => q.question.trim() && q.options.length >= 2)
      if (validQs.length === 0) return 'Tambahkan minimal 1 soal dengan 2 opsi jawaban'
      for (const q of questions) {
        if (!q.question.trim()) continue
        const filled = q.options.filter(o => o.trim())
        if (filled.length < 2) return `Soal "${q.question.slice(0, 30)}..." harus punya minimal 2 opsi`
      }
    }
    return null
  }

  async function handleSave(publish = false) {
    const err = validate()
    if (err) { showToast(err, 'error'); return }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        desc: desc.trim() || title.trim(),
        instructions: instructions.trim(),
        type,
        config: JSON.stringify(buildConfig()),
        tags: tagsStr.split(',').map(t => t.trim()).filter(Boolean),
        language,
        difficulty,
        visibility,
      }

      let result: CommunityScenario
      if (isEdit) {
        result = await updateCommunity(id!, payload)
      } else {
        result = await createCommunity(payload)
      }

      if (publish && !result.published) {
        result = await publishCommunity(result.id)
        try {
          await evaluateCommunity(result.id)
        } catch {}
      }

      showToast(isEdit ? 'Konten diperbarui!' : 'Konten dibuat!', 'success')
      if (!isEdit) navigate(`/community/${result.id}`)
    } catch (e) {
      showToast('Gagal menyimpan', 'error')
    } finally {
      setSaving(false)
    }
  }

  function handleTestNow() {
    setPreviewOutput([])
    setPreviewLabState(null)
    setPreviewStepIndex(0)
    setPreviewComplete(false)
    setPreviewPrompt('root@devlab:~$')
    setPreviewStepChecks([])
    setPreviewValidationErrors([])
    setPreviewHistory([])
    setPreviewHistoryIdx(-1)
    setPreviewInput('')
    setPreviewQuizAnswers({})
    setPreviewQuizSubmitted(false)
    setPreviewQuizResults(null)
    setPreviewQuizScore(0)
    setPreviewMode(true)
  }

  async function handlePublish() {
    const err = validate()
    if (err) { showToast(err, 'error'); return }
    setSaving(true)
    try {
      const payload = {
        title: title.trim(),
        desc: desc.trim() || title.trim(),
        instructions: instructions.trim(),
        type,
        config: JSON.stringify(buildConfig()),
        tags: tagsStr.split(',').map(t => t.trim()).filter(Boolean),
        language,
        difficulty,
        visibility,
      }

      let result: CommunityScenario
      if (isEdit) {
        result = await updateCommunity(id!, payload)
      } else {
        result = await createCommunity(payload)
      }

      if (!result.published) {
        result = await publishCommunity(result.id)
      }

      // Show AI evaluation popup
      setAiEvalState('evaluating')
      setSaving(false)

      const EVAL_TIMEOUT_MS = 120_000 // 2 minutes
      const FALLBACK_XP = 50

      const evalWithTimeout = new Promise<number>((resolve) => {
        const timer = setTimeout(() => resolve(-1), EVAL_TIMEOUT_MS)
        evaluateCommunity(result.id)
          .then(res => { clearTimeout(timer); resolve(res.aiScore) })
          .catch(() => { clearTimeout(timer); resolve(-1) })
      })

      const score = await evalWithTimeout
      if (score === -1) {
        setAiEvalScore(FALLBACK_XP)
        setAiEvalState('fallback')
      } else {
        setAiEvalScore(score)
        setAiEvalState('success')
      }

      showToast('Konten berhasil dipublikasikan!', 'success')
      // Navigate after user dismisses popup
    } catch (e) {
      showToast('Gagal mempublikasikan', 'error')
      setSaving(false)
      setAiEvalState('idle')
    }
  }

  async function handleDelete() {
    if (!id || !confirm('Hapus konten ini?')) return
    try {
      await deleteCommunity(id)
      showToast('Konten dihapus', 'success')
      navigate('/community')
    } catch {
      showToast('Gagal menghapus', 'error')
    }
  }

  function addStep() {
    setSteps(prev => [...prev, { id: makeId(), instruction: '', hint: '', why: '', validation: '' }])
    setExpandedStep(makeId())
  }

  function removeStep(stepId: string) {
    setSteps(prev => prev.filter(s => s.id !== stepId))
  }

  function updateStep(stepId: string, field: keyof LabStep, value: string) {
    setSteps(prev => prev.map(s => s.id === stepId ? { ...s, [field]: value } : s))
  }

  function addQuestion() {
    setQuestions(prev => [...prev, { question: '', options: ['', ''], correctIndex: 0, explanation: '' }])
  }

  function updateQuestion(idx: number, field: keyof QuizQuestion, value: unknown) {
    setQuestions(prev => prev.map((q, i) => i === idx ? { ...q, [field]: value } : q))
  }

  function updateOption(qIdx: number, oIdx: number, value: string) {
    setQuestions(prev => prev.map((q, i) => i === qIdx ? { ...q, options: q.options.map((o, j) => j === oIdx ? value : o) } : q))
  }

  function removeQuestion(idx: number) {
    setQuestions(prev => prev.filter((_, i) => i !== idx))
  }

  function exitPreview() {
    setPreviewMode(false)
  }

  async function handlePreviewExec(cmd: string) {
    if (!cmd.trim() || previewRunning || previewComplete) return
    const trimmed = cmd.trim()
    setPreviewOutput(prev => [...prev, { command: trimmed, output: '' }])
    setPreviewHistory(prev => [...prev, trimmed])
    setPreviewHistoryIdx(-1)
    setPreviewInput('')
    setPreviewRunning(true)
    try {
      const config = buildConfig()
      const res = await previewExec(config, trimmed, previewLabState, previewStepIndex)
      setPreviewLabState(res.state)
      setPreviewOutput(prev => {
        const updated = [...prev]
        const last = { ...updated[updated.length - 1], output: res.output }
        updated[updated.length - 1] = last
        if (res.stepComplete) {
          updated.push({ command: '', output: `\u2713 Step ${previewStepIndex + 1} passed!` })
        }
        if (res.labComplete) {
          updated.push({ command: '', output: '\uD83C\uDFC1 Lab complete! All steps finished.' })
        }
        return updated
      })
      if (res.state?.prompt) setPreviewPrompt(res.state.prompt)
      if (res.stepComplete) {
        setPreviewStepIndex(res.stepIndex)
        setPreviewStepChecks([])
        setPreviewValidationErrors([])
      } else if (!res.labComplete) {
        setPreviewStepChecks(res.stepChecks || [])
        setPreviewValidationErrors(res.validationErrors || [])
      }
      if (res.labComplete) {
        setPreviewComplete(true)
      }
    } catch (e: any) {
      setPreviewOutput(prev => {
        const updated = [...prev]
        const last = { ...updated[updated.length - 1], output: e.message || 'Error' }
        updated[updated.length - 1] = last
        return updated
      })
    }
    setPreviewRunning(false)
  }

  async function handlePreviewSubmitQuiz() {
    const cfg = buildConfig()
    const qs = (cfg.questions || []) as QuizQuestion[]
    const answers = qs.map((_, idx) => previewQuizAnswers[idx] ?? -1)
    try {
      const res = await previewSubmitQuiz(qs, answers)
      setPreviewQuizResults(res.results)
      setPreviewQuizScore(res.score)
      setPreviewQuizSubmitted(true)
    } catch {
      showToast('Gagal submit', 'error')
    }
  }

  if (loading) {
    return (
      <div className="page-content">
        <div className="loading-state" style={{ marginTop: '4rem' }}>
          <Loader2 size={40} className="spinner" />
          <p>Memuat...</p>
        </div>
      </div>
    )
  }

  const isLab = type === 'terminal-lab' || type === 'lesson-lab'
  const showEnvTest = isLab || type === 'multiple-choice'
  const filteredSteps = steps.filter(s => s.instruction.trim())
  const activeStep = !previewComplete ? filteredSteps[previewStepIndex] : undefined

  return (
    <div className="page-content" style={{ overflowX: 'hidden' }}>
      <style>{`
        .create-content-editor { gap: 2rem; }
        .create-content-editor .field { margin-bottom: 1.25rem; }
        .create-content-editor .field label { font-size: 0.9375rem; margin-bottom: 0.5rem; }
        .create-content-editor .field input,
        .create-content-editor .field textarea,
        .create-content-editor .field-select {
          font-size: 0.9375rem; padding: 0.75rem 1rem;
        }
        .create-content-editor .field-textarea-lg { min-height: 300px; }
        .create-content-editor .type-option { font-size: 0.9375rem; padding: 0.625rem 1rem; }
        .create-content-editor h1 { font-size: 1.5rem; }
        .create-content-editor .creator-actions .btn-text,
        .create-content-editor .creator-actions .btn-primary { font-size: 0.875rem; padding: 0.625rem 1.25rem; }

        /* Section cards */
        .section-card {
          background: var(--surface);
          border: 1px solid var(--border);
          border-radius: var(--radius);
          overflow: hidden;
        }
        .section-card-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.875rem 1rem;
          border-bottom: 1px solid var(--border);
          background: var(--surface-2);
        }
        .section-card-header label {
          font-size: 0.875rem;
          font-weight: 600;
          color: var(--fg);
          margin: 0;
        }
        .section-card-header .btn-text { font-size: 0.75rem; }
        .section-card > textarea,
        .section-card > .field-textarea-lg {
          border: none;
          border-radius: 0;
          background: transparent;
          padding: 0.75rem 1rem;
          font-size: 0.9375rem;
        }
        .section-card > .field-textarea-lg:focus {
          box-shadow: inset 0 0 0 1px var(--blue);
        }

        /* Step editor cards */
        .step-editor-card {
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          background: var(--bg);
          overflow: hidden;
          transition: border-color 0.15s, box-shadow 0.15s;
        }
        .step-editor-card:hover { border-color: var(--muted); }
        .step-editor-card.expanded {
          border-color: var(--blue);
          box-shadow: 0 0 0 1px rgba(59,130,246,0.15);
        }
        .step-editor-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.625rem 0.75rem;
          cursor: pointer;
          gap: 0.5rem;
          user-select: none;
        }
        .step-editor-header:hover { background: var(--surface); }
        .step-editor-header-left {
          display: flex;
          align-items: center;
          gap: 0.625rem;
          min-width: 0;
          flex: 1;
        }
        .step-editor-header-right {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          flex-shrink: 0;
        }
        .step-editor-badge {
          font-size: 0.75rem;
          font-weight: 600;
          padding: 0.125rem 0.5rem;
          border-radius: 999px;
          background: var(--surface-2);
          color: var(--blue-bright);
          border: 1px solid var(--border);
          flex-shrink: 0;
        }
        .step-editor-summary {
          font-size: 0.8125rem;
          color: var(--fg);
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }
        .step-editor-empty { color: var(--muted); font-style: italic; }
        .step-editor-body {
          padding: 0.75rem;
          border-top: 1px solid var(--border);
          display: flex;
          flex-direction: column;
          gap: 0.625rem;
        }
        .step-editor-field label {
          font-size: 0.8125rem;
          font-weight: 500;
          margin-bottom: 0.25rem;
          color: var(--muted);
        }
        .step-editor-field input,
        .step-editor-field textarea {
          width: 100%;
          font-size: 0.875rem;
          padding: 0.625rem 0.875rem;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: var(--radius-sm);
          color: var(--fg);
          outline: none;
          transition: border-color 0.15s;
        }
        .step-editor-field input:focus,
        .step-editor-field textarea:focus { border-color: var(--blue); }
        .step-editor-field textarea { resize: vertical; min-height: 60px; }

        /* Validation builder */
        .validation-builder { display: flex; flex-direction: column; gap: 0.5rem; }
        .validation-types {
          display: flex;
          gap: 0.375rem;
          flex-wrap: wrap;
        }
        .validation-add-btn {
          background: transparent;
          border: 1px dashed var(--border);
          color: var(--muted);
          font-size: 0.75rem;
          padding: 0.25rem 0.5rem;
          border-radius: 4px;
          cursor: pointer;
          transition: all 0.15s;
          white-space: nowrap;
        }
        .validation-add-btn:hover {
          border-color: var(--blue);
          color: var(--blue-bright);
          background: rgba(59,130,246,0.05);
        }
        .validation-rules {
          display: flex;
          flex-direction: column;
          gap: 0.375rem;
        }
        .validation-rule-card {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          padding: 0.5rem 0.75rem;
          border-radius: 6px;
          background: var(--surface-2);
          border: 1px solid var(--border);
        }
        .validation-rule-info {
          min-width: 110px;
          flex-shrink: 0;
        }
        .validation-rule-type {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--blue-bright);
          display: block;
        }
        .validation-rule-desc {
          font-size: 0.6rem;
          color: var(--muted);
          line-height: 1.3;
          display: block;
        }
        .validation-rule-fields {
          display: flex;
          gap: 0.375rem;
          flex: 1;
          min-width: 0;
        }
        .validation-rule-fields input {
          flex: 1;
          min-width: 80px;
          padding: 0.375rem 0.5rem;
          font-size: 0.75rem;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--fg);
          outline: none;
        }
        .validation-rule-fields input:focus { border-color: var(--blue); }
        .validation-rule-remove {
          background: none;
          border: none;
          color: var(--red);
          cursor: pointer;
          padding: 0.125rem;
          flex-shrink: 0;
          opacity: 0.6;
          transition: opacity 0.15s;
        }
        .validation-rule-remove:hover { opacity: 1; }
        .validation-count {
          font-size: 0.7rem;
          color: var(--muted);
          margin: 0;
        }
        .validation-empty {
          font-size: 0.75rem;
          color: var(--muted);
          font-style: italic;
          margin: 0;
        }

        /* Quiz editor */
        .quiz-question-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 0.625rem 0.75rem;
          border-bottom: 1px solid var(--border);
          background: var(--surface);
        }
        .quiz-option-row {
          display: flex;
          align-items: center;
          gap: 0.375rem;
        }
        .quiz-radio-label {
          display: flex;
          align-items: center;
          gap: 0.25rem;
          cursor: pointer;
          flex-shrink: 0;
          position: relative;
        }
        .quiz-radio-label input { display: none; }
        .quiz-radio-dot {
          width: 18px; height: 18px;
          border-radius: 50%;
          border: 2px solid var(--border);
          display: flex;
          align-items: center;
          justify-content: center;
          transition: all 0.15s;
        }
        .quiz-radio-label input:checked + .quiz-radio-dot {
          border-color: var(--blue);
          background: var(--blue);
          box-shadow: 0 0 0 3px rgba(59,130,246,0.15);
        }
        .quiz-radio-label input:checked + .quiz-radio-dot::after {
          content: '';
          width: 6px; height: 6px;
          border-radius: 50%;
          background: white;
        }
        .quiz-option-letter {
          font-size: 0.75rem;
          font-weight: 600;
          color: var(--muted);
          width: 20px;
          text-align: center;
        }
        .quiz-option-input {
          flex: 1;
          padding: 0.5rem 0.75rem;
          font-size: 0.875rem;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--fg);
          outline: none;
        }
        .quiz-option-input:focus { border-color: var(--blue); }

        /* Environment settings */
        .env-subsection {
          padding: 0.75rem 1rem;
          border-bottom: 1px solid var(--border);
        }
        .env-subsection:last-child { border-bottom: none; }
        .env-subsection-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 0.625rem;
        }
        .env-subsection-header label {
          font-size: 0.8125rem;
          font-weight: 600;
          color: var(--fg);
        }
        .env-var-row {
          display: flex;
          gap: 0.5rem;
          align-items: center;
        }
        .env-var-key {
          flex: 1;
          padding: 0.5rem 0.75rem;
          font-size: 0.8125rem;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--fg);
          outline: none;
          font-family: 'Ubuntu Mono', monospace;
        }
        .env-var-key:focus { border-color: var(--blue); }
        .env-var-value {
          flex: 2;
          padding: 0.5rem 0.75rem;
          font-size: 0.8125rem;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--fg);
          outline: none;
          font-family: 'Ubuntu Mono', monospace;
        }
        .env-var-value:focus { border-color: var(--blue); }
        .docker-input-row {
          display: flex;
          gap: 0.5rem;
          margin-bottom: 0.5rem;
        }
        .docker-input-row input {
          flex: 1;
          padding: 0.5rem 0.75rem;
          font-size: 0.8125rem;
          background: var(--bg);
          border: 1px solid var(--border);
          border-radius: 4px;
          color: var(--fg);
          outline: none;
          font-family: 'Ubuntu Mono', monospace;
        }
        .docker-input-row input:focus { border-color: var(--blue); }
        .docker-input-row .btn-text { font-size: 0.75rem; flex-shrink: 0; }
        .docker-tags {
          display: flex;
          flex-wrap: wrap;
          gap: 0.375rem;
        }
        .docker-tag {
          display: inline-flex;
          align-items: center;
          gap: 0.25rem;
          padding: 0.25rem 0.5rem;
          background: var(--surface-2);
          border-radius: 4px;
          border: 1px solid var(--border);
          font-size: 0.8125rem;
          font-family: 'Ubuntu Mono', monospace;
          color: var(--cyan);
        }
        .docker-tag svg {
          cursor: pointer;
          color: var(--muted);
          transition: color 0.15s;
        }
        .docker-tag svg:hover { color: var(--red); }

        /* Test settings */
        .test-settings-grid {
          display: flex;
          gap: 1rem;
          flex-wrap: wrap;
          padding: 0.75rem 1rem;
        }
        .test-settings-grid .field {
          flex: 1;
          min-width: 120px;
        }
        .test-settings-grid .field input {
          font-size: 0.875rem;
          padding: 0.625rem 0.875rem;
        }

        /* Empty state */
        .empty-state {
          padding: 2rem;
          text-align: center;
          color: var(--muted);
          font-size: 0.875rem;
          font-style: italic;
        }
      `}</style>
      <header className="app-header">
        <div className="app-header-left">
          <div className="app-header-logo" onClick={() => navigate('/dashboard')}>
            <Zap size={20} color="var(--yellow)" />
            <span>DevLab Academy</span>
          </div>
        </div>
        <div className="app-header-right">
          <button className="btn-text" onClick={() => navigate('/community')}><ArrowLeft size={14} /> Community</button>
          <button className="theme-toggle" onClick={toggleTheme} title={theme === 'dark' ? 'Mode Terang' : 'Mode Gelap'}>
            {theme === 'dark' ? <Sun size={14} /> : <Moon size={14} />}
          </button>
        </div>
      </header>

      <div 
        className="create-content-wrapper" 
        style={{
          maxWidth: '100%',
          margin: '0 auto',
          padding: '1.5rem 2rem',
          width: '100%',
        }}
      >
        <div className="create-content-editor" style={{ display: 'flex', gap: '2rem', alignItems: 'flex-start' }}>
          {/* ── Left column: metadata ── */}
          <div style={{ flex: '0 0 460px', minWidth: 0 }}>
            <h1 style={{ marginBottom: '1.5rem' }}>{isEdit ? 'Edit Konten' : 'Buat Konten Baru'}</h1>

            <div className="field">
              <label>Tipe Konten</label>
              <div className="type-selector">
                {typeOptions.map(t => (
                  <div
                    key={t.value}
                    className={`type-option ${type === t.value ? 'active' : ''}`}
                    onClick={() => setType(t.value)}
                  >
                    {t.label}
                  </div>
                ))}
              </div>
            </div>

            <div className="field">
              <label>Visibilitas</label>
              <div className="type-selector">
                <div className={`type-option ${visibility === 'public' ? 'active' : ''}`} onClick={() => setVisibility('public')}>
                  <Globe size={14} /> Public
                </div>
                <div className={`type-option ${visibility === 'private' ? 'active' : ''}`} onClick={() => setVisibility('private')}>
                  <Lock size={14} /> Private
                </div>
              </div>
            </div>

            <div ref={aiSetupRef}>
              <AISetup onGenerate={handleAIGenerate} difficulty={difficulty} language={language} />
            </div>

            <div className="field">
              <label>Judul</label>
              <input value={title} onChange={e => setTitle(e.target.value)} placeholder="Contoh: Belajar Docker Compose" />
            </div>

            <div className="field">
              <label>Deskripsi</label>
              <textarea
                className="field-textarea"
                value={desc}
                onChange={e => setDesc(e.target.value)}
                placeholder="Deskripsi singkat tentang konten ini"
                rows={3}
              />
            </div>

            <div className="field-row">
              <div className="field" style={{ flex: 1 }}>
                <label>Bahasa</label>
                <select className="field-select" value={language} onChange={e => setLanguage(e.target.value)}>
                  <option value="id">Indonesia</option>
                  <option value="en">English</option>
                </select>
              </div>
              <div className="field" style={{ flex: 1 }}>
                <label>Sulit</label>
                <select className="field-select" value={difficulty} onChange={e => setDifficulty(e.target.value)}>
                  <option value="beginner">Pemula</option>
                  <option value="intermediate">Menengah</option>
                  <option value="advanced">Lanjutan</option>
                </select>
              </div>
            </div>

            <div className="field">
              <label>Tags (pisahkan dengan koma)</label>
              <input value={tagsStr} onChange={e => setTagsStr(e.target.value)} placeholder="docker, devops, pemula" />
            </div>
          </div>

          {/* ── Right column: content ── */}
          <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {(type === 'lesson' || type === 'lesson-lab') && (
            <div className="section-card">
              <div className="section-card-header">
                <label>Instruksi / Materi</label>
                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {instructions.trim() && (
                    <button className="btn-text" onClick={() => setShowLessonPreview(!showLessonPreview)} style={{ fontSize: '0.75rem' }}>
                      {showLessonPreview ? 'Edit' : <><Eye size={12} /> Preview</>}
                    </button>
                  )}
                  <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>Markdown</span>
                </div>
              </div>
              {showLessonPreview && instructions.trim() ? (
                <div style={{ padding: '1rem', fontSize: '0.9375rem', lineHeight: 1.7, whiteSpace: 'pre-wrap', overflow: 'auto', maxHeight: 400 }}>
                  {instructions.split('\n').map((line, i) => {
                    if (line.startsWith('## ')) return <h2 key={i} style={{ fontSize: '1.25rem', fontWeight: 700, margin: '1rem 0 0.5rem' }}>{line.replace('## ', '')}</h2>
                    if (line.startsWith('# ')) return <h1 key={i} style={{ fontSize: '1.5rem', fontWeight: 700, margin: '1rem 0 0.5rem' }}>{line.replace('# ', '')}</h1>
                    if (line.startsWith('### ')) return <h3 key={i} style={{ fontSize: '1.1rem', fontWeight: 600, margin: '0.75rem 0 0.375rem' }}>{line.replace('### ', '')}</h3>
                    if (line.startsWith('- ')) return <li key={i} style={{ marginLeft: '1.5rem' }}>{line.replace('- ', '')}</li>
                    if (line.startsWith('```')) return <pre key={i} style={{ background: 'var(--surface)', padding: '0.75rem', borderRadius: 'var(--radius-sm, 6px)', overflow: 'auto', fontSize: '0.8125rem', fontFamily: 'monospace' }}>{line.replace('```', '')}</pre>
                    if (line.trim() === '') return <br key={i} />
                    return <p key={i} style={{ margin: '0.25rem 0' }}>{line}</p>
                  })}
                </div>
              ) : (
                <textarea
                  className="field-textarea field-textarea-lg"
                  value={instructions}
                  onChange={e => setInstructions(e.target.value)}
                  placeholder="Tulis materi di sini...&#10;&#10;Gunakan format markdown untuk formatting."
                  rows={12}
                />
              )}
            </div>
          )}

          {(type === 'terminal-lab' || type === 'lesson-lab') && (
            <div className="section-card">
              <div className="section-card-header">
                <label>Langkah Lab</label>
                <button className="btn-text" onClick={addStep}>
                  <Plus size={14} /> Tambah Langkah
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {steps.map((step, idx) => (
                <div key={step.id} className={`step-editor-card ${expandedStep === step.id ? 'expanded' : ''}`}>
                  <div className="step-editor-header" onClick={() => setExpandedStep(expandedStep === step.id ? null : step.id)}>
                    <div className="step-editor-header-left">
                      <span className="step-editor-badge">Langkah {idx + 1}</span>
                      <span className="step-editor-summary">
                        {step.instruction || <span className="step-editor-empty">(kosong)</span>}
                      </span>
                    </div>
                    <div className="step-editor-header-right">
                      {expandedStep === step.id ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                      {steps.length > 1 && (
                        <button className="btn-text" onClick={e => { e.stopPropagation(); removeStep(step.id) }} style={{ color: 'var(--red)', padding: '0.25rem' }}>
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </div>
                  {expandedStep === step.id && (
                    <div className="step-editor-body">
                      <div className="step-editor-field">
                        <label>Perintah / Instruksi</label>
                        <input value={step.instruction} onChange={e => updateStep(step.id, 'instruction', e.target.value)} placeholder="contoh: whoami" />
                      </div>
                      <div className="step-editor-field">
                        <label>Hint</label>
                        <textarea className="field-textarea" value={step.hint || ''} onChange={e => updateStep(step.id, 'hint', e.target.value)} rows={2} placeholder="Petunjuk jika user kesulitan" />
                      </div>
                      <div className="step-editor-field">
                        <label>Kenapa (penjelasan)</label>
                        <textarea className="field-textarea" value={step.why || ''} onChange={e => updateStep(step.id, 'why', e.target.value)} rows={2} placeholder="Mengapa langkah ini penting?" />
                      </div>
                      <div className="step-editor-field">
                        <label>Validasi</label>
                        <p style={{ fontSize: '0.75rem', color: 'var(--muted)', margin: '0 0 0.375rem' }}>
                          Biarkan kosong jika langkah ini manual (dianggap benar dengan perintah apapun)
                        </p>
                        <ValidationBuilder
                          value={step.validation || ''}
                          onChange={v => updateStep(step.id, 'validation', v)}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ))}
              </div>
              {steps.length === 0 && (
                <div className="empty-state">Belum ada langkah. Klik "Tambah Langkah" untuk memulai.</div>
              )}
            </div>
          )}

          {type === 'multiple-choice' && (
            <div className="section-card">
              <div className="section-card-header">
                <label>Soal Kuis</label>
                <button className="btn-text" onClick={addQuestion}>
                  <Plus size={14} /> Tambah Soal
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
              {questions.map((q, qIdx) => (
                <div key={qIdx} className="step-editor-card expanded">
                  <div className="quiz-question-header">
                    <span className="step-editor-badge">Soal {qIdx + 1}</span>
                    <button className="btn-text" onClick={() => removeQuestion(qIdx)} style={{ color: 'var(--red)', padding: '0.25rem' }}>
                      <Trash2 size={14} />
                    </button>
                  </div>
                  <div className="step-editor-body">
                    <div className="step-editor-field">
                      <label>Pertanyaan</label>
                      <textarea className="field-textarea" value={q.question} onChange={e => updateQuestion(qIdx, 'question', e.target.value)} rows={2} placeholder="Apa itu ...?" />
                    </div>
                    <div className="step-editor-field">
                      <label>Opsi Jawaban</label>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
                      {q.options.map((opt, oIdx) => (
                        <div key={oIdx} className="quiz-option-row">
                          <label className="quiz-radio-label">
                            <input
                              type="radio"
                              name={`correct-${qIdx}`}
                              checked={q.correctIndex === oIdx}
                              onChange={() => updateQuestion(qIdx, 'correctIndex', oIdx)}
                            />
                            <span className="quiz-radio-dot" />
                            <span className="quiz-option-letter">{String.fromCharCode(65 + oIdx)}</span>
                          </label>
                          <input
                            className="quiz-option-input"
                            value={opt}
                            onChange={e => updateOption(qIdx, oIdx, e.target.value)}
                            placeholder={`Opsi ${oIdx + 1}`}
                          />
                          {q.options.length > 2 && (
                            <button className="btn-text" onClick={() => {
                              const next = q.options.filter((_, i) => i !== oIdx)
                              updateQuestion(qIdx, 'options', next)
                            }} style={{ color: 'var(--red)', padding: '0.25rem', flexShrink: 0 }}>
                              <X size={12} />
                            </button>
                          )}
                        </div>
                      ))}
                      </div>
                      <button className="btn-text" onClick={() => updateQuestion(qIdx, 'options', [...q.options, ''])} style={{ marginTop: '0.375rem' }}>
                        <Plus size={12} /> Tambah Opsi
                      </button>
                    </div>
                    <div className="step-editor-field">
                      <label>Penjelasan jawaban</label>
                      <textarea className="field-textarea" value={q.explanation} onChange={e => updateQuestion(qIdx, 'explanation', e.target.value)} rows={2} placeholder="Mengapa jawabannya ini?" />
                    </div>
                  </div>
                </div>
              ))}
              </div>
            </div>
          )}

          {isLab && (
            <div className="section-card">
              <div
                className="section-card-header"
                style={{ cursor: 'pointer' }}
                onClick={() => setShowEnvSettings(!showEnvSettings)}
              >
                <label>Environment Lab</label>
                {showEnvSettings ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </div>

              {showEnvSettings && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div className="env-subsection">
                    <div className="env-subsection-header">
                      <label>File System</label>
                      <span style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>File Manager + Terminal</span>
                    </div>
                    <FileManager
                      files={environmentFiles}
                      onChange={setEnvironmentFiles}
                    />
                    <div style={{ marginTop: '0.5rem' }}>
                      <CLITerminal
                        onStateChange={data => {
                          const newFiles = Object.entries(data.files).map(([path, content]) => ({ path, content }))
                          setEnvironmentFiles(newFiles)
                          const newEnvVars = Object.entries(data.envVars)
                            .filter(([key]) => !['PATH','HOME','USER','SHELL','TERM','LANG'].includes(key))
                            .map(([key, value]) => ({ key, value }))
                          setEnvVars(newEnvVars)
                          setDockerImages(data.dockerImages)
                        }}
                      />
                    </div>
                  </div>

                  <div className="env-subsection">
                    <div className="env-subsection-header">
                      <label>Environment Variables</label>
                      <button className="btn-text" onClick={() => setEnvVars(prev => [...prev, { key: '', value: '' }])}>
                        <Plus size={14} /> Tambah
                      </button>
                    </div>
                    {envVars.length === 0 ? (
                      <p style={{ fontSize: '0.8125rem', color: 'var(--muted)', fontStyle: 'italic', margin: 0 }}>Belum ada environment variables.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {envVars.map((v, idx) => (
                        <div key={idx} className="env-var-row">
                          <input
                            className="env-var-key"
                            value={v.key}
                            onChange={e => {
                              const next = [...envVars]
                              next[idx] = { ...next[idx], key: e.target.value }
                              setEnvVars(next)
                            }}
                            placeholder="DATABASE_URL"
                          />
                          <input
                            className="env-var-value"
                            value={v.value}
                            onChange={e => {
                              const next = [...envVars]
                              next[idx] = { ...next[idx], value: e.target.value }
                              setEnvVars(next)
                            }}
                            placeholder="postgres://localhost:5432/db"
                          />
                          <button className="btn-text" onClick={() => setEnvVars(prev => prev.filter((_, i) => i !== idx))} style={{ color: 'var(--red)', padding: '0.25rem', flexShrink: 0 }}>
                            <Trash2 size={14} />
                          </button>
                        </div>
                      ))}
                      </div>
                    )}
                  </div>

                  <div className="env-subsection">
                    <div className="env-subsection-header">
                      <label>Docker Images</label>
                    </div>
                    <div className="docker-input-row">
                      <input
                        value={dockerInput}
                        onChange={e => setDockerInput(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addDockerImage() } }}
                        placeholder="ubuntu:22.04"
                      />
                      <button className="btn-text" onClick={addDockerImage}>
                        <Plus size={14} /> Tambah
                      </button>
                    </div>
                    {dockerImages.length > 0 && (
                      <div className="docker-tags">
                        {dockerImages.map(img => (
                          <span key={img} className="docker-tag">
                            {img}
                            <X size={12} onClick={() => removeDockerImage(img)} />
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {showEnvTest && (
            <div className="section-card">
              <div
                className="section-card-header"
                style={{ cursor: 'pointer' }}
                onClick={() => setShowTestSettings(!showTestSettings)}
              >
                <label>Pengaturan Test</label>
                {showTestSettings ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              </div>

              {showTestSettings && (
                <div className="test-settings-grid">
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Batas Waktu (menit)</label>
                    <input type="number" min={0} value={timeLimit} onChange={e => setTimeLimit(Number(e.target.value))} />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Max Percobaan</label>
                    <input type="number" min={1} value={maxAttempts} onChange={e => setMaxAttempts(Number(e.target.value))} />
                  </div>
                  <div className="field" style={{ marginBottom: 0 }}>
                    <label>Nilai Lulus (0-100)</label>
                    <input type="number" min={0} max={100} value={passingScore} onChange={e => setPassingScore(Number(e.target.value))} />
                  </div>
                </div>
              )}
            </div>
          )}
          </div>{/* end right column */}
        </div>

        {/* ── Actions (full width) ── */}
        <div className="creator-actions" style={{ marginTop: '1.5rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <button className="btn-text" onClick={() => { if (confirmLeave()) navigate('/community') }} style={{ color: 'var(--muted)' }}>
              Batal
            </button>
            {isDirty && <span style={{ fontSize: '0.6875rem', color: 'var(--muted)' }}>Perubahan belum disimpan</span>}
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <button className="btn-text" onClick={() => handleSave(false)} disabled={saving} title="Ctrl+S">
              <Save size={14} /> {saving ? 'Menyimpan...' : `Simpan Draft${isDirty ? ' ●' : ''}`}
            </button>
            <button className="btn-primary" onClick={handlePublish} disabled={saving} style={{ width: 'auto', padding: '0.625rem 1.25rem' }}>
              <Globe size={14} /> {saving ? 'Menyimpan...' : 'Publikasikan'}
            </button>
            {isEdit && (
              <button className="btn-text" onClick={handleDelete} style={{ color: 'var(--red)' }}>
                <Trash2 size={14} /> Hapus
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── Floating Test Button ── */}
      {type !== 'lesson' && !previewMode && (
        <button
          onClick={handleTestNow}
          title="Test Sekarang"
          style={{
            position: 'fixed', bottom: '1.5rem', right: '1.5rem',
            width: 48, height: 48, borderRadius: '50%',
            background: 'var(--blue, #6c63ff)', color: '#fff',
            border: 'none', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 4px 20px rgba(108,99,255,0.4)',
            zIndex: 200, transition: 'transform 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          <Eye size={20} />
        </button>
      )}

      {/* ── Debug Overlay ── */}
      {previewMode && (
        <div className="onboarding-overlay" style={{ zIndex: 300 }} onClick={exitPreview}>
          <div style={{
            width: '95vw', maxWidth: '1400px', height: '90vh', display: 'flex', flexDirection: 'column',
            background: 'var(--surface-dark, #13131e)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-lg, 12px)',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.8)',
            overflow: 'hidden',
          }} onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              padding: '1rem 1.5rem', borderBottom: '1px solid var(--border)',
              flexShrink: 0,
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {type === 'multiple-choice' ? <FileQuestion size={16} color="var(--blue-bright)" /> : <Terminal size={16} color="var(--blue-bright)" />}
                <h2 style={{ fontSize: '1rem', fontWeight: 600, margin: 0 }}>
                  Debug: {type === 'multiple-choice' ? 'Kuis' : 'Lab'} — Preview
                </h2>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <button className="btn-text" onClick={() => handleSave(false)} disabled={saving} style={{ fontSize: '0.75rem' }}>
                  <Save size={14} /> {saving ? 'Menyimpan...' : 'Simpan Draft'}
                </button>
                <button className="btn-primary" onClick={handlePublish} disabled={saving} style={{ width: 'auto', padding: '0.5rem 1rem', fontSize: '0.75rem' }}>
                  <Globe size={14} /> {saving ? 'Menyimpan...' : 'Publikasikan'}
                </button>
                {isEdit && (
                  <button className="btn-text" onClick={handleDelete} style={{ color: 'var(--red)', fontSize: '0.75rem' }}>
                    <Trash2 size={14} /> Hapus
                  </button>
                )}
                <button className="btn-text" onClick={exitPreview} style={{ padding: '0.25rem', color: 'var(--muted)' }} title="Tutup Preview">
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Body */}
            <div style={{ flex: 1, overflow: 'auto', padding: '1.5rem' }}>
              {type === 'multiple-choice' && (
                <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: '1.25rem' }}>
                  {(buildConfig().questions as QuizQuestion[]).filter(q => q.question.trim()).map((q, qIdx) => (
                    <div key={qIdx} style={{ marginBottom: '1.5rem', borderBottom: qIdx < questions.length - 1 ? '1px solid var(--border)' : 'none', paddingBottom: qIdx < questions.length - 1 ? '1.25rem' : '0' }}>
                      <p style={{ fontSize: '0.9rem', fontWeight: 600, marginBottom: '0.75rem', color: 'var(--fg)' }}>
                        {qIdx + 1}. {q.question}
                      </p>
                      {q.options.filter(o => o.trim()).map((opt, oIdx) => {
                        const checked = previewQuizSubmitted
                        const isSelected = previewQuizAnswers[qIdx] === oIdx
                        const isRight = oIdx === q.correctIndex
                        let bg = 'transparent'
                        let borderColor = 'var(--border)'
                        if (checked && isRight) { bg = 'rgba(16,185,129,0.08)'; borderColor = 'var(--green)' }
                        else if (checked && isSelected && !isRight) { bg = 'rgba(239,68,68,0.08)'; borderColor = 'var(--red)' }
                        return (
                          <label key={oIdx} style={{
                            display: 'flex', alignItems: 'center', gap: '0.5rem',
                            padding: '0.625rem 0.875rem', marginBottom: '0.5rem',
                            borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                            border: `1px solid ${borderColor}`, background: bg,
                            transition: 'all 0.15s', fontSize: '0.85rem',
                          }}>
                            <input
                              type="radio" name={`pvq-${qIdx}`}
                              checked={previewQuizAnswers[qIdx] === oIdx}
                              onChange={() => setPreviewQuizAnswers(prev => ({ ...prev, [qIdx]: oIdx }))}
                              disabled={previewQuizSubmitted}
                              style={{ accentColor: 'var(--blue)' }}
                            />
                            {opt}
                            {checked && isRight && <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--green)', fontWeight: 600 }}>Benar</span>}
                            {checked && isSelected && !isRight && <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--red)', fontWeight: 600 }}>Salah</span>}
                          </label>
                        )
                      })}
                      {previewQuizSubmitted && q.explanation && (
                        <p style={{ fontSize: '0.8rem', color: 'var(--muted)', marginTop: '0.5rem', paddingLeft: '0.5rem', borderLeft: '2px solid var(--border)' }}>
                          <strong>Penjelasan:</strong> {q.explanation}
                        </p>
                      )}
                    </div>
                  ))}
                  <div style={{ display: 'flex', gap: '0.75rem', marginTop: '1rem', alignItems: 'center' }}>
                    {!previewQuizSubmitted ? (
                      <button className="btn-primary" style={{ padding: '0.5rem 1.25rem', fontSize: '0.8125rem' }}
                        onClick={handlePreviewSubmitQuiz}
                        disabled={Object.keys(previewQuizAnswers).length === 0}
                      >Kumpulkan Jawaban</button>
                    ) : (
                      <>
                        <div style={{ flex: 1, fontSize: '0.9rem', color: 'var(--green)', fontWeight: 600 }}>
                          Skor: {previewQuizScore}%
                        </div>
                        <button className="btn-text" style={{ fontSize: '0.8125rem' }}
                          onClick={() => { setPreviewQuizSubmitted(false); setPreviewQuizResults(null); setPreviewQuizAnswers({}) }}
                        >Coba Lagi</button>
                      </>
                    )}
                  </div>
                </div>
              )}

              {(type === 'terminal-lab' || type === 'lesson-lab') && (
                <div className="community-lab-runner" style={{ flex: 1, minHeight: '400px', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <div className="community-step-guide">
                    <div className="step-guide">
                      <div className="step-guide-header">
                        <h3>Panduan Lab</h3>
                        <span className="step-count">{Math.min(previewStepIndex + (previewComplete ? 0 : 1), filteredSteps.length)}/{filteredSteps.length}</span>
                      </div>
                      <div className="step-list">
                        {filteredSteps.map((step, i) => {
                          const isActive = i === previewStepIndex && !previewComplete
                          const isDone = i < previewStepIndex || (previewComplete && i < filteredSteps.length)
                          return (
                            <div key={step.id || i}
                              className={`step-item ${isActive ? 'active' : ''} ${isDone ? 'done' : ''}`}>
                              <div className="step-indicator">
                                {isDone ? <CheckCircle size={14} color="var(--green)" /> : isActive ? <span style={{ fontSize: '0.625rem' }}>►</span> : <span style={{ fontSize: '0.6875rem' }}>{i + 1}</span>}
                              </div>
                              <div className="step-content">
                                <p className="step-text">{step.instruction}</p>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                      {activeStep && (
                        <div className="step-detail">
                          {activeStep.why && (
                            <div className="step-detail-section">
                              <div className="step-detail-label"><Info size={13} /> Kenapa?</div>
                              <p className="step-detail-text">{activeStep.why}</p>
                            </div>
                          )}
                          {activeStep.hint && (
                            <div className="step-detail-section">
                              <div className="step-detail-label"><Terminal size={13} /> Perintah</div>
                              <pre className="step-detail-code">{activeStep.hint}</pre>
                            </div>
                          )}
                          {previewStepChecks.length > 0 && (
                            <div className="step-detail-section">
                              <div className="step-detail-label"><CheckCircle size={13} /> Pengecekan</div>
                              <div className="step-checks-list">
                                {previewStepChecks.map((c, ci) => (
                                  <div key={ci} className={`step-check-item ${c.passed ? 'check-pass' : 'check-fail'}`}>
                                    {c.passed ? <CheckCircle size={11} /> : <AlertTriangle size={11} />}
                                    <span>{c.label || c.type}</span>
                                    {!c.passed && c.error && <span className="check-error">— {c.error}</span>}
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                          {previewValidationErrors.length > 0 && (
                            <div className="step-detail-section step-detail-errors">
                              <div className="step-detail-label"><XCircle size={13} /> Validasi Gagal</div>
                              {previewValidationErrors.map((err, i) => (
                                <p key={i} className="step-detail-error-text">{err}</p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                      {previewComplete && (
                        <div className="step-complete-banner">Lab selesai! Semua langkah telah dikerjakan.</div>
                      )}
                    </div>
                  </div>

                  <div className="terminal-wrapper" onClick={() => previewInputRef.current?.focus()}>
                    <div className="terminal-bar">
                      <span className="terminal-dot red" />
                      <span className="terminal-dot yellow" />
                      <span className="terminal-dot green" />
                      <span className="terminal-title"><Terminal size={12} /> Debug Preview</span>
                    </div>
                    <div className="terminal-content" ref={previewOutputRef}>
                      {previewOutput.length === 0 && (
                        <div className="terminal-line" style={{ color: 'var(--muted)', fontStyle: 'italic', userSelect: 'none' }}>
                          Ketik perintah untuk mulai debug...
                        </div>
                      )}
                      {previewOutput.map((entry, i) => (
                        <div key={i} className="terminal-line">
                          {entry.command && (
                            <pre><span className="terminal-prompt">{previewPrompt}</span>{entry.command}</pre>
                          )}
                          {entry.output && <pre style={{ color: entry.output.startsWith('✓') ? 'var(--green)' : entry.output.startsWith('🏁') ? '#ffbd2e' : undefined }}>{entry.output}</pre>}
                        </div>
                      ))}
                      {previewRunning && (
                        <div className="terminal-line">
                          <span className="terminal-prompt">{previewPrompt}</span>
                          <span style={{ animation: 'blink 1s step-end infinite' }}>▒</span>
                        </div>
                      )}
                      {!previewComplete && !previewRunning && (
                        <div className="terminal-input-line">
                          <span className="terminal-prompt">{previewPrompt}</span>
                          <input
                            ref={previewInputRef}
                            className="terminal-input"
                            type="text"
                            value={previewInput}
                            onChange={e => setPreviewInput(e.target.value)}
                            onKeyDown={e => {
                              if (e.key === 'Enter') {
                                handlePreviewExec(previewInput)
                              } else if (e.key === 'ArrowUp') {
                                e.preventDefault()
                                if (previewHistory.length > 0) {
                                  const newIdx = previewHistoryIdx < previewHistory.length - 1 ? previewHistoryIdx + 1 : previewHistoryIdx
                                  setPreviewHistoryIdx(newIdx)
                                  setPreviewInput(previewHistory[previewHistory.length - 1 - newIdx] || '')
                                }
                              } else if (e.key === 'ArrowDown') {
                                e.preventDefault()
                                if (previewHistoryIdx > 0) {
                                  const newIdx = previewHistoryIdx - 1
                                  setPreviewHistoryIdx(newIdx)
                                  setPreviewInput(previewHistory[previewHistory.length - 1 - newIdx] || '')
                                } else {
                                  setPreviewHistoryIdx(-1)
                                  setPreviewInput('')
                                }
                              } else if (e.key === 'l' && e.ctrlKey) {
                                setPreviewOutput([])
                              }
                            }}
                            autoFocus
                            spellCheck={false}
                            autoComplete="off"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AI Evaluation Popup */}
      {aiEvalState !== 'idle' && (
        <div className="onboarding-overlay" style={{ zIndex: 400 }}>
          <div className="onboarding-card" style={{
            maxWidth: '440px',
            padding: '2.5rem',
            textAlign: 'center',
            position: 'relative',
            overflow: 'hidden',
          }}>
            {/* Animated background glow */}
            <div style={{
              position: 'absolute',
              top: '-40px',
              left: '50%',
              transform: 'translateX(-50%)',
              width: '200px',
              height: '200px',
              borderRadius: '999px',
              background: aiEvalState === 'success'
                ? 'radial-gradient(circle, rgba(16,185,129,0.2) 0%, transparent 70%)'
                : aiEvalState === 'fallback'
                ? 'radial-gradient(circle, rgba(234,179,8,0.2) 0%, transparent 70%)'
                : 'radial-gradient(circle, rgba(139,92,246,0.2) 0%, transparent 70%)',
              transition: 'background 0.6s ease',
              pointerEvents: 'none',
            }} />

            {/* Icon */}
            <div style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 1.5rem',
              background: aiEvalState === 'evaluating'
                ? 'linear-gradient(135deg, rgba(139,92,246,0.2), rgba(59,130,246,0.2))'
                : aiEvalState === 'success'
                ? 'rgba(16,185,129,0.15)'
                : 'rgba(234,179,8,0.15)',
              border: `1px solid ${aiEvalState === 'evaluating' ? 'rgba(139,92,246,0.3)' : aiEvalState === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(234,179,8,0.3)'}`,
              animation: aiEvalState === 'evaluating' ? 'glowPulse 2s ease-in-out infinite' : 'popIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
            }}>
              {aiEvalState === 'evaluating'
                ? <Bot size={32} color="var(--purple)" />
                : aiEvalState === 'success'
                ? <CheckCircle size={32} color="var(--green)" />
                : <Zap size={32} color="var(--yellow)" />
              }
            </div>

            {/* Heading */}
            <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.25rem', fontWeight: 700 }}>
              {aiEvalState === 'evaluating' && 'AI sedang mengevaluasi...'}
              {aiEvalState === 'success' && 'Evaluasi Selesai!'}
              {aiEvalState === 'fallback' && 'Konten Dipublikasikan!'}
            </h2>

            {/* Description */}
            <p style={{ color: 'var(--muted)', fontSize: '0.875rem', lineHeight: 1.6, margin: '0 0 1.5rem' }}>
              {aiEvalState === 'evaluating' && (
                <>AI DevLab Academy sedang menganalisis kualitas konten Anda untuk menentukan besaran XP reward.<br /><span style={{ fontSize: '0.75rem', opacity: 0.7 }}>Proses ini membutuhkan beberapa saat, harap tunggu...</span></>
              )}
              {aiEvalState === 'success' && (
                <>Konten Anda telah berhasil dievaluasi oleh AI dan mendapatkan reward:</>
              )}
              {aiEvalState === 'fallback' && (
                <>Konten Anda telah dipublikasikan! AI tidak dapat menyelesaikan evaluasi dalam waktu yang ditentukan, sehingga reward fallback telah diberikan.</>
              )}
            </p>

            {/* Score badge */}
            {(aiEvalState === 'success' || aiEvalState === 'fallback') && (
              <div style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.75rem 2rem',
                borderRadius: '999px',
                background: aiEvalState === 'success'
                  ? 'linear-gradient(135deg, rgba(16,185,129,0.15), rgba(16,185,129,0.05))'
                  : 'linear-gradient(135deg, rgba(234,179,8,0.15), rgba(234,179,8,0.05))',
                border: `1px solid ${aiEvalState === 'success' ? 'rgba(16,185,129,0.3)' : 'rgba(234,179,8,0.3)'}`,
                marginBottom: '1.5rem',
                animation: 'bounceIn 0.5s ease',
              }}>
                <Zap size={20} color={aiEvalState === 'success' ? 'var(--green)' : 'var(--yellow)'} />
                <span style={{
                  fontSize: '1.5rem',
                  fontWeight: 800,
                  color: aiEvalState === 'success' ? 'var(--green)' : 'var(--yellow)',
                }}>
                  +{aiEvalScore} XP
                </span>
              </div>
            )}

            {/* Typing dots while loading */}
            {aiEvalState === 'evaluating' && (
              <div className="chat-typing-dots" style={{ justifyContent: 'center', marginBottom: '1.5rem', gap: '6px' }}>
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--purple)', opacity: 0.6 }} />
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--purple)', opacity: 0.6 }} />
                <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--purple)', opacity: 0.6 }} />
              </div>
            )}

            {/* Dismiss button */}
            {(aiEvalState === 'success' || aiEvalState === 'fallback') && (
              <button
                className="btn-primary"
                style={{ width: 'auto', padding: '0.75rem 2.5rem', fontSize: '0.9375rem', margin: '0 auto' }}
                onClick={() => {
                  setAiEvalState('idle')
                  navigate(`/community`)
                }}
              >
                Lihat di Komunitas
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
