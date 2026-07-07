import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Modules from '../Modules'
import { TestWrapper } from '../../test/__mocks__/wrappers'
import { mockTrack } from '../../test/__mocks__/api'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate, useParams: () => ({ trackSlug: 'devops' }) }
})

const mockFetch = vi.fn(() => Promise.resolve({ ok: false }))
global.fetch = mockFetch

describe('Modules Page', () => {
  beforeEach(() => { vi.clearAllMocks() })

  function renderModules() {
    return render(<TestWrapper><Modules /></TestWrapper>)
  }

  it('shows loading state initially', () => {
    mockFetch.mockImplementation(() => Promise.resolve({ ok: false }))
    mockFetch.mockImplementationOnce(() => new Promise(() => {}))
    renderModules()
    expect(screen.getByText('Memuat modul...')).toBeInTheDocument()
  })

  it('renders track name and stats after loading', async () => {
    mockFetch.mockImplementation(() => Promise.resolve({ ok: false }))
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()

    await waitFor(() => {
      expect(screen.getByText('DevOps')).toBeInTheDocument()
    })
    expect(screen.getByText(/5 skenario/)).toBeInTheDocument()
    expect(screen.getByText(/1 selesai/)).toBeInTheDocument()
  })

  it('renders progress bar', async () => {
    mockFetch.mockImplementation(() => Promise.resolve({ ok: false }))
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    expect(await screen.findByText('1/5')).toBeInTheDocument()
  })

  it('renders module cards', async () => {
    mockFetch.mockImplementation(() => Promise.resolve({ ok: false }))
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    await waitFor(() => {
      expect(screen.getByText(/Modul 1/)).toBeInTheDocument()
      expect(screen.getByText(/Modul 2/)).toBeInTheDocument()
    })
  })

  it('shows first incomplete module expanded by default', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    await waitFor(() => {
      expect(screen.getByText(/Scenario 1/)).toBeInTheDocument()
      expect(screen.getByText(/Scenario 2/)).toBeInTheDocument()
    })
  })

  it('shows filter buttons for scenario types', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    await waitFor(() => {
      expect(screen.getByText('Semua')).toBeInTheDocument()
      expect(screen.getAllByText('Lab').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('Materi').length).toBeGreaterThanOrEqual(1)
      expect(screen.getAllByText('Kuis').length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('Ujian Akhir')).toBeInTheDocument()
    })
  })

  it('shows status filter buttons', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    await waitFor(() => {
      expect(screen.getByText('Selesai')).toBeInTheDocument()
      expect(screen.getByText('Belum')).toBeInTheDocument()
    })
  })

  it('applies type filter', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    await screen.findByText(/Scenario 1/)

    fireEvent.click(screen.getAllByText('Materi')[0])
    expect(screen.getByText(/Scenario 2/)).toBeInTheDocument()
  })

  it('shows continue button', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    expect(await screen.findByText('Lanjutkan')).toBeInTheDocument()
  })

  it('shows difficulty badge for non-beginner scenarios', async () => {
    const advanced = { ...mockTrack.modules[0].scenarios[0], difficulty: 'advanced' }
    const trackW = { ...mockTrack, modules: [{ ...mockTrack.modules[0], scenarios: [advanced, ...mockTrack.modules[0].scenarios.slice(1)] }] }
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(trackW) })
    renderModules()
    expect(await screen.findByText('Lanjutan')).toBeInTheDocument()
  })

  it('navigates to scenario on click', async () => {
    mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockTrack) })
    renderModules()
    await screen.findByText(/Scenario 1/)
    fireEvent.click(screen.getByText(/Scenario 1/))
    expect(mockNavigate).toHaveBeenCalledWith('/lab/s1')
  })

  it('navigates to login on fetch error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'))
    renderModules()
    await waitFor(() => { expect(mockNavigate).toHaveBeenCalledWith('/login') })
  })
})
