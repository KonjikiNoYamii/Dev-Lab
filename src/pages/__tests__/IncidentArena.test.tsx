import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import IncidentArena from '../IncidentArena'
import { TestWrapper } from '../../test/__mocks__/wrappers'
import { mockIncidentDetail, mockStartResult, mockExecResult, mockFinishResult } from '../../test/__mocks__/api'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate, useParams: () => ({ slug: 'nginx-port-conflict' }) }
})

const apiMocks = {
  getIncidentDetail: vi.fn().mockResolvedValue(mockIncidentDetail),
  startIncident: vi.fn().mockResolvedValue(mockStartResult),
  execIncidentCommand: vi.fn().mockResolvedValue(mockExecResult),
  finishIncident: vi.fn().mockResolvedValue(mockFinishResult),
  getIncidentHint: vi.fn().mockResolvedValue({ hint: 'hint', hintNumber: 1, totalHints: 3 }),
}

vi.mock('../../api/incident', () => ({
  getIncidentDetail: (...args: any[]) => apiMocks.getIncidentDetail(...args),
  startIncident: (...args: any[]) => apiMocks.startIncident(...args),
  execIncidentCommand: (...args: any[]) => apiMocks.execIncidentCommand(...args),
  finishIncident: (...args: any[]) => apiMocks.finishIncident(...args),
  getIncidentHint: (...args: any[]) => apiMocks.getIncidentHint(...args),
}))

vi.mock('../../hooks/useSound', () => ({
  useSound: () => ({
    playXp: vi.fn(), playComplete: vi.fn(), playQuizCorrect: vi.fn(),
    playQuizWrong: vi.fn(), playStepComplete: vi.fn(),
  }),
}))

const mockFetch = vi.fn(() => Promise.resolve({ ok: false }))
global.fetch = mockFetch

function renderArena() {
  return render(<TestWrapper><IncidentArena /></TestWrapper>)
}

async function waitForScenario() {
  await waitFor(() => { expect(screen.getByText('Nginx Port Conflict')).toBeInTheDocument() }, { timeout: 3000 })
}

describe('IncidentArena', () => {
  beforeEach(() => {
    // Reset call counts but keep default implementations
    for (const m of Object.values(apiMocks)) m.mockClear()
  })
  afterEach(() => { vi.useRealTimers() })

  describe('Loading state', () => {
    it('shows loading spinner initially', () => {
      apiMocks.getIncidentDetail.mockImplementationOnce(() => new Promise(() => {}))
      renderArena()
      expect(screen.getByText('Memuat skenario...')).toBeInTheDocument()
    })
  })

  describe('Error state', () => {
    it('shows error message on load failure', async () => {
      apiMocks.getIncidentDetail.mockRejectedValueOnce(new Error('Gagal memuat'))
      renderArena()
      expect(await screen.findByText('Gagal memuat')).toBeInTheDocument()
    })
  })

  describe('Active scenario', () => {
    it('renders scenario title and description', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getByText('DevOps')).toBeInTheDocument()
    })

    it('renders difficulty badge', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getByText('Pemula')).toBeInTheDocument()
    })

    it('renders terminal with system intro lines', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getByText(/Incident Shell/)).toBeInTheDocument()
    })

    it('renders info section with time limit and XP', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getAllByText(/10:00/).length).toBeGreaterThanOrEqual(1)
      expect(screen.getByText('100 XP')).toBeInTheDocument()
    })

    it('renders Selesai and Petunjuk buttons', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getByText('Selesai')).toBeInTheDocument()
      expect(screen.getByText('Petunjuk')).toBeInTheDocument()
    })

    it('shows timer display', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getByText(/00:00/)).toBeInTheDocument()
    })

    it('allows typing and executing commands', async () => {
      renderArena()
      await waitForScenario()
      apiMocks.execIncidentCommand.mockResolvedValueOnce({
        output: 'active (running)',
        checks: [{ id: 'c1', label: 'Nginx running', passed: true, score: 25, earned: 25 }],
        commands: 1, allPassed: false,
      })
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'systemctl status nginx' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(await screen.findByText('active (running)')).toBeInTheDocument()
    })

    it('supports arrow up/down for command history', async () => {
      renderArena()
      await waitForScenario()
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls -la' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      await waitFor(() => { expect(apiMocks.execIncidentCommand).toHaveBeenCalled() })
      fireEvent.keyDown(input, { key: 'ArrowUp' })
      expect(input).toHaveValue('ls -la')
    })

    it('shows check results in sidebar', async () => {
      renderArena()
      await waitForScenario()
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      await waitFor(() => {
        expect(screen.getByText('Check 1')).toBeInTheDocument()
        expect(screen.getByText('Check 2')).toBeInTheDocument()
      })
    })

    it('shows all passed banner when all checks pass', async () => {
      renderArena()
      await waitForScenario()
      apiMocks.execIncidentCommand.mockResolvedValueOnce({
        output: 'ok',
        checks: [{ id: 'c1', label: 'Check 1', passed: true, score: 25, earned: 25 }, { id: 'c2', label: 'Check 2', passed: true, score: 25, earned: 25 }],
        commands: 1, allPassed: true,
      })
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'fix' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(await screen.findByText(/Semua validasi terpenuhi/)).toBeInTheDocument()
    })

    it('starts timer on first command', async () => {
      renderArena()
      await waitForScenario()
      vi.useFakeTimers()
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      await act(async () => { vi.advanceTimersByTime(5000) })
      expect(screen.getByText(/00:05/)).toBeInTheDocument()
      vi.useRealTimers()
    })

    it('supports Ctrl+H for hint', async () => {
      renderArena()
      await waitForScenario()
      const input = screen.getByRole('textbox')
      fireEvent.keyDown(input, { key: 'h', ctrlKey: true })
      expect(await screen.findByText('hint')).toBeInTheDocument()
    })
  })

  describe('Finish / Result', () => {
    async function setupAndFinish() {
      renderArena()
      await waitForScenario()
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      await screen.findByText('Selesai')
      fireEvent.click(screen.getByText('Selesai'))
    }

    it('shows result screen after finishing', async () => {
      apiMocks.finishIncident.mockResolvedValueOnce(mockFinishResult)
      await setupAndFinish()
      await waitFor(() => {
        expect(screen.getByText(/Luar Biasa/)).toBeInTheDocument()
        expect(screen.getAllByText('85').length).toBeGreaterThanOrEqual(1)
        expect(screen.getByText('3/4')).toBeInTheDocument()
      })
      expect(screen.getByText('+75')).toBeInTheDocument()
    })

    it('shows score breakdown', async () => {
      apiMocks.finishIncident.mockResolvedValueOnce(mockFinishResult)
      await setupAndFinish()
      await waitFor(() => {
        expect(screen.getByText('RINCIAN SKOR')).toBeInTheDocument()
        expect(screen.getByText('Skor Dasar')).toBeInTheDocument()
        expect(screen.getByText('Kualitas')).toBeInTheDocument()
        expect(screen.getByText('Bonus Waktu')).toBeInTheDocument()
        expect(screen.getByText('Total Skor')).toBeInTheDocument()
      })
    })

    it('shows hint penalty when hints were used', async () => {
      apiMocks.finishIncident.mockResolvedValueOnce({ ...mockFinishResult, hintsUsed: 2 })
      await setupAndFinish()
      await waitFor(() => {
        expect(screen.getByText(/Petunjuk \(2x\)/)).toBeInTheDocument()
        expect(screen.getByText('-16')).toBeInTheDocument()
      })
    })

    it('shows check results in validation section', async () => {
      apiMocks.finishIncident.mockResolvedValueOnce(mockFinishResult)
      await setupAndFinish()
      await waitFor(() => {
        expect(screen.getByText('VALIDASI')).toBeInTheDocument()
        expect(screen.getByText('Check 1')).toBeInTheDocument()
        expect(screen.getByText('Check 2')).toBeInTheDocument()
      })
    })

    it('navigates to incidents list on button click', async () => {
      apiMocks.finishIncident.mockResolvedValueOnce(mockFinishResult)
      await setupAndFinish()
      const btn = await screen.findByText('Skenario Lain')
      fireEvent.click(btn)
      expect(mockNavigate).toHaveBeenCalledWith('/incidents')
    })
  })

  describe('Theme toggle', () => {
    it('renders theme toggle button', async () => {
      renderArena()
      await waitForScenario()
      expect(screen.getByTitle('Toggle theme')).toBeInTheDocument()
    })
  })
})
