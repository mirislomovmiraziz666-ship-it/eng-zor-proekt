// Gentle synthesized music-box melody ("Happy Birthday") using Web Audio API.
// No external MP3 dependencies required.

const NOTES: Array<{ freq: number; dur: number }> = [
  { freq: 392.0, dur: 0.32 }, // G4
  { freq: 392.0, dur: 0.18 }, // G4
  { freq: 440.0, dur: 0.48 }, // A4
  { freq: 392.0, dur: 0.48 }, // G4
  { freq: 523.25, dur: 0.48 }, // C5
  { freq: 493.88, dur: 0.85 }, // B4

  { freq: 392.0, dur: 0.32 }, // G4
  { freq: 392.0, dur: 0.18 }, // G4
  { freq: 440.0, dur: 0.48 }, // A4
  { freq: 392.0, dur: 0.48 }, // G4
  { freq: 587.33, dur: 0.48 }, // D5
  { freq: 523.25, dur: 0.85 }, // C5

  { freq: 392.0, dur: 0.32 }, // G4
  { freq: 392.0, dur: 0.18 }, // G4
  { freq: 783.99, dur: 0.48 }, // G5
  { freq: 659.25, dur: 0.48 }, // E5
  { freq: 523.25, dur: 0.48 }, // C5
  { freq: 493.88, dur: 0.48 }, // B4
  { freq: 440.0, dur: 0.72 }, // A4

  { freq: 698.46, dur: 0.32 }, // F5
  { freq: 698.46, dur: 0.18 }, // F5
  { freq: 659.25, dur: 0.48 }, // E5
  { freq: 523.25, dur: 0.48 }, // C5
  { freq: 587.33, dur: 0.48 }, // D5
  { freq: 523.25, dur: 1.05 }, // C5
]

class MusicBox {
  private ctx: AudioContext | null = null
  private timer: number | null = null
  private playing = false

  start(onEnd?: () => void) {
    if (this.playing) return
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    this.ctx = new AudioCtx()
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }

    this.playing = true
    let offset = this.ctx.currentTime + 0.08
    let totalMs = 0

    for (const note of NOTES) {
      this.playChime(note.freq, offset, note.dur)
      offset += note.dur
      totalMs += note.dur * 1000
    }

    this.timer = window.setTimeout(() => {
      this.stop()
      onEnd?.()
    }, totalMs + 300)
  }

  private playChime(freq: number, startTime: number, duration: number) {
    if (!this.ctx) return
    const osc = this.ctx.createOscillator()
    const overtone = this.ctx.createOscillator()
    const gain = this.ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(freq, startTime)

    overtone.type = 'triangle'
    overtone.frequency.setValueAtTime(freq * 2, startTime)

    const overtoneGain = this.ctx.createGain()
    overtoneGain.gain.setValueAtTime(0.06, startTime)

    gain.gain.setValueAtTime(0.0001, startTime)
    gain.gain.exponentialRampToValueAtTime(0.11, startTime + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.0008, startTime + Math.max(duration * 1.45, 0.55))

    osc.connect(gain)
    overtone.connect(overtoneGain)
    overtoneGain.connect(gain)
    gain.connect(this.ctx.destination)

    osc.start(startTime)
    overtone.start(startTime)
    osc.stop(startTime + Math.max(duration * 1.5, 0.6))
    overtone.stop(startTime + Math.max(duration * 1.5, 0.6))
  }

  stop() {
    this.playing = false
    if (this.timer !== null) {
      window.clearTimeout(this.timer)
      this.timer = null
    }
    if (this.ctx) {
      void this.ctx.close()
      this.ctx = null
    }
  }
}

export const musicBox = new MusicBox()
