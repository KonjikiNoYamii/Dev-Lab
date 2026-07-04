import { api } from './auth'
import { type CommunityScenario } from './community'

export interface ExamCampaign {
  id: string
  title: string
  token: string
  creatorId: string
  active: boolean
  scenarioIds: string
  createdAt: string
  updatedAt: string
  _count?: { candidates: number }
}

export interface ExamCampaignDetail {
  id: string
  title: string
  active: boolean
  creator: { name: string; email: string }
  scenarios: Array<{ id: string; title: string; type: string; difficulty: string }>
  createdAt: string
}

export interface CandidateResult {
  id: string
  campaignId: string
  candidateId: string
  status: string
  focusLossCount: number
  score: number
  maxScore: number
  answers: string
  logs: string
  startedAt: string | null
  completedAt: string | null
  createdAt: string
  updatedAt: string
  candidate: { id: string; name: string; email: string; avatar: string }
}

export async function createExamCampaign(title: string, scenarioIds: string[]): Promise<ExamCampaign> {
  return api('/api/exams', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title, scenarioIds }),
  })
}

export async function getMyExamCampaigns(): Promise<ExamCampaign[]> {
  return api('/api/exams/my-campaigns')
}

export async function getExamCampaignDetail(token: string): Promise<ExamCampaignDetail> {
  return api(`/api/exams/campaign/${token}`)
}

export async function enrollInCampaign(token: string): Promise<{ success: boolean; candidateId: string }> {
  return api(`/api/exams/campaign/${token}/enroll`, { method: 'POST' })
}

export async function recordFocusLoss(candidateId: string): Promise<{ success: boolean; focusLossCount: number }> {
  return api(`/api/exams/session/${candidateId}/tab-lost`, { method: 'PATCH' })
}

export async function submitExamSession(
  candidateId: string,
  payload: { answers: any[]; logs: any[]; score: number; maxScore: number }
): Promise<{ success: boolean }> {
  return api(`/api/exams/session/${candidateId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
}

export async function getCampaignResults(campaignId: string): Promise<CandidateResult[]> {
  return api(`/api/exams/campaign/${campaignId}/results`)
}
