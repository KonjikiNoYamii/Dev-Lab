import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { api } from '../auth'

const mockFetch = vi.fn()
global.fetch = mockFetch

let originalLocation: Location

describe('api()', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    originalLocation = window.location
  })

  afterEach(() => {
    Object.defineProperty(window, 'location', { value: originalLocation, writable: true })
  })

  function mockLocation() {
    let href = ''
    Object.defineProperty(window, 'location', {
      value: { href, set: (v: string) => { href = v }, get: () => href },
      writable: true,
    })
  }

  it('calls fetch with credentials include', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ data: 'ok' }),
    })
    const result = await api('/api/test')
    expect(mockFetch).toHaveBeenCalledWith('/api/test', { credentials: 'include' })
    expect(result).toEqual({ data: 'ok' })
  })

  it('passes options merged with credentials', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({}),
    })
    await api('/api/test', { method: 'POST', headers: { 'X-Custom': 'val' } })
    expect(mockFetch).toHaveBeenCalledWith('/api/test', {
      credentials: 'include',
      method: 'POST',
      headers: { 'X-Custom': 'val' },
    })
  })

  it('redirects to /login on 401', async () => {
    mockLocation()
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      json: () => Promise.resolve({ error: 'Unauthorized' }),
    })
    const result = await api('/api/test')
    expect(window.location.href).toBe('/login')
    expect(result).toBeNull()
  })

  it('throws with server error message on non-401 failure', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 400,
      json: () => Promise.resolve({ error: 'Bad request' }),
    })
    await expect(api('/api/test')).rejects.toThrow('Bad request')
  })

  it('throws generic message when no error field', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: () => Promise.resolve({}),
    })
    await expect(api('/api/test')).rejects.toThrow('Request failed')
  })
})
