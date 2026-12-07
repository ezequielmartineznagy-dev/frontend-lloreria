import { beforeEach, describe, expect, it, vi } from 'vitest'
import { generateDiagnosis, generateGotitaReply } from './ai'

describe('services/ai', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('devuelve diagnóstico de respaldo con dramaScore 5 si falta la API Key', async () => {
    const originalKey = import.meta.env.VITE_GEMINI_API_KEY
    import.meta.env.VITE_GEMINI_API_KEY = ''

    const res = await generateDiagnosis('Se me cayó el café')
    expect(typeof res.reply).toBe('string')
    expect(res.reply.length).toBeGreaterThan(0)
    expect(res.dramaScore).toBe(5)

    import.meta.env.VITE_GEMINI_API_KEY = originalKey
  })

  it('devuelve respuesta de respaldo en chat con dramaScore 5 si falta la API Key', async () => {
    const originalKey = import.meta.env.VITE_GEMINI_API_KEY
    import.meta.env.VITE_GEMINI_API_KEY = ''

    const res = await generateGotitaReply('Hola Gotita')
    expect(typeof res.reply).toBe('string')
    expect(res.reply.length).toBeGreaterThan(0)
    expect(res.dramaScore).toBe(5)

    import.meta.env.VITE_GEMINI_API_KEY = originalKey
  })
})
