import { api } from './auth'

export interface IncidentSummary {
  slug: string
  track: string
  title: string
  difficulty: string
  timeLimit: number
  xpReward: number
  description: string
}

export interface IncidentDetail extends IncidentSummary {
  totalHints: number
  totalChecks: number
  maxScore: number
}

export interface StartResult {
  attemptId: string
  incident: string
  started: boolean
  resumed: boolean
  state: any
  commands: string[]
  hintsUsed: number
  timeSpent: number
}

export interface ExecResult {
  output: string
  checks: Array<{ id: string; label: string; passed: boolean; score: number; earned: number; error?: string }>
  commands: number
  allPassed: boolean
}

export interface FinishResult {
  score: number
  qualityScore: number
  timeBonus: number
  baseScore: number
  hintsUsed: number
  checks: Array<{ id: string; label: string; passed: boolean; score: number; earned: number; error?: string }>
  totalChecks: number
  passedChecks: number
  xpEarned: number
  commands: number
  timeSpent: number
}

export interface AttemptHistory {
  id: string
  slug: string
  title: string
  difficulty: string
  score: number
  qualityScore: number
  passedChecks: number
  totalChecks: number
  commands: number
  timeSpent: number
  completed: boolean
  createdAt: string
}

export async function getIncidents(): Promise<{ results: IncidentSummary[] }> {
  return api('/api/incident')
}

export async function getIncidentDetail(slug: string): Promise<IncidentDetail> {
  return api(`/api/incident/${slug}`)
}

export async function startIncident(slug: string): Promise<StartResult> {
  return api('/api/incident/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ slug }),
  })
}

export async function execIncidentCommand(attemptId: string, command: string): Promise<ExecResult> {
  return api(`/api/incident/${attemptId}/exec`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command }),
  })
}

export async function finishIncident(attemptId: string, timeSpent: number): Promise<FinishResult> {
  return api(`/api/incident/${attemptId}/finish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ timeSpent }),
  })
}

export async function getIncidentHint(attemptId: string): Promise<{ hint: string; hintNumber: number; totalHints: number }> {
  return api(`/api/incident/${attemptId}/hint`, {
    method: 'POST',
  })
}

export async function getIncidentState(attemptId: string): Promise<{ checks: any[]; commands: number; timeSpent: number }> {
  return api(`/api/incident/${attemptId}/state`)
}

export async function getIncidentHistory(): Promise<{ results: AttemptHistory[] }> {
  return api('/api/incident/history')
}
