import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  isSoundEnabled,
  playPokePop,
  playReceiveDrop,
  playSendDrop,
  setSoundEnabled,
  vibrateSafely,
} from './sound'

describe('utils/sound', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('persiste la preferencia soundEnabled y controla vibrateSafely', () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })

    expect(isSoundEnabled()).toBe(true)
    vibrateSafely(15)
    expect(vibrate).toHaveBeenCalledWith(15)

    setSoundEnabled(false)
    expect(isSoundEnabled()).toBe(false)
    vibrateSafely(15)
    expect(vibrate).toHaveBeenCalledTimes(1)
  })

  it('no arroja errores al reproducir los micro-sonidos con o sin AudioContext', () => {
    expect(() => playSendDrop()).not.toThrow()
    expect(() => playReceiveDrop()).not.toThrow()
    expect(() => playPokePop()).not.toThrow()
  })
})
