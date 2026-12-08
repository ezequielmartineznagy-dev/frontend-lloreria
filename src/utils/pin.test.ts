import { beforeEach, describe, expect, it } from 'vitest'
import {
  clearPinHash,
  hasPinConfigured,
  hashPin,
  PIN_HASH_STORAGE_KEY,
  savePinHash,
  verifyPin,
} from './pin'

describe('utils/pin', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('guarda únicamente el hash SHA-256 del PIN y lo verifica', async () => {
    expect(hasPinConfigured()).toBe(false)

    await savePinHash('1234')
    expect(hasPinConfigured()).toBe(true)

    const stored = localStorage.getItem(PIN_HASH_STORAGE_KEY)
    expect(stored).not.toBe('1234')
    expect(stored).toBe(await hashPin('1234'))
    expect(stored).toHaveLength(64)

    expect(await verifyPin('1234')).toBe(true)
    expect(await verifyPin('0000')).toBe(false)

    clearPinHash()
    expect(hasPinConfigured()).toBe(false)
  })
})
