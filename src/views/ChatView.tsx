import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowLeft, Share2, SquarePen } from 'lucide-react'
import { AmbientWeather } from '../components/AmbientWeather'
import { Gotita, type GotitaMood } from '../components/Gotita'
import { LloroInput } from '../components/LloroInput'
import { ShareCardModal } from '../components/ShareCardModal'
import type { Message } from '../hooks/useChatSessions'

export interface ChatMessage {
  id: string
  sender: 'gotita' | 'user'
  text: string
  dramaScore?: number
}

type RenderableMessage = Message | ChatMessage

function isGotitaMessage(m: RenderableMessage): boolean {
  return 'role' in m ? m.role === 'model' : m.sender === 'gotita'
}

function moodFromDramaScore(score?: number): GotitaMood {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'neutral'
  if (score <= 3) return 'bored'
  if (score <= 7) return 'smirk'
  return 'shocked'
}

interface ChatViewProps {
  onBack: () => void // Navegación hacia atrás (Home o Historial)
  onNewChat?: () => void // Inicia un nuevo chat y vuelve al Home
  messages: RenderableMessage[] // Historial de mensajes de la sesión activa
  onSendMessage: (text: string) => void
  onVoiceRecord?: () => void
  isWaitingReply?: boolean
}

const WAITING_STATUSES = [
  'Leyendo tu novela...',
  'Juzgando en silencio...',
  'Calculando nivel de drama...',
  'Buscando empatía (404)...',
]

export const ChatView: React.FC<ChatViewProps> = ({
  onBack,
  onNewChat,
  messages,
  onSendMessage,
  onVoiceRecord,
  isWaitingReply = false,
}) => {
  const [draft, setDraft] = useState('')
  const [waitingIdx, setWaitingIdx] = useState(0)
  const [wasWaiting, setWasWaiting] = useState(isWaitingReply)
  if (isWaitingReply !== wasWaiting) {
    setWasWaiting(isWaitingReply)
    if (isWaitingReply) setWaitingIdx(0)
  }

  const [shareTarget, setShareTarget] = useState<{
    botText: string
    userText?: string
    dramaScore?: number
  } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const latestDramaScore = [...messages]
    .reverse()
    .find((m) => typeof m.dramaScore === 'number')?.dramaScore
  const headerMood: GotitaMood = isWaitingReply ? 'thinking' : moodFromDramaScore(latestDramaScore)

  useEffect(() => {
    if (!isWaitingReply) return
    const interval = window.setInterval(() => {
      setWaitingIdx((i) => (i + 1) % WAITING_STATUSES.length)
    }, 1800)
    return () => window.clearInterval(interval)
  }, [isWaitingReply])

  // Desplazamiento suave al cargar, al recibir nuevos mensajes o al esperar respuesta
  useEffect(() => {
    const el = scrollRef.current
    el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [messages, isWaitingReply])

  const handleSendMessage = () => {
    const text = draft.trim()
    if (!text) return
    onSendMessage(text)
    setDraft('')
  }

  return (
    <div
      role="main"
      className="relative h-full w-full min-h-[100dvh] bg-slate-50 dark:bg-[#0E131F] text-slate-900 dark:text-white select-none overflow-hidden transition-colors duration-200"
    >
      <AmbientWeather dramaScore={latestDramaScore ?? 0} />
      <div className="relative z-10 w-full max-w-md mx-auto h-full flex flex-col justify-between">
        {/* Top bar */}
        <header className="flex items-center justify-between py-4 px-6 bg-white/90 dark:bg-[#0B101E]/90 backdrop-blur-md border-b border-slate-200 dark:border-white/10 select-none pt-[max(1rem,env(safe-area-inset-top))]">
          <button
            type="button"
            onClick={onBack}
            aria-label="Volver"
            className="text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white transition-all duration-150 active:scale-[0.96] cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
          >
            <ArrowLeft size={24} aria-hidden="true" />
          </button>

          <div className="flex flex-col items-center text-center">
            <div className="inline-flex items-center gap-2">
              <Gotita size={24} mood={headerMood} />
              <h1 className="font-['Quicksand',sans-serif] font-bold text-lg text-slate-900 dark:text-white">La Gotita</h1>
            </div>
            <div className="min-h-[24px] flex items-center justify-center mt-0.5">
              <AnimatePresence mode="wait">
                <motion.p
                  key={isWaitingReply ? WAITING_STATUSES[waitingIdx] : 'idle'}
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.2 }}
                  className={
                    isWaitingReply
                      ? "font-['Lato',sans-serif] text-xs font-medium text-slate-900 dark:text-white opacity-100 drop-shadow-sm bg-white/90 dark:bg-[#161F33]/90 border border-slate-200 dark:border-white/10 px-2.5 py-0.5 rounded-full shadow-xs inline-flex items-center gap-1.5"
                      : "font-['Lato',sans-serif] text-xs font-medium text-slate-700 dark:text-slate-200 opacity-100 inline-flex items-center gap-1.5"
                  }
                >
                  {isWaitingReply ? WAITING_STATUSES[waitingIdx] : 'Escuchando desganado...'}
                  <span
                    className={`w-2 h-2 rounded-full inline-block ${isWaitingReply ? 'bg-[#4EA8DE] animate-pulse' : 'bg-slate-400 dark:bg-[#8E9CAE]/60'
                      }`}
                    aria-hidden="true"
                  />
                </motion.p>
              </AnimatePresence>
            </div>
          </div>

          {/* Botón derecho para iniciar nuevo chat directo */}
          {onNewChat ? (
            <button
              type="button"
              onClick={onNewChat}
              aria-label="Nuevo chat"
              title="Nuevo chat"
              className="text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white transition-all duration-150 active:scale-[0.96] cursor-pointer rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
            >
              <SquarePen size={20} aria-hidden="true" />
            </button>
          ) : (
            <span className="w-6" aria-hidden="true" />
          )}
        </header>

        {/* Mensajes con scroll vertical */}
        <div
          ref={scrollRef}
          className="no-scrollbar flex-1 overflow-y-auto px-6 pt-4 pb-28"
        >
          <ul className="space-y-4" aria-live="polite" aria-label="Conversación con La Gotita">
            {messages.map((m, i) => {
              const isGotita = isGotitaMessage(m)
              const startsRun = i === 0 || isGotitaMessage(messages[i - 1]) !== isGotita

              if (isGotita) {
                const msgMood = moodFromDramaScore(m.dramaScore)
                const prevMsg = messages[i - 1]
                const precedingUserText =
                  prevMsg && !isGotitaMessage(prevMsg) ? prevMsg.text : undefined

                return (
                  <motion.li
                    key={m.id}
                    initial={{ opacity: 0, y: 12, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                    className="flex items-start gap-2.5 max-w-[85%] group"
                  >
                    <Gotita size={26} mood={msgMood} className="flex-shrink-0 mt-1" />
                    <div className="relative flex flex-col items-start">
                      <p
                        className={`selectable bg-white dark:bg-[#161F33] border border-slate-200/80 dark:border-transparent rounded-2xl ${startsRun ? 'rounded-tl-none' : ''
                          } p-4 pr-9 text-slate-900 dark:text-white text-[15px] leading-relaxed font-['Quicksand',sans-serif] shadow-sm dark:shadow-none select-text`}
                      >
                        {m.text}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          setShareTarget({
                            botText: m.text,
                            userText: precedingUserText,
                            dramaScore: m.dramaScore,
                          })
                        }
                        aria-label="Compartir respuesta"
                        title="Compartir respuesta"
                        className="absolute bottom-2 right-2 p-1 rounded-full text-slate-400 dark:text-[#8E9CAE]/70 opacity-70 hover:opacity-100 hover:text-[#4EA8DE] hover:bg-[#4EA8DE]/10 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
                      >
                        <Share2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </motion.li>
                )
              }

              return (
                <motion.li
                  key={m.id}
                  initial={{ opacity: 0, y: 12, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 26 }}
                  className="flex flex-col items-end max-w-[85%] ml-auto"
                >
                  <p
                    className={`selectable bg-slate-200 dark:bg-[#20293A] rounded-2xl ${startsRun ? 'rounded-tr-none' : ''
                      } p-4 text-slate-900 dark:text-white text-[15px] leading-relaxed font-['Quicksand',sans-serif] select-text`}
                  >
                    {m.text}
                  </p>
                  <span className="text-[11px] text-slate-400 dark:text-[#8E9CAE]/70 mt-1 mr-1 font-['Lato',sans-serif]">
                    Visto
                  </span>
                </motion.li>
              )
            })}
            {isWaitingReply && (
              <motion.li
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="flex items-start gap-2.5 max-w-[85%]"
                aria-label="La Gotita está pensando"
              >
                <Gotita size={26} mood="thinking" className="flex-shrink-0 mt-1" />
                <div className="bg-white/95 dark:bg-[#161F33]/95 border border-slate-200 dark:border-white/10 rounded-2xl rounded-tl-none px-4 py-3.5 shadow-sm flex items-center gap-1.5">
                  {[0, 1, 2].map((idx) => (
                    <motion.span
                      key={idx}
                      className="w-2 h-2 rounded-full bg-[#4EA8DE]"
                      animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }}
                      transition={{
                        duration: 0.9,
                        repeat: Infinity,
                        ease: 'easeInOut',
                        delay: idx * 0.16,
                      }}
                    />
                  ))}
                </div>
              </motion.li>
            )}
          </ul>
        </div>

        {/* Footer con el campo de texto anclado al fondo absoluto */}
        <footer
          className="absolute bottom-0 inset-x-0 w-full max-w-md mx-auto px-6 pb-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-2 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent dark:from-[#0E131F] dark:via-[#0E131F] dark:to-transparent z-20"
          onPointerDownCapture={(e) => e.stopPropagation()}
        >
          <LloroInput
            value={draft}
            onChange={setDraft}
            onSubmit={handleSendMessage}
            placeholder="¿Qué pasó hoy?"
            onStartRecording={onVoiceRecord}
          />
        </footer>
      </div>
      <ShareCardModal
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        botText={shareTarget?.botText ?? ''}
        userText={shareTarget?.userText}
        dramaScore={shareTarget?.dramaScore}
      />
    </div>
  )
}

export default ChatView
