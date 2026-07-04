let ctx: AudioContext | null = null
function getCtx() {
  if (!ctx) ctx = new AudioContext()
  return ctx
}

function playTone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 0.15) {
  try {
    const c = getCtx()
    const osc = c.createOscillator()
    const gain = c.createGain()
    osc.type = type
    osc.frequency.value = freq
    gain.gain.setValueAtTime(volume, c.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, c.currentTime + duration)
    osc.connect(gain)
    gain.connect(c.destination)
    osc.start(c.currentTime)
    osc.stop(c.currentTime + duration)
  } catch {}
}

function playSequence(notes: { freq: number; dur: number; delay?: number }[], type: OscillatorType = 'sine', volume = 0.12) {
  const startTime = getCtx().currentTime + 0.05
  notes.forEach((n, i) => {
    const t = startTime + (n.delay ?? i * 0.12)
    try {
      const c = getCtx()
      const osc = c.createOscillator()
      const gain = c.createGain()
      osc.type = type
      osc.frequency.value = n.freq
      gain.gain.setValueAtTime(volume, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + n.dur)
      osc.connect(gain)
      gain.connect(c.destination)
      osc.start(t)
      osc.stop(t + n.dur)
    } catch {}
  })
}

export function useSound() {
  function playXp() {
    playSequence([
      { freq: 523.25, dur: 0.15 },
      { freq: 659.25, dur: 0.15, delay: 0.12 },
      { freq: 783.99, dur: 0.25, delay: 0.24 },
    ])
  }

  function playComplete() {
    playSequence([
      { freq: 523.25, dur: 0.2 },
      { freq: 659.25, dur: 0.2, delay: 0.15 },
      { freq: 783.99, dur: 0.2, delay: 0.30 },
      { freq: 1046.5, dur: 0.4, delay: 0.45 },
    ])
  }

  function playQuizCorrect() {
    playTone(880, 0.3, 'sine', 0.15)
    setTimeout(() => playTone(1108.73, 0.4, 'sine', 0.15), 150)
  }

  function playQuizWrong() {
    playSequence([
      { freq: 311.13, dur: 0.25 },
      { freq: 233.08, dur: 0.35, delay: 0.2 },
    ], 'square', 0.08)
  }

  function playStepComplete() {
    playTone(783.99, 0.12, 'sine', 0.1)
  }

  return { playXp, playComplete, playQuizCorrect, playQuizWrong, playStepComplete }
}
