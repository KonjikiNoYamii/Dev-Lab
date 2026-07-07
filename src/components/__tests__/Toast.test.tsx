import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, act } from '@testing-library/react'
import ToastContainer, { showToast, triggerConfetti } from '../Toast'

vi.mock('../../hooks/useSound', () => ({
  useSound: () => ({
    playXp: vi.fn(), playComplete: vi.fn(), playQuizCorrect: vi.fn(),
    playQuizWrong: vi.fn(), playStepComplete: vi.fn(),
  }),
}))

describe('ToastContainer', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })

  it('renders empty container initially', () => {
    const { container } = render(<ToastContainer />)
    expect(container.querySelector('.toast-container')).toBeInTheDocument()
  })

  it('shows toast when showToast is called', () => {
    render(<ToastContainer />)
    act(() => { showToast('Test message', 'info') })
    expect(screen.getByText('Test message')).toBeInTheDocument()
  })

  it('shows success toast type', () => {
    render(<ToastContainer />)
    act(() => { showToast('Success!', 'success') })
    expect(screen.getByText('Success!').closest('.toast')).toHaveClass('toast-success')
  })

  it('shows xp toast type', () => {
    render(<ToastContainer />)
    act(() => { showToast('+50 XP', 'xp', 50) })
    const toast = screen.getByText('+50 XP').closest('.toast')
    expect(toast).toHaveClass('toast-xp')
  })

  it('shows error toast type', () => {
    render(<ToastContainer />)
    act(() => { showToast('Error!', 'error') })
    expect(screen.getByText('Error!').closest('.toast')).toHaveClass('toast-error')
  })

  it('removes toast after 3 seconds', () => {
    render(<ToastContainer />)
    act(() => { showToast('Temp message', 'info') })
    expect(screen.getByText('Temp message')).toBeInTheDocument()
    act(() => { vi.advanceTimersByTime(3000) })
    expect(screen.queryByText('Temp message')).not.toBeInTheDocument()
  })

  it('shows multiple toasts simultaneously', () => {
    render(<ToastContainer />)
    act(() => {
      showToast('First', 'info')
      showToast('Second', 'success')
      showToast('Third', 'error')
    })
    expect(screen.getByText('First')).toBeInTheDocument()
    expect(screen.getByText('Second')).toBeInTheDocument()
    expect(screen.getByText('Third')).toBeInTheDocument()
  })
})

describe('triggerConfetti', () => {
  it('creates confetti container with 50 pieces', () => {
    // Don't use fake timers — triggerConfetti uses vanilla setTimeout
    vi.useRealTimers()
    triggerConfetti()
    const containers = document.querySelectorAll('.confetti-container')
    expect(containers.length).toBe(1)
    expect(containers[0].children.length).toBe(50)
    // Clean up
    containers.forEach(el => el.remove())
  })
})
