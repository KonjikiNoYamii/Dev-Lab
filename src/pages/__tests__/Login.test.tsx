import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import Login from '../Login'
import { TestWrapper } from '../../test/__mocks__/wrappers'

const mockLogin = vi.fn()
vi.mock('../../api/auth', async () => {
  const actual = await vi.importActual<typeof import('../../api/auth')>('../../api/auth')
  return { ...actual, useAuth: () => ({ login: mockLogin, user: null, loading: false }) }
})

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate }
})

const mockFetch = vi.fn(() => Promise.resolve({ ok: false, json: () => Promise.resolve({}) }))
global.fetch = mockFetch

/** Find input by type within the rendered form */
function getInput(type: 'email' | 'password'): HTMLInputElement {
  return document.querySelector(`input[type="${type}"]`) as HTMLInputElement
}

describe('Login Page', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('renders login form', async () => {
    render(<TestWrapper><Login /></TestWrapper>)
    expect(await screen.findByText('DevLab Academy')).toBeInTheDocument()
    expect(screen.getByText(/Masuk ke akun/)).toBeInTheDocument()
  })

  it('shows register link', async () => {
    render(<TestWrapper><Login /></TestWrapper>)
    const link = await screen.findByText('Daftar')
    expect(link.closest('a')).toHaveAttribute('href', '/register')
  })

  it('calls login API and navigates on success', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ user: { id: '1', name: 'Test', email: '', role: 'student', avatar: '', onboarded: true } }),
    })
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ user: { id: '1', name: 'Test', email: '', role: 'student', avatar: '', onboarded: true } }),
    })
    render(<TestWrapper><Login /></TestWrapper>)
    await screen.findByText('DevLab Academy')

    const user = userEvent.setup()
    await user.type(getInput('email'), 'a@b.com')
    await user.type(getInput('password'), 'x')
    await user.click(screen.getByRole('button', { name: /Masuk/ }))

    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', expect.objectContaining({
        method: 'POST', body: JSON.stringify({ email: 'a@b.com', password: 'x' }),
      }))
    })
    expect(mockNavigate).toHaveBeenCalledWith('/dashboard')
  })

  it('shows error on failed login', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({}),  // AuthProvider consumes this
    })
    mockFetch.mockResolvedValueOnce({
      ok: false,
      json: () => Promise.resolve({ error: 'Email atau password salah' }),
    })
    render(<TestWrapper><Login /></TestWrapper>)
    await screen.findByText('DevLab Academy')

    const user = userEvent.setup()
    await user.type(getInput('email'), 'x@y.com')
    await user.type(getInput('password'), 'x')
    await user.click(screen.getByRole('button', { name: /Masuk/ }))

    expect(await screen.findByText('Email atau password salah')).toBeInTheDocument()
  })
})
