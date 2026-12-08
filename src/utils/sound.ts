export const SOUND_STORAGE_KEY = 'lloreria_sound_enabled'

let audioCtx: AudioContext | null = null
let lastSendPlayAt = 0

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true
  try {
    const raw = localStorage.getItem(SOUND_STORAGE_KEY)
    if (raw === null) return true
    return raw !== 'false'
  } catch {
    return true
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, String(enabled))
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function vibrateSafely(pattern: number | number[]): void {
  if (!isSoundEnabled()) return
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      navigator.vibrate(pattern)
    } catch {
      // Ignorar en navegadores sin soporte háptico
    }
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!isSoundEnabled()) return null

  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctx) return null

  try {
    if (!audioCtx) {
      audioCtx = new Ctx()
    }
    if (audioCtx.state === 'suspended') {
      void audioCtx.resume()
    }
    return audioCtx
  } catch {
    return null
  }
}

/**
 * Plip ascendente muy corto (320Hz -> 580Hz en 70ms) al enviar un mensaje.
 */
export function playSendDrop(): void {
  const nowMs = Date.now()
  if (nowMs - lastSendPlayAt < 100) return
  lastSendPlayAt = nowMs

  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(320, now)
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.07)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.06, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.075)
  } catch {
    // Ignorar errores de síntesis
  }
}

/**
 * Gota suave descendente-ascendente (110ms) cuando llega un mensaje de La Gotita.
 */
export function playReceiveDrop(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'sine'
    osc.frequency.setValueAtTime(480, now)
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.045)
    osc.frequency.exponentialRampToValueAtTime(620, now + 0.11)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.07, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.115)
  } catch {
    // Ignorar errores de síntesis
  }
}

/**
 * Pequeño sonido elástico al tocar a La Gotita.
 */
export function playPokePop(): void {
  const ctx = getAudioContext()
  if (!ctx) return

  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = 'triangle'
    osc.frequency.setValueAtTime(260, now)
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.04)
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.085)

    gain.gain.setValueAtTime(0.001, now)
    gain.gain.linearRampToValueAtTime(0.065, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.085)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.09)
  } catch {
    // Ignorar errores de síntesis
  }
}
