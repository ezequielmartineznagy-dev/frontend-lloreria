import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { ChatHistoryView } from './components/ChatHistoryView'
import { DiagnosticModal } from './components/DiagnosticModal'
import { LlorometroTopSheet } from './components/LlorometroTopSheet'
import { PinLockScreen } from './components/PinLockScreen'
import { ThinkingState } from './components/ThinkingState'
import { splitReplyIntoBubbles } from './utils/chatCadence'
import { hasPinConfigured } from './utils/pin'
import { playReceiveDrop, playSendDrop, vibrateSafely } from './utils/sound'
import { useAlarm } from './hooks/useAlarm'
import { useChatSessions, type Message } from './hooks/useChatSessions'
import { useTheme } from './hooks/useTheme'
import { useUserProfile } from './hooks/useUserProfile'
import { useUserStats } from './hooks/useUserStats'
import { generateDiagnosis, generateGotitaReply } from './services/ai'
import { getStoredDrops, saveDrop, type LloroItem } from './services/lloros'
import { ChatView } from './views/ChatView'
import { HomeView } from './views/HomeView'
// import { LluviaFeedView } from './views/LluviaFeedView' // Temporalmente oculto
import { ProfileView } from './views/ProfileView'

export type Screen = 'history' | 'home' | 'chat' | 'profile'

// Orden espacial horizontal: Historial (izq = 0) -> Inicio / Chat (centro = 1) -> Perfil (der = 2)
const SCREEN_ORDER: Record<Screen, number> = {
  history: 0,
  home: 1,
  chat: 1,
  profile: 2,
}

const DOTS: { key: Screen; label: string }[] = [
  { key: 'history', label: 'Historial' },
  { key: 'home', label: 'Inicio' },
  { key: 'profile', label: 'Perfil' },
]

const getActiveDotIndex = (screen: Screen) => {
  if (screen === 'history') return 0
  if (screen === 'profile') return 2
  return 1 // 'home' y 'chat'
}

const SWIPE_OFFSET_THRESHOLD = 50
const SWIPE_VELOCITY_THRESHOLD = 300

const pageVariants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : direction < 0 ? '-100%' : 0,
    opacity: 1,
  }),
  center: {
    x: 0,
    opacity: 1,
  },
  exit: (direction: number) => ({
    x: direction > 0 ? '-100%' : direction < 0 ? '100%' : 0,
    opacity: 1,
  }),
}

const pageTransition = {
  x: { type: 'spring' as const, stiffness: 320, damping: 32 },
  opacity: { duration: 0.15 },
}

const MOCK_REPLIES = [
  'Mmm. Qué interesante. Y yo que pensaba que mi día era malo.',
  'Seguí, seguí. No me voy a ir a ningún lado. Soy una gota.',
  'Eso suena agotador. Tomá agua, en serio.',
]

function makeMessageId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
}

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home')
  const [direction, setDirection] = useState<number>(0)
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false)
  const [isLlorometroOpen, setIsLlorometroOpen] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [isLocked, setIsLocked] = useState<boolean>(hasPinConfigured)
  const [isWaitingReply, setIsWaitingReply] = useState(false)
  const [activeDiagnosis, setActiveDiagnosis] = useState('')
  const [currentDraftText, setCurrentDraftText] = useState('')
  const [, setDrops] = useState<LloroItem[]>(getStoredDrops)

  const { profile, updateProfile } = useUserProfile()
  const { theme, setTheme } = useTheme()
  const { stats, recordLloro, clearStats } = useUserStats()
  const {
    sessions,
    activeSession,
    createSession,
    appendMessages,
    selectSession,
    startNewChat,
    renameSession,
    deleteSession,
    clearAllSessions,
  } = useChatSessions()
  const hasWrittenToday = useCallback(() => {
    const now = new Date()
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
    return sessions.some((s) =>
      s.messages.some((m) => m.role === 'user' && m.timestamp >= startOfToday),
    )
  }, [sessions])

  const { alarm, setAlarmEnabled, setAlarmTime } = useAlarm(hasWrittenToday)

  const replyIndex = useRef(0)
  const timers = useRef<number[]>([])

  useEffect(() => {
    const pending = timers.current
    return () => pending.forEach((t) => window.clearTimeout(t))
  }, [])

  const navigateTo = (target: Screen) => {
    if (target === currentScreen) return
    const currentIdx = SCREEN_ORDER[currentScreen]
    const targetIdx = SCREEN_ORDER[target]
    setDirection(targetIdx >= currentIdx ? 1 : -1)
    setCurrentScreen(target)
  }

  const handleDragEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    const { offset, velocity } = info
    const isSwipeLeft = offset.x < -SWIPE_OFFSET_THRESHOLD || velocity.x < -SWIPE_VELOCITY_THRESHOLD
    const isSwipeRight = offset.x > SWIPE_OFFSET_THRESHOLD || velocity.x > SWIPE_VELOCITY_THRESHOLD

    if (isSwipeLeft) {
      if (currentScreen === 'history') {
        navigateTo('home')
      } else if (currentScreen === 'home') {
        navigateTo('profile')
      }
    } else if (isSwipeRight) {
      if (currentScreen === 'profile') {
        navigateTo('home')
      } else if (currentScreen === 'home') {
        navigateTo('history')
      } else if (currentScreen === 'chat') {
        navigateTo('home')
      }
    }
  }

  const deliverStaggeredBubbles = (
    sessionId: string,
    reply: string,
    dramaScore: number,
  ) => {
    const bubbles = splitReplyIntoBubbles(reply)
    const firstText = bubbles[0] ?? reply
    appendMessages(sessionId, [
      {
        id: makeMessageId(),
        role: 'model',
        text: firstText,
        timestamp: Date.now(),
        dramaScore,
      },
    ])
    playReceiveDrop()
    vibrateSafely(10)

    if (bubbles.length > 1) {
      setIsWaitingReply(true)
      timers.current.push(
        window.setTimeout(() => {
          appendMessages(sessionId, [
            {
              id: makeMessageId(),
              role: 'model',
              text: bubbles[1],
              timestamp: Date.now(),
              dramaScore,
            },
          ])
          playReceiveDrop()
          vibrateSafely(10)
          setIsWaitingReply(false)
        }, 650),
      )
    } else {
      setIsWaitingReply(false)
    }
  }

  const handleSendMessage = async (text: string) => {
    const session = activeSession
    playSendDrop()

    const userMsg: Message = {
      id: makeMessageId(),
      role: 'user',
      text,
      timestamp: Date.now(),
    }

    if (!session) {
      setIsWaitingReply(true)
      try {
        const { reply, dramaScore, sessionTitle } = await generateDiagnosis(text, profile)
        recordLloro(text, dramaScore)
        const bubbles = splitReplyIntoBubbles(reply)
        const botMsg: Message = {
          id: makeMessageId(),
          role: 'model',
          text: bubbles[0] ?? reply,
          timestamp: Date.now(),
          dramaScore,
        }
        const newSessionId = createSession(userMsg, botMsg, sessionTitle)
        playReceiveDrop()
        vibrateSafely(10)

        if (bubbles.length > 1) {
          timers.current.push(
            window.setTimeout(() => {
              appendMessages(newSessionId, [
                {
                  id: makeMessageId(),
                  role: 'model',
                  text: bubbles[1],
                  timestamp: Date.now(),
                  dramaScore,
                },
              ])
              playReceiveDrop()
              vibrateSafely(10)
              setIsWaitingReply(false)
            }, 650),
          )
        } else {
          setIsWaitingReply(false)
        }
      } catch {
        setIsWaitingReply(false)
      }
      return
    }

    const recentHistory = session.messages.slice(-20)
    appendMessages(session.id, [userMsg])
    setIsWaitingReply(true)

    try {
      const { reply, dramaScore } = await generateGotitaReply(text, recentHistory, profile)
      recordLloro(text, dramaScore)
      deliverStaggeredBubbles(session.id, reply, dramaScore)
    } catch {
      recordLloro(text, 5)
      const fallbackText = MOCK_REPLIES[replyIndex.current++ % MOCK_REPLIES.length]
      timers.current.push(
        window.setTimeout(() => {
          appendMessages(session.id, [
            {
              id: makeMessageId(),
              role: 'model',
              text: fallbackText,
              timestamp: Date.now(),
              dramaScore: 5,
            },
          ])
          playReceiveDrop()
          vibrateSafely(10)
          setIsWaitingReply(false)
        }, 600),
      )
    }
  }

  // Home: al enviar un lloro sin historial previo, crea una nueva sesión y pasa al ChatView
  const handleSubmitDraft = async (text: string) => {
    if (isThinking) return
    playSendDrop()
    setCurrentDraftText(text)
    setIsThinking(true)
    try {
      const { reply, dramaScore, sessionTitle } = await generateDiagnosis(text, profile)
      recordLloro(text, dramaScore)
      setActiveDiagnosis(reply)
      const now = Date.now()
      const bubbles = splitReplyIntoBubbles(reply)
      const userMsg: Message = {
        id: makeMessageId(),
        role: 'user',
        text,
        timestamp: now,
      }
      const botMsg: Message = {
        id: makeMessageId(),
        role: 'model',
        text: bubbles[0] ?? reply,
        timestamp: now,
        dramaScore,
      }
      const newSessionId = createSession(userMsg, botMsg, sessionTitle)
      playReceiveDrop()
      vibrateSafely(10)
      setDirection(1)
      setCurrentScreen('chat')

      if (bubbles.length > 1) {
        setIsWaitingReply(true)
        timers.current.push(
          window.setTimeout(() => {
            appendMessages(newSessionId, [
              {
                id: makeMessageId(),
                role: 'model',
                text: bubbles[1],
                timestamp: Date.now(),
                dramaScore,
              },
            ])
            playReceiveDrop()
            vibrateSafely(10)
            setIsWaitingReply(false)
          }, 650),
        )
      }
    } catch (error) {
      console.error('[Gemini] Error en handleSubmitDraft:', error)
    } finally {
      setIsThinking(false)
    }
  }

  // Diagnóstico → "Aceptar mi destino": conversación privada con Gotita
  const handleAcceptDestiny = () => {
    setIsDiagnosticOpen(false)
    const now = Date.now()
    createSession(
      { id: makeMessageId(), role: 'user', text: currentDraftText, timestamp: now },
      { id: makeMessageId(), role: 'model', text: activeDiagnosis, timestamp: now },
    )
    setCurrentDraftText('')
    setDirection(1)
    setCurrentScreen('chat')
  }

  // Diagnóstico → "Compartir drama"
  const handleShareDrama = () => {
    setIsDiagnosticOpen(false)
    setDirection(-1)
    setCurrentScreen('home')
    setIsLlorometroOpen(true)
  }

  // Llorómetro → "Soltar a la lluvia"
  const handleReleaseLloro = (level: number) => {
    const text = currentDraftText.trim()
    if (text) {
      const item = saveDrop(text, level)
      setDrops((prev) => [item, ...prev])
    }
    setIsLlorometroOpen(false)
    setCurrentDraftText('')
  }

  const goHome = () => {
    setIsLlorometroOpen(false)
    setDirection(-1)
    setCurrentScreen('home')
  }

  const handleNewChat = () => {
    startNewChat()
    setDirection(currentScreen === 'chat' ? -1 : 1)
    setCurrentScreen('home')
  }

  const handleSelectSession = (sessionId: string) => {
    selectSession(sessionId)
    setDirection(1)
    setCurrentScreen('chat')
  }

  const [sevenDaysAgo] = useState(() => Date.now() - 7 * 86_400_000)

  const weeklyMessages = useMemo(() => {
    return sessions
      .flatMap((s) => s.messages)
      .filter((m) => m.role === 'user' && m.timestamp >= sevenDaysAgo)
      .map((m) => m.text)
  }, [sessions, sevenDaysAgo])

  return (
    <div className="max-w-md mx-auto min-h-[100dvh] h-[100dvh] bg-slate-50 dark:bg-[#0E131F] text-slate-900 dark:text-white relative overflow-hidden font-['Lato'] select-none transition-colors duration-200">
      {/* Indicador Visual de Paginación superior (Dots) - solo visible en vistas con navegación horizontal */}
      {currentScreen !== 'chat' && (
        <nav
          aria-label="Paginación horizontal"
          className="fixed top-4 top-[max(1rem,env(safe-area-inset-top))] left-1/2 -translate-x-1/2 z-50 flex items-center gap-1.5 pointer-events-auto"
        >
          {DOTS.map((dot, idx) => {
            const isActive = getActiveDotIndex(currentScreen) === idx
            return (
              <button
                key={dot.key}
                type="button"
                onClick={() => navigateTo(dot.key)}
                aria-label={`Ir a ${dot.label}`}
                aria-current={isActive ? 'page' : undefined}
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#4EA8DE] ${isActive ? 'w-3 bg-[#4EA8DE]' : 'w-1.5 bg-slate-400/40 dark:bg-[#8E9CAE]/40 hover:bg-slate-500 dark:hover:bg-[#8E9CAE]/70'
                  }`}
              />
            )
          })}
        </nav>
      )}

      {/* Orquestador de Gestos y Animaciones de Transición */}
      <AnimatePresence initial={false} custom={direction}>
        {currentScreen === 'history' && (
          <motion.div
            key="history"
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={pageTransition}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            style={{ touchAction: 'pan-y' }}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <ChatHistoryView
              sessions={sessions}
              onSelectSession={handleSelectSession}
              onNewChat={handleNewChat}
              onDeleteSession={deleteSession}
              onRenameSession={renameSession}
            />
          </motion.div>
        )}

        {currentScreen === 'home' && (
          <motion.div
            key="home"
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={pageTransition}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            style={{ touchAction: 'pan-y' }}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <HomeView onSubmitDraft={handleSubmitDraft} />
          </motion.div>
        )}

        {currentScreen === 'chat' && (
          <motion.div
            key="chat"
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={pageTransition}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            style={{ touchAction: 'pan-y' }}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <ChatView
              messages={activeSession?.messages ?? []}
              onBack={goHome}
              onNewChat={handleNewChat}
              onSendMessage={handleSendMessage}
              isWaitingReply={isWaitingReply}
            />
          </motion.div>
        )}

        {currentScreen === 'profile' && (
          <motion.div
            key="profile"
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={pageTransition}
            drag="x"
            dragDirectionLock
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            style={{ touchAction: 'pan-y' }}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <ProfileView
              username={profile.name}
              bio={profile.bio}
              acidityLevel={profile.acidityLevel}
              stats={stats}
              weeklyMessages={weeklyMessages}
              onSaveUsername={(name) => updateProfile({ name })}
              onSaveProfile={(name, bio) => updateProfile({ name, bio })}
              onAcidityChange={(acidityLevel) => updateProfile({ acidityLevel })}
              currentTheme={theme}
              onThemeChange={setTheme}
              alarmTime={alarm.time}
              onAlarmTimeChange={setAlarmTime}
              isAlarmEnabled={alarm.enabled}
              onToggleAlarm={(enabled) => {
                void setAlarmEnabled(enabled)
              }}
              onClearHistory={() => {
                if (window.confirm('¿Borrar todo tu historial de penas?')) {
                  clearAllSessions()
                  clearStats()
                }
              }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      <ThinkingState isVisible={isThinking} />

      <DiagnosticModal
        isOpen={isDiagnosticOpen}
        diagnosisText={activeDiagnosis}
        onAcceptDestiny={handleAcceptDestiny}
        onShareDrama={handleShareDrama}
        onClose={() => setIsDiagnosticOpen(false)}
      />

      <LlorometroTopSheet
        isOpen={isLlorometroOpen}
        onClose={() => setIsLlorometroOpen(false)}
        onRelease={handleReleaseLloro}
      />

      <AnimatePresence>
        {isLocked && (
          <PinLockScreen mode="unlock" onUnlock={() => setIsLocked(false)} />
        )}
      </AnimatePresence>
    </div>
  )
}

export default App
