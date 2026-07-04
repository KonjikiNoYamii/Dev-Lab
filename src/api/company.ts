import { api } from './auth'

export type Company = {
  id: string
  name: string
  email: string
  description: string
  website: string
  phone: string
  industry: string
  companySize: string
  logo: string
  verified: boolean
}

export type CompanyCampaign = {
  id: string
  companyId: string
  title: string
  description: string
  token: string
  active: boolean
  scenarioIds: string
  maxCandidates: number
  candidateCount: number
  createdAt: string
  scenarioDetails?: { id: string; title: string; type: string; difficulty: string }[]
  candidates?: CompanyCandidate[]
}

export type CompanyCandidate = {
  id: string
  campaignId: string
  name: string
  email: string
  status: string
  score: number
  maxScore: number
  focusLossCount: number
  completedAt: string | null
  createdAt: string
  answers?: any[]
  scenarioDetails?: { id: string; title: string; type: string }[]
}

export type PublicExam = {
  id: string
  title: string
  description: string
  company: { name: string; logo: string }
  token: string
  scenarioIds: string[]
}

// Auth
export async function companyLogin(email: string, password: string): Promise<{ success: boolean; company: Company }> {
  const res = await fetch('/api/company/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.error || 'Login failed')
  }
  return res.json()
}

export async function companyRegister(data: { name: string; email: string; password: string; description?: string; website?: string; phone?: string; industry?: string; companySize?: string; terms?: boolean }): Promise<{ success: boolean; company: Company }> {
  const res = await fetch('/api/company/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Registration failed')
  }
  return res.json()
}

export async function companyLogout() {
  await fetch('/api/company/logout', { method: 'POST' })
}

export async function getCompanyProfile(): Promise<Company> {
  const res = await fetch('/api/company/profile')
  if (!res.ok) throw new Error('Not authenticated')
  return res.json()
}

export function updateCompanyProfile(data: { name?: string; description?: string; website?: string; phone?: string; industry?: string; companySize?: string }) {
  return api('/api/company/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// Campaigns
export function createCampaign(data: { title: string; description?: string; scenarioIds: string[]; maxCandidates?: number }): Promise<CompanyCampaign> {
  return api('/api/company/campaigns', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export function getCampaigns(): Promise<{ results: CompanyCampaign[] }> {
  return api('/api/company/campaigns')
}

export function getCampaign(id: string): Promise<CompanyCampaign> {
  return api(`/api/company/campaigns/${id}`)
}

export function updateCampaign(id: string, data: { active?: boolean; title?: string; description?: string; startsAt?: string | null; endsAt?: string | null; maxCandidates?: number }) {
  return api(`/api/company/campaigns/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export function deleteCampaign(id: string) {
  return api(`/api/company/campaigns/${id}`, { method: 'DELETE' })
}

export function inviteCandidates(campaignId: string, emails: string[]): Promise<{ results: CompanyCandidate[]; count: number }> {
  return api(`/api/company/campaigns/${campaignId}/invite`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ emails }),
  })
}

export function getCandidateDetail(candidateId: string): Promise<CompanyCandidate> {
  return api(`/api/company/candidates/${candidateId}`)
}

// Public exam access
export async function getPublicExam(token: string): Promise<PublicExam> {
  const res = await fetch(`/api/company/exam/${token}`)
  if (!res.ok) throw new Error('Exam not found')
  return res.json()
}

export async function startPublicExam(token: string, name: string, email: string): Promise<{ candidateId: string; scenarioIds: string[]; title: string }> {
  const res = await fetch(`/api/company/exam/${token}/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, email }),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.error || 'Failed to start exam')
  }
  return res.json()
}

export async function submitExam(candidateId: string, data: { answers: any[]; score: number; maxScore: number; focusLossCount: number }) {
  const res = await fetch(`/api/company/exam/session/${candidateId}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  return res.json()
}

export async function reportTabLoss(candidateId: string): Promise<{ focusLossCount: number }> {
  const res = await fetch(`/api/company/exam/session/${candidateId}/tab-lost`, {
    method: 'PATCH',
  })
  return res.json()
}

// ── Company Member Management ──

export type CompanyMember = {
  id: string
  companyId: string
  userId: string
  position: string
  powerLevel: number
  status: string
  createdAt: string
  user: { id: string; name: string; email: string; avatar: string }
}

export function getCompanyMembers(): Promise<{ results: CompanyMember[] }> {
  return api('/api/company/members')
}

export function inviteCompanyMember(email: string, position?: string, powerLevel?: number): Promise<CompanyMember> {
  return api('/api/company/members/invite', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, position, powerLevel }),
  })
}

export function updateCompanyMember(memberId: string, data: { position?: string; powerLevel?: number }): Promise<CompanyMember> {
  return api(`/api/company/members/${memberId}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export function removeCompanyMember(memberId: string): Promise<{ success: boolean }> {
  return api(`/api/company/members/${memberId}`, { method: 'DELETE' })
}

export function updateCompanyLogo(logo: string) {
  return api('/api/company/logo', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ logo }),
  })
}

export const POSITION_TEMPLATES = [
  { position: "CEO", powerLevel: 15 },
  { position: "VP / Direktur", powerLevel: 10 },
  { position: "Manager", powerLevel: 5 },
  { position: "Supervisor", powerLevel: 3 },
  { position: "Staff", powerLevel: 1 },
  { position: "Intern", powerLevel: 0 },
]

// ── Notifications ──

export type Notification = {
  id: string
  userId: string | null
  companyId: string | null
  type: string
  title: string
  body: string
  link: string
  read: boolean
  createdAt: string
}

export function getCompanyNotifications(): Promise<{ notifications: Notification[]; unreadCount: number }> {
  return api('/api/company/notifications')
}

export function markCompanyNotificationRead(id: string) {
  return api(`/api/company/notifications/${id}/read`, { method: 'PATCH' })
}

export function markAllCompanyNotificationsRead() {
  return api('/api/company/notifications/read-all', { method: 'PATCH' })
}
