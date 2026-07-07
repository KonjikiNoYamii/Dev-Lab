import { api } from './auth'

export interface LabSession {
  id: string
  moduleId: string
  scenarioOrder: number
  nextScenarioId: string | null
  title: string
  desc: string
  instructions: string
  type: string
  config: any
  xpReward: number
  completed: boolean
  trackSlug: string
  terminalLab: boolean
  isReal?: boolean
  state: {
    prompt: string
    stepIndex: number
    totalSteps: number
    currentStep: { id: string; instruction: string; hint: string } | null
    completed: boolean
  }
  stepResults?: Record<string, { total: number; passed: number; checks: Array<{ type: string; label: string; passed: boolean; error?: string }> }>
}

export interface ExecResult {
  output: string
  prompt: string
  stepComplete: boolean
  stepIndex: number
  totalSteps: number
  currentStep: { id: string; instruction: string; hint: string } | null
  labComplete: boolean
  validationErrors?: string[]
  stepResults?: Record<string, { total: number; passed: number; checks: Array<{ type: string; label: string; passed: boolean; error?: string }> }>
  stepChecks?: Array<{ type: string; label: string; passed: boolean; error?: string }>
}

export async function getLabSession(scenarioId: string): Promise<LabSession> {
  return api(`/api/lab/${scenarioId}`)
}

export async function execCommand(scenarioId: string, command: string): Promise<ExecResult> {
  return api(`/api/lab/${scenarioId}/exec`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command }),
  })
}

export async function resetLab(scenarioId: string): Promise<void> {
  await api(`/api/lab/${scenarioId}/reset`, { method: 'POST' })
}

export async function goToStep(scenarioId: string, stepIndex: number): Promise<void> {
  await api(`/api/lab/${scenarioId}/go-to-step/${stepIndex}`, { method: 'POST' })
}

export async function getAIHint(scenarioId: string): Promise<{ hint: string }> {
  return api('/api/ai/hint', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId }),
  })
}

export async function chatWithAI(scenarioId: string, message: string): Promise<{ reply: string }> {
  return api('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scenarioId, message }),
  })
}

export async function submitQuiz(scenarioId: string, answers: number[]): Promise<{ score: number; results: Record<number, boolean>; correctCount: number; total: number }> {
  return api(`/api/lab/${scenarioId}/submit-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  })
}
