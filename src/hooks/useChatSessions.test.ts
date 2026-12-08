import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { SESSIONS_STORAGE_KEY, useChatSessions, type Message } from './useChatSessions'

const makeMsg = (role: 'user' | 'model', text: string, id = 'm1'): Message => ({
  id,
  role,
  text,
  timestamp: Date.now(),
})

describe('hooks/useChatSessions', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('crea una sesión con título truncado a 40 caracteres y la marca como activa', () => {
    const { result } = renderHook(() => useChatSessions())
    const longText = 'Esta es una queja larguísima sobre mi jefe que me pidió horas extras hoy'

    let sessionId = ''
    act(() => {
      sessionId = result.current.createSession(
        makeMsg('user', longText, 'u1'),
        makeMsg('model', 'Qué drama.', 'b1'),
      )
    })

    expect(result.current.activeSessionId).toBe(sessionId)
    expect(result.current.activeSession?.title).toBe(`${longText.slice(0, 40)}...`)
    expect(result.current.activeSession?.messages).toHaveLength(2)
    expect(JSON.parse(localStorage.getItem(SESSIONS_STORAGE_KEY) ?? '[]')).toHaveLength(1)
  })

  it('usa sessionTitle generado por IA cuando viene definido y permite renombrar', () => {
    const { result } = renderHook(() => useChatSessions())

    let sessionId = ''
    act(() => {
      sessionId = result.current.createSession(
        makeMsg('user', 'Me clavó el visto hace tres horas', 'u1'),
        makeMsg('model', 'Qué drama.', 'b1'),
        'Tragedia por un visto',
      )
    })

    expect(result.current.activeSession?.title).toBe('Tragedia por un visto')

    act(() => {
      result.current.renameSession(sessionId, 'Drama del visto azul')
    })
    expect(result.current.activeSession?.title).toBe('Drama del visto azul')
  })

  it('agrega mensajes, cambia de sesión, inicia nuevo chat y elimina sesiones', () => {
    const { result } = renderHook(() => useChatSessions())

    let id1 = ''
    let id2 = ''
    act(() => {
      id1 = result.current.createSession(makeMsg('user', 'Chat 1', 'u1'), makeMsg('model', 'R1', 'b1'))
      id2 = result.current.createSession(makeMsg('user', 'Chat 2', 'u2'), makeMsg('model', 'R2', 'b2'))
    })

    expect(result.current.activeSessionId).toBe(id2)

    act(() => {
      result.current.appendMessages(id1, [makeMsg('user', 'Seguimiento', 'u3')])
    })

    const session1 = result.current.sessions.find((s) => s.id === id1)
    expect(session1?.messages).toHaveLength(3)

    act(() => {
      result.current.selectSession(id1)
    })
    expect(result.current.activeSessionId).toBe(id1)

    act(() => {
      result.current.deleteSession(id1)
    })
    expect(result.current.activeSessionId).toBeNull()
    expect(result.current.sessions).toHaveLength(1)

    act(() => {
      result.current.startNewChat()
      result.current.clearAllSessions()
    })
    expect(result.current.sessions).toHaveLength(0)
    expect(localStorage.getItem(SESSIONS_STORAGE_KEY)).toBeNull()
  })
})
