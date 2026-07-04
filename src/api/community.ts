import { api } from './auth'

export interface CommunityScenario {
  id: string
  userId: string
  title: string
  desc: string
  instructions: string
  type: 'lesson' | 'terminal-lab' | 'lesson-lab' | 'multiple-choice' | 'exam'
  config: string
  tags: string
  published: boolean
  visibility: string
  language: string
  difficulty: string
  xpReward: number
  aiScore: number
  aiEvaluated: boolean
  viewCount: number
  likeCount: number
  createdAt: string
  updatedAt: string
  user: { id: string; name: string }
  likedByMe?: boolean
  comments?: CommunityComment[]
}

export interface CommunityAssignment {
  id: string
  scenarioId: string
  creatorId: string
  userId: string
  status: string
  score: number | null
  maxScore: number | null
  feedback: string | null
  answers: string
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
  scenario: { id: string; title: string; desc: string; type: string; difficulty: string; xpReward: number; visibility: string }
  creator: { id: string; name: string }
  user?: { id: string; name: string; email: string }
}

export interface CommunityComment {
  id: string
  userId: string
  content: string
  parentId: string | null
  createdAt: string
  user: { id: string; name: string }
  replies?: CommunityComment[]
}

export interface BrowseResult {
  results: CommunityScenario[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export async function browseCommunity(params: {
  type?: string; sort?: string; page?: number; limit?: number; tag?: string
}): Promise<BrowseResult> {
  const q = new URLSearchParams()
  if (params.type) q.set('type', params.type)
  if (params.sort) q.set('sort', params.sort)
  if (params.page) q.set('page', String(params.page))
  if (params.limit) q.set('limit', String(params.limit))
  if (params.tag) q.set('tag', params.tag)
  return api(`/api/community?${q}`)
}

export async function searchCommunity(q: string, type?: string): Promise<{ results: CommunityScenario[] }> {
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (type) params.set('type', type)
  return api(`/api/community/search?${params}`)
}

export async function getTrendingCommunity(): Promise<{ results: CommunityScenario[] }> {
  return api('/api/community/trending')
}

export async function getCommunityDetail(id: string): Promise<CommunityScenario & { likedByMe: boolean; comments: CommunityComment[] }> {
  return api(`/api/community/${id}`)
}

export async function getMyCommunity(): Promise<{ results: CommunityScenario[] }> {
  return api('/api/community/my')
}

export async function getUserCommunity(userId: string): Promise<{ results: CommunityScenario[] }> {
  return api(`/api/community/user/${userId}`)
}

export async function createCommunity(data: { title: string; desc?: string; instructions?: string; type?: string; config?: unknown; tags?: string[]; language?: string; difficulty?: string }): Promise<CommunityScenario> {
  return api('/api/community', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function updateCommunity(id: string, data: Record<string, any>): Promise<CommunityScenario> {
  return api(`/api/community/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function deleteCommunity(id: string): Promise<void> {
  await api(`/api/community/${id}`, { method: 'DELETE' })
}

export async function publishCommunity(id: string): Promise<CommunityScenario> {
  return api(`/api/community/${id}/publish`, { method: 'POST' })
}

export async function likeCommunity(id: string): Promise<{ liked: boolean; likeCount: number }> {
  return api(`/api/community/${id}/like`, { method: 'POST' })
}

export async function evaluateCommunity(id: string): Promise<{ aiScore: number; feedback: string }> {
  return api(`/api/community/${id}/evaluate`, { method: 'POST' })
}

export async function getCommunityComments(scenarioId: string): Promise<CommunityComment[]> {
  return api(`/api/community/${scenarioId}/comments`)
}

export async function createCommunityComment(scenarioId: string, content: string, parentId?: string): Promise<CommunityComment> {
  return api(`/api/community/${scenarioId}/comments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, parentId }),
  })
}

// ── ASSIGNMENTS ──
export async function getMyAssignments(): Promise<{ assignments: CommunityAssignment[] }> {
  return api('/api/assignments')
}

export async function getAssignmentDetail(id: string): Promise<CommunityAssignment> {
  return api(`/api/assignments/${id}`)
}

export async function startAssignment(id: string): Promise<{ success: boolean }> {
  return api(`/api/assignments/${id}/start`, { method: 'POST' })
}

export async function resetAssignment(id: string): Promise<CommunityAssignment> {
  return api(`/api/assignments/${id}/reset`, { method: 'POST' })
}

export async function execAssignment(id: string, command: string): Promise<{
  output: string; state: { cwd: string; prompt: string }; stepComplete: boolean; labComplete: boolean;
  stepIndex: number; totalSteps: number; currentStep: any; stepChecks: any[]; validationErrors: string[]; isLab: boolean
}> {
  return api(`/api/assignments/${id}/exec`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ command }),
  })
}

export async function submitQuizAssignment(id: string, answers: number[]): Promise<{
  score: number; maxScore: number; results: any[]; correctCount: number; totalCount: number
}> {
  return api(`/api/assignments/${id}/submit-quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answers }),
  })
}

export async function assignScenarioToUser(scenarioId: string, userId: string): Promise<CommunityAssignment> {
  return api(`/api/community/${scenarioId}/assign`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ userId }),
  })
}

export async function getScenarioSubmissions(scenarioId: string): Promise<{ submissions: CommunityAssignment[] }> {
  return api(`/api/community/${scenarioId}/submissions`)
}

export async function getSubmissionDetail(scenarioId: string, userId: string): Promise<CommunityAssignment> {
  return api(`/api/community/${scenarioId}/submissions/${userId}`)
}

export async function reviewSubmission(scenarioId: string, userId: string, data: { score?: number; status?: string; feedback?: string }): Promise<CommunityAssignment> {
  return api(`/api/community/${scenarioId}/submissions/${userId}/review`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// ── AI generate full content ──
export interface AIGeneratedContent {
  title: string
  desc: string
  instructions: string
  type: string
  tags: string[]
  difficulty: string
  steps: any[]
  questions: any[]
  files: Record<string, string>
  envVars: Record<string, string>
  dockerImages: string[]
  settings: { timeLimit: number; maxAttempts: number; passingScore: number }
  explanation: string
}

export async function generateContent(prompt: string, difficulty?: string, language?: string): Promise<AIGeneratedContent> {
  return api('/api/community/generate-content', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt, difficulty, language }),
  })
}

// ── Init Lab State from CLI commands ──
// ── Preview exec (no persistence) ──
export async function previewExec(config: unknown, command: string, state?: any, stepIndex?: number, stepResults?: any, answers?: any[]): Promise<{
  output: string; state: any; stepComplete: boolean; labComplete: boolean;
  stepIndex: number; totalSteps: number; currentStep: any; stepChecks: any[]; validationErrors: string[]; isLab: boolean
}> {
  return api('/api/community/preview-exec', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ config, command, state, stepIndex, stepResults, answers }),
  })
}

export async function previewSubmitQuiz(questions: any[], answers: number[]): Promise<{
  score: number; maxScore: number; results: any[]; correctCount: number; totalCount: number
}> {
  return api('/api/community/preview-submit-quiz', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questions, answers }),
  })
}

export async function initLabState(commands: string[]): Promise<{
  files: Record<string, string>
  envVars: Record<string, string>
  dockerImages: string[]
  output: string
}> {
  return api('/api/community/init-state', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ commands }),
  })
}
