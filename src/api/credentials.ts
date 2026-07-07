import { api } from './auth'

export type Credential = {
  id: string
  userId: string
  trackSlug: string
  trackName: string
  level: string
  score: number
  signedData: string
  issuedAt: string
}

export function issueCredential(trackSlug: string): Promise<Credential> {
  return api('/api/credentials/issue', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ trackSlug }),
  })
}

export function getMyCredentials(): Promise<{ results: Credential[] }> {
  return api('/api/credentials')
}

export function verifyCredential(userId: string, trackSlug: string): Promise<{ verified: boolean; credential?: any }> {
  return api(`/api/credentials/verify?userId=${userId}&track=${trackSlug}`)
}
