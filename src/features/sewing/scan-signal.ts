type Outcome = 'found' | 'saved' | 'blocked'

const signals: Record<Outcome, { vibrate: number[]; tones: [number, number][] }> = {
  found: { vibrate: [40], tones: [[1320, 0.06]] },
  saved: {
    vibrate: [60, 40, 60],
    tones: [
      [880, 0.08],
      [1320, 0.12],
    ],
  },
  blocked: {
    vibrate: [250, 120, 250],
    tones: [
      [220, 0.18],
      [180, 0.28],
    ],
  },
}

let audio: AudioContext | null = null

function play(tones: [number, number][]) {
  if (typeof AudioContext === 'undefined') return
  audio ??= new AudioContext()
  let at = audio.currentTime
  for (const [frequency, seconds] of tones) {
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = frequency
    volume.gain.setValueAtTime(0.18, at)
    volume.gain.exponentialRampToValueAtTime(0.001, at + seconds)
    tone.connect(volume).connect(audio.destination)
    tone.start(at)
    tone.stop(at + seconds)
    at += seconds + 0.03
  }
}

export function signal(outcome: Outcome) {
  const { vibrate, tones } = signals[outcome]
  navigator.vibrate?.(vibrate)
  play(tones)
}
