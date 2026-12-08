import { useCallback, useMemo, useState } from 'react'

export interface Message {
  id: string
  role: 'user' | 'model'
  text: string
  timestamp: number
  dramaScore?: number
}

export interface ChatSession {
  id: string
  title: string
  createdAt: number
  updatedAt: number
  messages: Message[]
}

export const SESSIONS_STORAGE_KEY = 'lloreria_sessions'

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

function buildTitle(firstMessageText: string): string {
  const trimmed = firstMessageText.trim()
  if (trimmed.length <= 40) return trimmed || 'Nuevo desahogo'
  return `${trimmed.slice(0, 40)}...`
}

function getStoredSessions(): ChatSession[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(SESSIONS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (s): s is ChatSession =>
        typeof s === 'object' &&
        s !== null &&
        typeof (s as ChatSession).id === 'string' &&
        typeof (s as ChatSession).title === 'string' &&
        typeof (s as ChatSession).createdAt === 'number' &&
        typeof (s as ChatSession).updatedAt === 'number' &&
        Array.isArray((s as ChatSession).messages),
    )
  } catch {
    return []
  }
}

function persistSessions(sessions: ChatSession[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(sessions))
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function useChatSessions() {
  const [sessions, setSessions] = useState<ChatSession[]>(getStoredSessions)
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null)

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? null,
    [sessions, activeSessionId],
  )

  const createSession = useCallback(
    (userMessage: Message, botMessage: Message, sessionTitle?: string): string => {
      const id = generateId()
      const now = Date.now()
      const cleanCustomTitle = sessionTitle?.trim()
      const newSession: ChatSession = {
        id,
        title: cleanCustomTitle || buildTitle(userMessage.text),
        createdAt: now,
        updatedAt: now,
        messages: [userMessage, botMessage],
      }

      setSessions((prev) => {
        const next = [newSession, ...prev]
        persistSessions(next)
        return next
      })
      setActiveSessionId(id)
      return id
    },
    [],
  )

  const appendMessages = useCallback((sessionId: string, newMessages: Message[]) => {
    if (newMessages.length === 0) return
    const now = Date.now()
    setSessions((prev) => {
      const next = prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              updatedAt: now,
              messages: [...session.messages, ...newMessages],
            }
          : session,
      )
      persistSessions(next)
      return next
    })
  }, [])

  const selectSession = useCallback((sessionId: string) => {
    setActiveSessionId(sessionId)
  }, [])

  const startNewChat = useCallback(() => {
    setActiveSessionId(null)
  }, [])

  const renameSession = useCallback((sessionId: string, newTitle: string) => {
    const trimmed = newTitle.trim()
    if (!trimmed) return
    setSessions((prev) => {
      const next = prev.map((session) =>
        session.id === sessionId ? { ...session, title: trimmed } : session,
      )
      persistSessions(next)
      return next
    })
  }, [])

  const deleteSession = useCallback((sessionId: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== sessionId)
      persistSessions(next)
      return next
    })
    setActiveSessionId((prevActive) => (prevActive === sessionId ? null : prevActive))
  }, [])

  const clearAllSessions = useCallback(() => {
    setSessions([])
    setActiveSessionId(null)
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem(SESSIONS_STORAGE_KEY)
      } catch {
        // Ignorar errores de almacenamiento
      }
    }
  }, [])

  return {
    sessions,
    activeSessionId,
    activeSession,
    createSession,
    appendMessages,
    selectSession,
    startNewChat,
    renameSession,
    deleteSession,
    clearAllSessions,
  }
}

export default useChatSessions
