import React, { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Check, Pencil, Search, SquarePen, Trash2, X } from 'lucide-react'
import type { ChatSession } from '../hooks/useChatSessions'

interface ChatHistoryViewProps {
  sessions: ChatSession[]
  onSelectSession: (sessionId: string) => void
  onNewChat: () => void
  onDeleteSession: (sessionId: string) => void
  onRenameSession?: (sessionId: string, newTitle: string) => void
}

function formatRelativeDate(timestamp: number): string {
  const date = new Date(timestamp)
  const now = new Date()

  const sameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()

  if (sameDay) {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  const isYesterday =
    date.getFullYear() === yesterday.getFullYear() &&
    date.getMonth() === yesterday.getMonth() &&
    date.getDate() === yesterday.getDate()

  if (isYesterday) return 'Ayer'

  return date.toLocaleDateString([], { day: '2-digit', month: '2-digit' })
}

export const ChatHistoryView: React.FC<ChatHistoryViewProps> = ({
  sessions,
  onSelectSession,
  onNewChat,
  onDeleteSession,
  onRenameSession,
}) => {
  const [searchQuery, setSearchQuery] = useState('')
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editingTitle, setEditingTitle] = useState('')

  const filteredSessions = useMemo(() => {
    const sorted = [...sessions].sort((a, b) => b.updatedAt - a.updatedAt)
    const q = searchQuery.trim().toLowerCase()
    if (!q) return sorted

    return sorted.filter(
      (session) =>
        session.title.toLowerCase().includes(q) ||
        session.messages.some((m) => m.text.toLowerCase().includes(q)),
    )
  }, [sessions, searchQuery])

  const startEditing = (session: ChatSession) => {
    setEditingId(session.id)
    setEditingTitle(session.title)
  }

  const commitRename = (sessionId: string) => {
    const trimmed = editingTitle.trim()
    if (trimmed) {
      onRenameSession?.(sessionId, trimmed)
    }
    setEditingId(null)
    setEditingTitle('')
  }

  const cancelEditing = () => {
    setEditingId(null)
    setEditingTitle('')
  }

  return (
    <div
      role="main"
      className="relative min-h-[100dvh] h-[100dvh] w-full bg-slate-50 dark:bg-[#0E131F] text-slate-900 dark:text-white select-none overflow-hidden transition-colors duration-200 flex flex-col"
    >
      <div className="w-full max-w-md mx-auto h-full flex flex-col px-6 pt-12 pt-[max(3rem,env(safe-area-inset-top))] pb-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {/* Cabecera */}
        <header className="flex items-center justify-between gap-3 mb-4 select-none">
          <h1 className="font-['Quicksand',sans-serif] font-bold text-2xl text-slate-900 dark:text-white">
            Mis Desahogos
          </h1>

          <button
            type="button"
            onClick={onNewChat}
            onPointerDownCapture={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4EA8DE] text-white font-['Quicksand',sans-serif] font-bold text-xs shadow-md shadow-[#4EA8DE]/20 hover:brightness-110 active:scale-[0.96] transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
          >
            <SquarePen size={15} aria-hidden="true" />
            Nuevo chat
          </button>
        </header>

        {/* Buscador minimalista */}
        <div
          className="relative mb-4"
          onPointerDownCapture={(e) => e.stopPropagation()}
        >
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-[#8E9CAE]"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar en mis dramas..."
            aria-label="Buscar en mis dramas"
            className="w-full rounded-full bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 pl-10 pr-9 py-2.5 font-['Lato',sans-serif] text-sm text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-[#8E9CAE] shadow-sm dark:shadow-none focus:outline-none focus:border-[#4EA8DE]/50 transition-colors select-text"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-slate-400 dark:text-[#8E9CAE] hover:text-slate-700 dark:hover:text-white cursor-pointer"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Lista de sesiones scrolleable con bloqueo de propagación para no interferir con el swipe */}
        <div
          onPointerDownCapture={(e) => e.stopPropagation()}
          className="no-scrollbar flex-1 overflow-y-auto -mx-1 px-1"
        >
          {sessions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 pb-12">
              <p className="font-['Quicksand',sans-serif] text-base text-slate-500 dark:text-[#8E9CAE] max-w-[260px] leading-relaxed">
                Todavía no te quejaste de nada. Qué sospechoso.
              </p>
            </div>
          ) : filteredSessions.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-6 pb-12">
              <p className="font-['Quicksand',sans-serif] text-sm text-slate-500 dark:text-[#8E9CAE] max-w-[260px] leading-relaxed">
                No hay dramas que coincidan con &ldquo;{searchQuery.trim()}&rdquo;.
              </p>
            </div>
          ) : (
            <ul className="space-y-3 pb-4" aria-label="Historial de conversaciones">
              <AnimatePresence mode="popLayout">
                {filteredSessions.map((session) => {
                  const lastMessage = session.messages[session.messages.length - 1]
                  const isEditing = editingId === session.id

                  return (
                    <motion.li
                      key={session.id}
                      layout
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -24, scale: 0.94, filter: 'blur(8px)' }}
                      transition={{
                        duration: 0.35,
                        ease: 'easeOut',
                        layout: { type: 'spring', stiffness: 320, damping: 28 },
                      }}
                      className="relative"
                    >
                      {/* Partículas de vapor/gotitas al evaporarse */}
                      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-1/2 flex justify-around">
                        {[0, 1, 2, 3, 4].map((idx) => (
                          <motion.span
                            key={idx}
                            className="w-1.5 h-1.5 rounded-full bg-[#4EA8DE]/75"
                            initial={{ opacity: 0, y: 0, scale: 0.5 }}
                            exit={{
                              opacity: [0, 0.9, 0],
                              y: -30 - idx * 7,
                              x: (idx - 2) * 14,
                              scale: [0.6, 1.1, 0.3],
                            }}
                            transition={{ duration: 0.42, ease: 'easeOut', delay: idx * 0.03 }}
                          />
                        ))}
                      </div>

                      <div
                        role="button"
                      tabIndex={0}
                      onClick={() => {
                        if (!isEditing) onSelectSession(session.id)
                      }}
                      onKeyDown={(e) => {
                        if (!isEditing && (e.key === 'Enter' || e.key === ' ')) {
                          e.preventDefault()
                          onSelectSession(session.id)
                        }
                      }}
                      className="group w-full text-left bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 rounded-2xl p-4 shadow-sm dark:shadow-none hover:border-[#4EA8DE]/40 transition-all duration-150 active:scale-[0.99] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE] flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        {isEditing ? (
                          <div
                            className="flex items-center gap-1.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editingTitle}
                              autoFocus
                              aria-label="Nuevo título de conversación"
                              onChange={(e) => setEditingTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                  e.preventDefault()
                                  commitRename(session.id)
                                } else if (e.key === 'Escape') {
                                  e.preventDefault()
                                  cancelEditing()
                                }
                              }}
                              className="w-full min-w-0 rounded-lg bg-slate-100 dark:bg-[#0E131F] border border-[#4EA8DE]/50 px-2.5 py-1 font-['Quicksand',sans-serif] font-medium text-sm text-slate-900 dark:text-white focus:outline-none select-text"
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(session.id)}
                              aria-label="Guardar título"
                              className="p-1 rounded-full text-[#4EA8DE] hover:bg-[#4EA8DE]/10 cursor-pointer"
                            >
                              <Check size={15} aria-hidden="true" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <h2 className="font-['Quicksand',sans-serif] font-medium text-[15px] text-slate-900 dark:text-white truncate">
                              {session.title}
                            </h2>
                            <span className="flex-shrink-0 font-['Lato',sans-serif] text-[11px] text-slate-400 dark:text-[#8E9CAE]/70">
                              {formatRelativeDate(session.updatedAt)}
                            </span>
                          </div>
                        )}
                        {lastMessage && (
                          <p className="mt-1 font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE] line-clamp-1">
                            {lastMessage.text}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        {onRenameSession && !isEditing && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              startEditing(session)
                            }}
                            aria-label={`Renombrar conversación ${session.title}`}
                            title="Renombrar conversación"
                            className="p-1.5 rounded-full text-slate-400 dark:text-[#8E9CAE]/70 hover:text-[#4EA8DE] hover:bg-[#4EA8DE]/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
                          >
                            <Pencil size={15} aria-hidden="true" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            onDeleteSession(session.id)
                          }}
                          aria-label={`Eliminar conversación ${session.title}`}
                          title="Eliminar conversación"
                          className="p-1.5 rounded-full text-slate-400 dark:text-[#8E9CAE]/70 hover:text-red-500 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
                        >
                          <Trash2 size={15} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    </motion.li>
                  )
                })}
              </AnimatePresence>
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}

export default ChatHistoryView
