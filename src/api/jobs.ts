import { api } from './auth'

export type JobPosting = {
  id: string
  companyId: string
  title: string
  description: string
  location: string
  type: string
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  requirements: string[]
  trackSlugs: string[]
  active: boolean
  closedAt: string | null
  createdAt: string
  company: {
    id: string
    name: string
    logo: string
    industry: string
    verified: boolean
    description?: string
    website?: string
    companySize?: string
  }
  _count?: { applications: number }
  applications?: JobApplication[]
}

export type JobApplication = {
  id: string
  jobPostingId: string
  userId: string
  message: string
  status: 'pending' | 'reviewed' | 'shortlisted' | 'rejected' | 'accepted'
  createdAt: string
  user?: { id: string; name: string; email: string; avatar: string; title: string }
  jobPosting?: JobPosting
}

// Public
export async function getJobs(params?: {
  q?: string
  type?: string
  location?: string
  track?: string
  sort?: string
  page?: number
  limit?: number
}): Promise<{ results: JobPosting[]; pagination: { page: number; limit: number; total: number; totalPages: number } }> {
  const search = new URLSearchParams()
  if (params?.q) search.set('q', params.q)
  if (params?.type) search.set('type', params.type)
  if (params?.location) search.set('location', params.location)
  if (params?.track) search.set('track', params.track)
  if (params?.sort) search.set('sort', params.sort)
  if (params?.page) search.set('page', String(params.page))
  if (params?.limit) search.set('limit', String(params.limit))
  const qs = search.toString()
  const res = await fetch(`/api/jobs${qs ? '?' + qs : ''}`)
  if (!res.ok) throw new Error('Failed to fetch jobs')
  return res.json()
}

export async function getJobDetail(id: string): Promise<JobPosting> {
  const res = await fetch(`/api/jobs/${id}`)
  if (!res.ok) throw new Error('Job not found')
  return res.json()
}

export async function applyToJob(jobId: string, message?: string): Promise<JobApplication> {
  return api(`/api/jobs/${jobId}/apply`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: message || '' }),
  })
}

export async function getMyApplications(): Promise<{ results: JobApplication[] }> {
  return api('/api/user/applications')
}

// Company
export async function getCompanyJobs(): Promise<{ results: JobPosting[] }> {
  return api('/api/company/jobs')
}

export async function createJob(data: {
  title: string
  description: string
  location?: string
  type?: string
  salaryMin?: number
  salaryMax?: number
  currency?: string
  requirements?: string[]
  trackSlugs?: string[]
}): Promise<JobPosting> {
  return api('/api/company/jobs', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function updateJob(id: string, data: Partial<{
  title: string
  description: string
  location: string
  type: string
  salaryMin: number | null
  salaryMax: number | null
  currency: string
  requirements: string[]
  trackSlugs: string[]
  active: boolean
}>): Promise<JobPosting> {
  return api(`/api/company/jobs/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function closeJob(id: string): Promise<{ success: boolean }> {
  return api(`/api/company/jobs/${id}`, { method: 'DELETE' })
}

export async function getJobApplications(jobId: string): Promise<{ results: JobApplication[] }> {
  return api(`/api/company/jobs/${jobId}/applications`)
}

export async function updateApplicationStatus(jobId: string, applicationId: string, status: string): Promise<JobApplication> {
  return api(`/api/company/jobs/${jobId}/applications/${applicationId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  })
}
