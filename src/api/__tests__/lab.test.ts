import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockFetch = vi.fn()
global.fetch = mockFetch

// We need to import after setting up the mock
const { getLabSession, execCommand, resetLab, goToStep, submitQuiz } = await import('../lab')

describe('Lab API', () => {
  const mockLabData = { id: 'lab-1', title: 'Test Lab', type: 'terminal-lab', state: { stepIndex: 0 } }
  const mockExecData = { output: 'file.txt', prompt: 'root@devlab:~$', stepComplete: false, stepIndex: 0, totalSteps: 3, currentStep: null, labComplete: false }
  const mockQuizResult = { score: 100, results: { 0: true }, correctCount: 1, total: 1 }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getLabSession', () => {
    it('fetches lab session by scenarioId', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockLabData) })
      const result = await getLabSession('scenario-1')
      expect(mockFetch).toHaveBeenCalledWith('/api/lab/scenario-1', { credentials: 'include' })
      expect(result).toEqual(mockLabData)
    })

    it('throws on error', async () => {
      mockFetch.mockResolvedValueOnce({ ok: false, status: 404, json: () => Promise.resolve({ error: 'Not found' }) })
      await expect(getLabSession('bad-id')).rejects.toThrow('Not found')
    })
  })

  describe('execCommand', () => {
    it('sends command to server', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockExecData) })
      const result = await execCommand('lab-1', 'ls -la')
      expect(mockFetch).toHaveBeenCalledWith('/api/lab/lab-1/exec', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ command: 'ls -la' }),
      })
      expect(result).toEqual(mockExecData)
    })
  })

  describe('resetLab', () => {
    it('sends POST to reset endpoint', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
      await resetLab('lab-1')
      expect(mockFetch).toHaveBeenCalledWith('/api/lab/lab-1/reset', {
        method: 'POST',
        credentials: 'include',
      })
    })
  })

  describe('goToStep', () => {
    it('sends POST to go-to-step endpoint', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve({}) })
      await goToStep('lab-1', 2)
      expect(mockFetch).toHaveBeenCalledWith('/api/lab/lab-1/go-to-step/2', {
        method: 'POST',
        credentials: 'include',
      })
    })
  })

  describe('submitQuiz', () => {
    it('sends answers and returns score', async () => {
      mockFetch.mockResolvedValueOnce({ ok: true, json: () => Promise.resolve(mockQuizResult) })
      const result = await submitQuiz('lab-1', [0, 2, 1])
      expect(mockFetch).toHaveBeenCalledWith('/api/lab/lab-1/submit-quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ answers: [0, 2, 1] }),
      })
      expect(result).toEqual(mockQuizResult)
    })
  })
})
