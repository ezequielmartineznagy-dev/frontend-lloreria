import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, type PanInfo } from 'framer-motion'
import { DiagnosticModal } from './components/DiagnosticModal'
import { LlorometroTopSheet } from './components/LlorometroTopSheet'
import { ThinkingState } from './components/ThinkingState'
import { getStoredDrops, saveDrop, type LloroItem } from './services/lloros'
import { generateDiagnosis, generateGotitaReply } from './services/ai'
import { useTheme } from './hooks/useTheme'
import { useUserStats } from './hooks/useUserStats'
import { ChatView, type ChatMessage } from './views/ChatView'
import { HomeView } from './views/HomeView'
// import { LluviaFeedView } from './views/LluviaFeedView' // Temporalmente oculto
import { ProfileView } from './views/ProfileView'

export type Screen = 'feed' | 'home' | 'chat' | 'profile'

// Orden espacial horizontal: Inicio / Chat (izq = 0) -> Perfil (der = 1)
const SCREEN_ORDER: Record<Screen, number> = {
  feed: 0,
  home: 0,
  chat: 0,
  profile: 1,
}

const DOTS: { key: Screen; label: string }[] = [
  { key: 'home', label: 'Inicio' },
  { key: 'profile', label: 'Perfil' },
]

const getActiveDotIndex = (screen: Screen) => (screen === 'profile' ? 1 : 0)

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

// TODO: reemplazar por la respuesta real del backend
const MOCK_REPLIES = [
  'Mmm. Qué interesante. Y yo que pensaba que mi día era malo.',
  'Seguí, seguí. No me voy a ir a ningún lado. Soy una gota.',
  'Eso suena agotador. Tomá agua, en serio.',
]

export function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('home')
  const [direction, setDirection] = useState<number>(0)
  const [isDiagnosticOpen, setIsDiagnosticOpen] = useState(false)
  const [isLlorometroOpen, setIsLlorometroOpen] = useState(false)
  const [isThinking, setIsThinking] = useState(false)
  const [activeDiagnosis, setActiveDiagnosis] = useState('')
  const [currentDraftText, setCurrentDraftText] = useState('')
  const [, setDrops] = useState<LloroItem[]>(getStoredDrops)

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [username, setUsername] = useState('Llorón Profesional')
  const { theme, setTheme } = useTheme()
  const { stats, recordLloro, clearStats } = useUserStats()
  const [alarmEnabled, setAlarmEnabled] = useState(true)

  const nextId = useRef(1)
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
      // Arrastre hacia la izquierda -> avanzar a Perfil desde Inicio
      if (currentScreen === 'home') {
        navigateTo('profile')
      }
    } else if (isSwipeRight) {
      // Arrastre hacia la derecha -> volver a Inicio desde Perfil o Chat
      if (currentScreen === 'profile' || currentScreen === 'chat') {
        navigateTo('home')
      }
    }
  }

  const pushMessage = (sender: ChatMessage['sender'], text: string) =>
    setMessages((prev) => [...prev, { id: String(nextId.current++), sender, text }])

  const handleSendMessage = async (text: string) => {
    pushMessage('user', text)
    try {
      const { reply, dramaScore } = await generateGotitaReply(text, messages)
      recordLloro(text, dramaScore)
      pushMessage('gotita', reply)
    } catch {
      recordLloro(text, 5)
      const reply = MOCK_REPLIES[replyIndex.current++ % MOCK_REPLIES.length]
      timers.current.push(window.setTimeout(() => pushMessage('gotita', reply), 600))
    }
  }

  // Home: al enviar un lloro, muestra ThinkingState mientras Gemini genera la respuesta y pasa al ChatView
  const handleSubmitDraft = async (text: string) => {
    if (isThinking) return
    setCurrentDraftText(text)
    setIsThinking(true)
    try {
      const { reply, dramaScore } = await generateDiagnosis(text)
      recordLloro(text, dramaScore)
      setActiveDiagnosis(reply)
      nextId.current = 1
      setMessages([
        { id: String(nextId.current++), sender: 'user', text },
        { id: String(nextId.current++), sender: 'gotita', text: reply },
      ])
      setDirection(1)
      setCurrentScreen('chat')
    } catch (error) {
      console.error('[Gemini] Error en handleSubmitDraft:', error)
    } finally {
      setIsThinking(false)
    }
  }

  // Diagnóstico → "Aceptar mi destino": conversación privada con Gotita
  const handleAcceptDestiny = () => {
    setIsDiagnosticOpen(false)
    nextId.current = 1
    setMessages([
      { id: String(nextId.current++), sender: 'user', text: currentDraftText },
      { id: String(nextId.current++), sender: 'gotita', text: activeDiagnosis },
    ])
    setCurrentDraftText('')
    setDirection(1)
    setCurrentScreen('chat')
  }

  // Diagnóstico → "Compartir drama": temporalmente vuelve a Inicio con Llorómetro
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
                className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer focus:outline-none focus-visible:ring-1 focus-visible:ring-[#4EA8DE] ${
                  isActive ? 'w-3 bg-[#4EA8DE]' : 'w-1.5 bg-slate-400/40 dark:bg-[#8E9CAE]/40 hover:bg-slate-500 dark:hover:bg-[#8E9CAE]/70'
                }`}
              />
            )
          })}
        </nav>
      )}

      {/* Orquestador de Gestos y Animaciones de Transición */}
      <AnimatePresence initial={false} custom={direction}>
        {/* Muro ("Lloros y Lloros") temporalmente oculto */}
        {/* {currentScreen === 'feed' && (
          <motion.div
            key="feed"
            custom={direction}
            variants={pageVariants}
            initial="enter"
            animate="center"
            exit="exit"
            transition={pageTransition}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <LluviaFeedView drops={drops} />
          </motion.div>
        )} */}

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
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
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
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <ChatView
              messages={messages}
              onBack={goHome}
              onSendMessage={handleSendMessage}
              onSubmitDraft={handleSubmitDraft}
              onVoiceRecord={() => {}}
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
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.2}
            onDragEnd={handleDragEnd}
            className="absolute inset-0 w-full h-[100dvh] overflow-hidden"
          >
            <ProfileView
              username={username}
              stats={stats}
              onSaveUsername={setUsername}
              currentTheme={theme}
              onThemeChange={setTheme}
              alarmTime="20:00 hs"
              isAlarmEnabled={alarmEnabled}
              onToggleAlarm={setAlarmEnabled}
              onClearHistory={() => {
                if (window.confirm('¿Borrar todo tu historial de penas?')) {
                  setMessages([])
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
    </div>
  )
}

export default App
