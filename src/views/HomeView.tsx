import React, { useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { AmbientWeather } from '../components/AmbientWeather'
import { Gotita, type GotitaMood } from '../components/Gotita'
import { LloroInput } from '../components/LloroInput'
import { QuickStartChips } from '../components/QuickStartChips'
import { getContextualSubtitle, pickRandomChips } from '../utils/homeContext'

interface HomeViewProps {
  /** Se llama con el texto que el usuario quiere desahogar (escrito o dictado). */
  onSubmitDraft: (text: string) => void
}

const POKE_PHRASES = [
  'Che, espacio personal',
  '¿Qué tocás?',
  'Escribí abajo, no me aprietes',
  'No soy un botón, maestro',
]

function detectShouting(text: string): boolean {
  const trimmed = text.trim()
  if (trimmed.length <= 6) return false
  const letters = trimmed.match(/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/g)
  if (!letters || letters.length === 0) return false
  const upperCount = letters.filter((ch) => ch === ch.toUpperCase() && ch !== ch.toLowerCase()).length
  return upperCount / letters.length > 0.7
}

export const HomeView: React.FC<HomeViewProps> = ({ onSubmitDraft }) => {
  const [inputText, setInputText] = useState('')
  const [subtitle] = useState(() => getContextualSubtitle())
  const [chips] = useState(() => pickRandomChips(4))
  const [isInputFocused, setIsInputFocused] = useState(false)
  const [pointerEye, setPointerEye] = useState({ x: 0, y: 0 })
  const [pokeBubble, setPokeBubble] = useState<string | null>(null)
  const [isAngryEasterEgg, setIsAngryEasterEgg] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)

  const containerRef = useRef<HTMLDivElement>(null)
  const pokeTimesRef = useRef<number[]>([])
  const bubbleTimerRef = useRef<number | null>(null)
  const angryTimerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current)
      if (angryTimerRef.current) window.clearTimeout(angryTimerRef.current)
    }
  }, [])

  const isShouting = useMemo(() => detectShouting(inputText), [inputText])

  const eyeOffset = useMemo(() => {
    if (isInputFocused || inputText.length > 0) {
      const progressX = Math.min(3, -3 + (inputText.length / 25) * 6)
      return { x: progressX, y: 3 }
    }
    return pointerEye
  }, [isInputFocused, inputText.length, pointerEye])

  const mood: GotitaMood = isAngryEasterEgg
    ? 'angry'
    : isShouting
      ? 'shocked'
      : 'neutral'

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || isInputFocused || inputText.length > 0) return
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect) return
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height * 0.45
    const dx = Math.max(-3, Math.min(3, ((e.clientX - centerX) / (rect.width / 2)) * 3))
    const dy = Math.max(-3, Math.min(3, ((e.clientY - centerY) / (rect.height / 2)) * 3))
    setPointerEye({ x: dx, y: dy })
  }

  const handlePoke = () => {
    const now = Date.now()
    const recent = pokeTimesRef.current.filter((t) => now - t < 4000)
    recent.push(now)
    pokeTimesRef.current = recent

    if (bubbleTimerRef.current) window.clearTimeout(bubbleTimerRef.current)
    if (angryTimerRef.current) window.clearTimeout(angryTimerRef.current)

    if (recent.length >= 5) {
      pokeTimesRef.current = []
      setShakeKey((k) => k + 1)
      setIsAngryEasterEgg(true)
      setPokeBubble('Basta, ya me colmaste la paciencia. Contame tu drama y dejame en paz.')
      angryTimerRef.current = window.setTimeout(() => {
        setIsAngryEasterEgg(false)
        setPokeBubble(null)
      }, 3000)
      return
    }

    const candidates = POKE_PHRASES.filter((p) => p !== pokeBubble)
    const nextPhrase = candidates[Math.floor(Math.random() * candidates.length)] ?? POKE_PHRASES[0]
    setPokeBubble(nextPhrase)
    bubbleTimerRef.current = window.setTimeout(() => {
      setPokeBubble(null)
    }, 2200)
  }

  const handleSendMessage = () => {
    const text = inputText.trim()
    if (!text) return
    onSubmitDraft(text)
    setInputText('')
  }

  return (
    <div
      ref={containerRef}
      role="main"
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setPointerEye({ x: 0, y: 0 })}
      className="relative h-full w-full min-h-[100dvh] bg-slate-50 dark:bg-[#0E131F] text-slate-900 dark:text-white flex flex-col justify-between selection:bg-[#4EA8DE]/30 select-none overflow-hidden transition-colors duration-200"
    >
      <AmbientWeather dramaScore={0} />
      <div className="relative z-10 w-full max-w-md mx-auto h-full min-h-[100dvh] flex flex-col justify-between pt-12 pb-28 px-6">
        {/* Header de la aplicación */}
        <header className="text-center pt-2 select-none">
          <h1 className="font-['Quicksand',sans-serif] font-bold text-3xl sm:text-4xl text-slate-900 dark:text-white tracking-wide">
            La Llorería
          </h1>
          <motion.p
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            data-testid="home-subtitle"
            className="font-['Lato',sans-serif] text-base sm:text-lg text-slate-500 dark:text-[#8E9CAE] mt-2 font-normal px-2"
          >
            {subtitle}
          </motion.p>
        </header>

        {/* Sección Central con Mascota Gotita Viva */}
        <section
          className="relative flex-1 flex items-center justify-center py-6 select-none"
          aria-label="Mascota Gotita"
          onPointerDownCapture={(e) => e.stopPropagation()}
        >
          <div className="relative flex flex-col items-center">
            <AnimatePresence>
              {pokeBubble && (
                <motion.div
                  key={pokeBubble}
                  role="status"
                  initial={{ opacity: 0, y: 8, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.92 }}
                  transition={{ duration: 0.2 }}
                  className="mb-3 max-w-[240px] rounded-2xl bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/10 px-4 py-2.5 text-center font-['Quicksand',sans-serif] text-xs font-semibold text-slate-800 dark:text-white shadow-lg"
                >
                  {pokeBubble}
                </motion.div>
              )}
            </AnimatePresence>

            <div className="drop-shadow-[0_10px_25px_rgba(78,168,222,0.15)]">
              <Gotita
                size={210}
                mood={mood}
                eyeOffset={eyeOffset}
                breathe={true}
                interactive={true}
                onPoke={handlePoke}
                shakeKey={shakeKey}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Footer con píldoras rápidas y campo de texto anclados al fondo absoluto */}
      <footer
        className="absolute bottom-0 inset-x-0 w-full max-w-md mx-auto px-6 pb-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] z-20"
        onPointerDownCapture={(e) => e.stopPropagation()}
      >
        <QuickStartChips
          chips={chips}
          visible={!isInputFocused && inputText.trim().length === 0}
          onSelectChip={(chip) => onSubmitDraft(chip.prompt)}
        />
        <LloroInput
          value={inputText}
          onChange={setInputText}
          onSubmit={handleSendMessage}
          onFocusChange={setIsInputFocused}
          isAngryBorder={isShouting}
          placeholder="¿Qué pasó hoy?"
        />
      </footer>
    </div>
  )
}

export default HomeView
