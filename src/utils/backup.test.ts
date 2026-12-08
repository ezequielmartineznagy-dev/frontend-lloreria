import { beforeEach, describe, expect, it, vi } from 'vitest'
import { buildBackupPayload, importBackup, validateBackupObject } from './backup'

describe('utils/backup', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('recopila sesiones, estadísticas, perfil y tema en el payload', () => {
    localStorage.setItem('lloreria_sessions', JSON.stringify([{ id: 's1' }]))
    localStorage.setItem('lloreria_stats', JSON.stringify([{ timestamp: 1, wordCount: 2, dramaScore: 5 }]))
    localStorage.setItem('lloreria_profile', JSON.stringify({ name: 'Eze', bio: '', acidityLevel: 'acida' }))
    localStorage.setItem('la-lloreria-theme', 'dark')

    const payload = buildBackupPayload()
    expect(payload.version).toBe(1)
    expect(payload.data.lloreria_sessions).toHaveLength(1)
    expect(payload.data.lloreria_stats).toHaveLength(1)
    expect(payload.data.lloreria_profile).toEqual({ name: 'Eze', bio: '', acidityLevel: 'acida' })
    expect(payload.data['la-lloreria-theme']).toBe('dark')
  })

  it('valida estructura básica de backup y rechaza objetos inválidos', () => {
    expect(validateBackupObject(null)).toBe(false)
    expect(validateBackupObject({ data: {} })).toBe(false)
    expect(validateBackupObject({ data: { lloreria_sessions: 'no-array' } })).toBe(false)
    expect(validateBackupObject({ data: { lloreria_sessions: [] } })).toBe(true)
  })

  it('importa y restaura datos tras confirmación del usuario', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    const onRestoreComplete = vi.fn()

    const fileContent = JSON.stringify({
      version: 1,
      exportedAt: '2026-12-07T00:00:00Z',
      data: {
        lloreria_profile: { name: 'Restaurado', bio: 'Hola', acidityLevel: 'suave' },
        'la-lloreria-theme': 'light',
      },
    })
    const file = new File([fileContent], 'backup.json', { type: 'application/json' })
    if (!file.text) {
      Object.defineProperty(file, 'text', { value: async () => fileContent })
    }

    const ok = await importBackup(file, onRestoreComplete)
    expect(ok).toBe(true)
    expect(onRestoreComplete).toHaveBeenCalledTimes(1)
    expect(JSON.parse(localStorage.getItem('lloreria_profile') ?? '{}').name).toBe('Restaurado')
    expect(localStorage.getItem('la-lloreria-theme')).toBe('light')
  })
})
