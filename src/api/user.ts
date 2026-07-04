import { api } from './auth'

export async function updateAvatar(base64: string) {
  return api('/api/user/avatar', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ avatar: base64 }),
  })
}

export async function markOnboarded() {
  return api('/api/user/onboarded', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
  })
}

export async function updateProfile(data: { name?: string; title?: string }) {
  return api('/api/user/profile', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function toggleOpenToWork(openToWork: boolean) {
  return api('/api/user/open-to-work', {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ openToWork }),
  })
}

export async function getOwnProfile() {
  return api('/api/user/profile')
}
