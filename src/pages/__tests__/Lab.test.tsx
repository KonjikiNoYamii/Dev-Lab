import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import Lab from '../Lab'
import { TestWrapper } from '../../test/__mocks__/wrappers'
import { mockLabSession } from '../../test/__mocks__/api'

const mockNavigate = vi.fn()
vi.mock('react-router-dom', async () => {
  const actual = await vi.importActual<typeof import('react-router-dom')>('react-router-dom')
  return { ...actual, useNavigate: () => mockNavigate, useParams: () => ({ scenarioId: 'lab-1' }) }
})

const mockGetLabSession = vi.fn()
const mockExecCommand = vi.fn()
const mockResetLab = vi.fn()
const mockGoToStep = vi.fn()
const mockSubmitQuiz = vi.fn()

vi.mock('../../api/lab', () => ({
  getLabSession: (...args: any[]) => mockGetLabSession(...args),
  execCommand: (...args: any[]) => mockExecCommand(...args),
  resetLab: (...args: any[]) => mockResetLab(...args),
  goToStep: (...args: any[]) => mockGoToStep(...args),
  submitQuiz: (...args: any[]) => mockSubmitQuiz(...args),
}))

vi.mock('../../components/Toast', () => ({
  showToast: vi.fn(),
  triggerConfetti: vi.fn(),
}))

vi.mock('../../hooks/useSound', () => ({
  useSound: () => ({
    playXp: vi.fn(), playComplete: vi.fn(), playQuizCorrect: vi.fn(),
    playQuizWrong: vi.fn(), playStepComplete: vi.fn(),
  }),
}))

vi.mock('../../components/AIChat', () => ({ default: () => null }))

vi.mock('../../components/Comments', () => ({ default: () => null }))

vi.mock('../../data/glossary', () => ({
  highlightGlossaryTerms: (s: string) => s,
}))

const mockFetch = vi.fn(() => Promise.resolve({ ok: false }))
global.fetch = mockFetch

describe('Lab Page', () => {
  beforeEach(() => { vi.clearAllMocks() })

  function renderLab() {
    return render(<TestWrapper><Lab /></TestWrapper>)
  }

  describe('Loading state', () => {
    it('shows loading spinner initially', () => {
      mockGetLabSession.mockImplementationOnce(() => new Promise(() => {}))
      renderLab()
      expect(screen.getByText('Memuat lab...')).toBeInTheDocument()
    })
  })

  describe('Error state', () => {
    it('shows error message on load failure', async () => {
      mockGetLabSession.mockRejectedValueOnce(new Error('Gagal memuat lab'))
      renderLab()
      expect(await screen.findByText('Gagal memuat lab')).toBeInTheDocument()
    })

    it('shows retry button on error', async () => {
      mockGetLabSession.mockRejectedValueOnce(new Error('Something wrong'))
      renderLab()
      expect(await screen.findByText('Coba Lagi')).toBeInTheDocument()
    })

    it('navigates to login on unauthorized', async () => {
      mockGetLabSession.mockRejectedValueOnce(new Error('unauthorized'))
      renderLab()
      await waitFor(() => { expect(mockNavigate).toHaveBeenCalledWith('/login') })
    })
  })

  describe('Terminal lab', () => {
    const labSession = {
      ...mockLabSession,
      type: 'terminal-lab',
      terminalLab: true,
      config: {
        steps: [
          { id: 's1', instruction: 'Run ls', hint: 'ls -la', why: 'Learn listing' },
          { id: 's2', instruction: 'Check file', hint: 'cat file.txt' },
        ],
      },
      state: { prompt: 'root@devlab:~$', stepIndex: 0, totalSteps: 2, currentStep: { id: 's1', instruction: 'Run ls', hint: 'ls -la' }, completed: false },
    }

    it('renders terminal lab layout', async () => {
      mockGetLabSession.mockResolvedValueOnce(labSession)
      renderLab()
      await waitFor(() => {
        expect(screen.getByText('Lab')).toBeInTheDocument()
        expect(screen.getByText('Panduan Lab')).toBeInTheDocument()
      })
    })

    it('renders terminal prompt', async () => {
      mockGetLabSession.mockResolvedValueOnce(labSession)
      renderLab()
      expect(await screen.findByText('root@devlab:~$')).toBeInTheDocument()
    })

    it('says lab already completed if session is completed', async () => {
      const completedSession = { ...labSession, completed: true, state: { ...labSession.state, completed: true } }
      mockGetLabSession.mockResolvedValueOnce(completedSession)
      renderLab()
      expect(await screen.findByText('Lab sudah selesai!')).toBeInTheDocument()
    })

    it('disables terminal when lab is completed', async () => {
      const completedSession = { ...labSession, completed: true, state: { ...labSession.state, completed: true } }
      mockGetLabSession.mockResolvedValueOnce(completedSession)
      renderLab()
      await waitFor(() => { expect(screen.queryByRole('textbox')).not.toBeInTheDocument() })
    })

    it('processes command and shows output', async () => {
      mockGetLabSession.mockResolvedValueOnce(labSession)
      mockExecCommand.mockResolvedValueOnce({
        output: 'file1.txt  file2.txt', prompt: 'root@devlab:~$',
        stepComplete: false, stepIndex: 0, totalSteps: 2,
        currentStep: { id: 's1', instruction: 'Run ls', hint: 'ls -la' },
        labComplete: false,
      })
      renderLab()
      await screen.findByText('Panduan Lab')
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls -la' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(await screen.findByText(/file1\.txt.*file2\.txt/)).toBeInTheDocument()
    })

    it('shows step completed feedback', async () => {
      mockGetLabSession.mockResolvedValueOnce(labSession)
      mockExecCommand.mockResolvedValueOnce({
        output: '', prompt: 'root@devlab:~$',
        stepComplete: true, stepIndex: 1, totalSteps: 2,
        currentStep: { id: 's2', instruction: 'Check file', hint: 'cat file.txt' },
        labComplete: false,
      })
      renderLab()
      await screen.findByText('Panduan Lab')
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(await screen.findByText(/langkah 1\/2 selesai/i)).toBeInTheDocument()
    })

    it('shows lab complete celebration', async () => {
      mockGetLabSession.mockResolvedValueOnce(labSession)
      mockExecCommand.mockResolvedValueOnce({
        output: '', prompt: 'root@devlab:~$',
        stepComplete: true, stepIndex: 2, totalSteps: 2,
        currentStep: null, labComplete: true,
      })
      renderLab()
      await screen.findByText('Panduan Lab')
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'ls' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(await screen.findByText('Selamat! Lab selesai!')).toBeInTheDocument()
    })

    it('shows validation errors', async () => {
      mockGetLabSession.mockResolvedValueOnce(labSession)
      mockExecCommand.mockResolvedValueOnce({
        output: '', prompt: 'root@devlab:~$',
        stepComplete: false, stepIndex: 0, totalSteps: 2,
        currentStep: { id: 's1', instruction: 'Run ls', hint: 'ls -la' },
        labComplete: false, validationErrors: ['Perintah belum tepat'],
      })
      renderLab()
      await screen.findByText('Panduan Lab')
      const input = screen.getByRole('textbox')
      fireEvent.change(input, { target: { value: 'wrong' } })
      fireEvent.keyDown(input, { key: 'Enter' })
      expect(await screen.findByText('Perintah belum tepat')).toBeInTheDocument()
    })

    it('renders next button and navigates on completion', async () => {
      mockGetLabSession.mockResolvedValueOnce({
        ...labSession, completed: true, nextScenarioId: 'lab-2', state: { ...labSession.state, completed: true, stepIndex: 2, totalSteps: 2 },
      })
      mockFetch.mockImplementation(() => Promise.resolve({ ok: true }))
      renderLab()
      expect(await screen.findByText('Selanjutnya')).toBeInTheDocument()
      fireEvent.click(screen.getByText('Selanjutnya'))
      await waitFor(() => { expect(mockNavigate).toHaveBeenCalledWith('/lab/lab-2') })
    })

    it('navigates to modules when no next scenario', async () => {
      mockGetLabSession.mockResolvedValueOnce({
        ...labSession, nextScenarioId: null, moduleId: 'mod-1', trackSlug: 'devops',
        completed: true, state: { ...labSession.state, completed: true, stepIndex: 2, totalSteps: 2 },
      })
      mockFetch.mockImplementation(() => Promise.resolve({ ok: true }))
      renderLab()
      expect(await screen.findByText('Selanjutnya')).toBeInTheDocument()
      fireEvent.click(screen.getByText('Selanjutnya'))
      await waitFor(() => { expect(mockNavigate).toHaveBeenCalledWith('/modules/devops', { state: { moduleId: 'mod-1' } }) })
    })
  })

  describe('Lesson view', () => {
    const lessonSession = {
      ...mockLabSession, type: 'lesson', terminalLab: false,
      config: { sections: [
        { type: 'text', content: 'Hello world' },
        { type: 'note', content: 'This is a note' },
        { type: 'tip', content: 'This is a tip' },
        { type: 'warning', content: 'This is a warning' },
        { type: 'info', content: 'This is info' },
        { type: 'subtitle', content: 'Sub Section' },
        { type: 'code', content: 'console.log("hi")', language: 'js' },
      ]},
    }

    it('renders lesson content sections', async () => {
      mockGetLabSession.mockResolvedValueOnce(lessonSession)
      renderLab()
      await waitFor(() => {
        expect(screen.getByText('Hello world')).toBeInTheDocument()
        expect(screen.getByText('This is a note')).toBeInTheDocument()
        expect(screen.getByText('This is a tip')).toBeInTheDocument()
        expect(screen.getByText('This is a warning')).toBeInTheDocument()
        expect(screen.getByText('This is info')).toBeInTheDocument()
      })
    })

    it('renders subtitle section', async () => {
      mockGetLabSession.mockResolvedValueOnce(lessonSession)
      renderLab()
      expect(await screen.findByText('Sub Section')).toBeInTheDocument()
    })

    it('renders code section', async () => {
      mockGetLabSession.mockResolvedValueOnce(lessonSession)
      renderLab()
      expect(await screen.findByText('console.log("hi")')).toBeInTheDocument()
    })

    it('renders table section', async () => {
      mockGetLabSession.mockResolvedValueOnce({
        ...lessonSession, config: { sections: [{ type: 'table', content: { headers: ['Name', 'Age'], rows: [['Alice', '30'], ['Bob', '25']] } }] },
      })
      renderLab()
      await waitFor(() => {
        expect(screen.getByText('Name')).toBeInTheDocument()
        expect(screen.getByText('Alice')).toBeInTheDocument()
      })
    })

    it('renders grid section', async () => {
      mockGetLabSession.mockResolvedValueOnce({
        ...lessonSession, config: { sections: [{ type: 'grid', content: [{ title: 'Item 1', desc: 'Description 1' }, { title: 'Item 2', desc: 'Description 2' }] }] },
      })
      renderLab()
      await waitFor(() => {
        expect(screen.getByText('Item 1')).toBeInTheDocument()
        expect(screen.getByText('Description 1')).toBeInTheDocument()
      })
    })

    it('renders flow section', async () => {
      mockGetLabSession.mockResolvedValueOnce({
        ...lessonSession, config: { sections: [{ type: 'flow', content: ['Step 1', 'Step 2', 'Step 3'] }] },
      })
      renderLab()
      await waitFor(() => {
        expect(screen.getByText('Step 1')).toBeInTheDocument()
        expect(screen.getByText('Step 3')).toBeInTheDocument()
      })
    })
  })

  describe('Multiple choice', () => {
    const mcSession = {
      ...mockLabSession, type: 'multiple-choice', terminalLab: false,
      config: { question: 'What is 2+2?', options: ['3', '4', '5', '6'], correctIndex: 1, explanation: '2+2 = 4' },
    }

    it('renders multiple choice question', async () => {
      mockGetLabSession.mockResolvedValueOnce(mcSession)
      renderLab()
      await waitFor(() => {
        expect(screen.getByText('What is 2+2?')).toBeInTheDocument()
        expect(screen.getByText('3')).toBeInTheDocument()
        expect(screen.getByText('4')).toBeInTheDocument()
        expect(screen.getByText('5')).toBeInTheDocument()
        expect(screen.getByText('6')).toBeInTheDocument()
      })
    })

    it('submits answer and shows correct feedback', async () => {
      mockGetLabSession.mockResolvedValueOnce(mcSession)
      mockSubmitQuiz.mockResolvedValueOnce({ score: 100, results: { 0: true }, correctCount: 1, total: 1 })

      renderLab()
      await screen.findByText('What is 2+2?')
      fireEvent.click(screen.getByText('4'))
      fireEvent.click(screen.getByText('Submit Jawaban'))
      expect(await screen.findByText(/Benar/)).toBeInTheDocument()
    })

    it('submits answer and shows wrong feedback', async () => {
      mockGetLabSession.mockResolvedValueOnce(mcSession)
      mockSubmitQuiz.mockResolvedValueOnce({ score: 0, results: { 0: false }, correctCount: 0, total: 1 })

      renderLab()
      await screen.findByText('What is 2+2?')
      fireEvent.click(screen.getByText('3'))
      fireEvent.click(screen.getByText('Submit Jawaban'))
      expect(await screen.findByText(/Belum tepat/)).toBeInTheDocument()
    })

    it('disables submit button when no option selected', async () => {
      mockGetLabSession.mockResolvedValueOnce(mcSession)
      renderLab()
      await waitFor(() => { expect(screen.getByText('Submit Jawaban')).toBeDisabled() })
    })
  })

  describe('Quiz set (multiple questions)', () => {
    const quizSession = {
      ...mockLabSession, type: 'multiple-choice', terminalLab: false,
      config: {
        questions: [
          { question: 'Q1?', options: ['A', 'B', 'C'], correctIndex: 0, explanation: 'A is correct' },
          { question: 'Q2?', options: ['X', 'Y', 'Z'], correctIndex: 2, explanation: 'Z is correct' },
        ],
      },
    }

    it('renders all quiz questions', async () => {
      mockGetLabSession.mockResolvedValueOnce(quizSession)
      renderLab()
      await waitFor(() => {
        expect(screen.getByText(/Q1\?/)).toBeInTheDocument()
        expect(screen.getByText(/Q2\?/)).toBeInTheDocument()
      })
    })

    it('shows feedback per question after submit', async () => {
      mockGetLabSession.mockResolvedValueOnce(quizSession)
      mockSubmitQuiz.mockResolvedValueOnce({ score: 50, results: { 0: true, 1: false }, correctCount: 1, total: 2 })

      renderLab()
      await screen.findByText(/Q1\?/)
      fireEvent.click(screen.getAllByText('A')[0])
      fireEvent.click(screen.getByText('Y'))
      fireEvent.click(screen.getByText('Submit Semua Jawaban'))

      expect(await screen.findByText('Belum tepat semua')).toBeInTheDocument()
      expect(screen.getByText('Benar!')).toBeInTheDocument()
      expect(screen.getByText('Salah')).toBeInTheDocument()
    })

    it('shows all correct feedback when all answers right', async () => {
      mockGetLabSession.mockResolvedValueOnce(quizSession)
      mockSubmitQuiz.mockResolvedValueOnce({ score: 100, results: { 0: true, 1: true }, correctCount: 2, total: 2 })

      renderLab()
      await screen.findByText(/Q1\?/)
      fireEvent.click(screen.getAllByText('A')[0])
      fireEvent.click(screen.getByText('Z'))
      fireEvent.click(screen.getByText('Submit Semua Jawaban'))

      expect(await screen.findByText(/Semua benar/)).toBeInTheDocument()
    })
  })
})
