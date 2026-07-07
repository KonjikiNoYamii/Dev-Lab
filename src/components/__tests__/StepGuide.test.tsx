import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import StepGuide from '../StepGuide'

const mockSteps = [
  { id: 's1', instruction: 'Run ls command', why: 'Learn to list files', hint: 'ls -la', expectedOutput: 'total 0', explanation: 'ls lists files' },
  { id: 's2', instruction: 'Create a file', why: 'Learn touch', hint: 'touch test.txt', expectedOutput: '', explanation: 'touch creates files' },
  { id: 's3', instruction: 'Delete the file', hint: 'rm test.txt', explanation: 'rm deletes files' },
]

const mockStepResults: Record<string, { total: number; passed: number; checks: Array<{ type: string; label: string; passed: boolean; error?: string }> }> = {
  s1: { total: 2, passed: 2, checks: [
    { type: 'command_history', label: 'Run ls', passed: true },
    { type: 'file_exists', label: 'file.txt', passed: true },
  ]},
  s2: { total: 2, passed: 1, checks: [
    { type: 'file_exists', label: 'test.txt', passed: false, error: 'File not found' },
    { type: 'file_exists', label: 'other.txt', passed: true },
  ]},
}

describe('StepGuide', () => {
  it('returns null when no steps', () => {
    const { container } = render(<StepGuide steps={[]} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(container.innerHTML).toBe('')
  })

  it('renders step count header', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText('Panduan Lab')).toBeInTheDocument()
    expect(screen.getByText('1/3')).toBeInTheDocument()
  })

  it('renders all step instructions', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText('Run ls command')).toBeInTheDocument()
    expect(screen.getByText('Create a file')).toBeInTheDocument()
    expect(screen.getByText('Delete the file')).toBeInTheDocument()
  })

  it('highlights active step', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    const stepItems = document.querySelectorAll('.step-item')
    expect(stepItems[0].classList.contains('active')).toBe(true)
  })

  it('marks completed steps as done', () => {
    render(<StepGuide steps={mockSteps} currentIndex={1} scenarioId="test" labCompleted={false} stepResults={mockStepResults} />)
    const stepItems = document.querySelectorAll('.step-item')
    expect(stepItems[0].classList.contains('done')).toBe(true)
  })

  it('shows partial badge for partially completed steps', () => {
    // s2 has passed=1, total=2 → partial
    render(<StepGuide steps={mockSteps} currentIndex={2} scenarioId="test" labCompleted={false} stepResults={mockStepResults} />)
    const stepItems = document.querySelectorAll('.step-item')
    // Step at index 1 (s2) should have 'partial' class
    expect(stepItems[1].classList.contains('partial')).toBe(true)
    // Step at index 0 (s1) has passed=2, total=2 → full → not partial
    expect(stepItems[0].classList.contains('partial')).toBe(false)
  })

  it('renders why section for current step', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText(/Learn to list files/)).toBeInTheDocument()
  })

  it('renders hint section for current step', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText('ls -la')).toBeInTheDocument()
  })

  it('renders expected output section', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText('total 0')).toBeInTheDocument()
  })

  it('renders explanation section', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText(/ls lists files/)).toBeInTheDocument()
  })

  it('shows validation errors', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} validationErrors={['Error: file not found', 'Error: wrong command']} />)
    expect(screen.getByText('Error: file not found')).toBeInTheDocument()
    expect(screen.getByText('Error: wrong command')).toBeInTheDocument()
  })

  it('shows step checks', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} stepChecks={[
      { type: 'command_history', label: 'Run ls', passed: true },
      { type: 'file_exists', label: 'Create file.txt', passed: false, error: 'Not found' },
    ]} />)
    expect(screen.getByText('Run ls')).toBeInTheDocument()
    expect(screen.getByText('Create file.txt')).toBeInTheDocument()
    expect(screen.getByText(/Not found/)).toBeInTheDocument()
  })

  it('shows lab complete banner when lab is completed', () => {
    render(<StepGuide steps={mockSteps} currentIndex={2} scenarioId="test" labCompleted={true} />)
    expect(screen.getByText(/Lab selesai/)).toBeInTheDocument()
  })

  it('shows AI Hint button', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText('AI Hint')).toBeInTheDocument()
  })

  it('calls onGoToStep when clicking retry on completed step', () => {
    const onGoToStep = vi.fn()
    render(<StepGuide steps={mockSteps} currentIndex={1} scenarioId="test" labCompleted={false} onGoToStep={onGoToStep} stepResults={mockStepResults} />)
    const retryButtons = document.querySelectorAll('.step-retry')
    expect(retryButtons.length).toBe(1) // only step 0 is done
    fireEvent.click(retryButtons[0])
    expect(onGoToStep).toHaveBeenCalledWith(0)
  })

  it('does not show retry for active step', () => {
    const onGoToStep = vi.fn()
    render(<StepGuide steps={mockSteps} currentIndex={1} scenarioId="test" labCompleted={false} onGoToStep={onGoToStep} stepResults={mockStepResults} />)
    const retryButtons = document.querySelectorAll('.step-retry')
    // step 0 (done) → has retry; step 1 (active) → no retry
    expect(retryButtons.length).toBe(1)
    expect(document.querySelectorAll('.step-item')[1].classList.contains('done')).toBe(false)
  })

  it('does not render without current step at index 0', () => {
    render(<StepGuide steps={mockSteps} currentIndex={0} scenarioId="test" labCompleted={false} />)
    expect(screen.getByText('Kenapa?')).toBeInTheDocument()
  })
})
