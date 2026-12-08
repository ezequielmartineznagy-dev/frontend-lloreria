import React, { useEffect, useState } from 'react'
import { motion, useSpring } from 'framer-motion'
import { playPokePop, vibrateSafely } from '../utils/sound'

export type GotitaMood = 'neutral' | 'bored' | 'smirk' | 'shocked' | 'thinking' | 'angry'

interface GotitaProps {
  size?: number
  className?: string
  mood?: GotitaMood
  eyeOffset?: { x: number; y: number }
  breathe?: boolean
  interactive?: boolean
  onPoke?: () => void
  shakeKey?: number
}

const MOOD_LABELS: Record<GotitaMood, string> = {
  neutral: 'Gotita desganada e indiferente, mascota de La Llorería',
  bored: 'Gotita aburrida por tu drama menor',
  smirk: 'Gotita con media sonrisa irónica',
  shocked: 'Gotita sorprendida por el nivel de drama',
  thinking: 'Gotita pensando una respuesta ácida',
  angry: 'Gotita molesta porque la tocaste demasiado',
}

export const Gotita: React.FC<GotitaProps> = ({
  size = 200,
  className = '',
  mood = 'neutral',
  eyeOffset,
  breathe = false,
  interactive = false,
  onPoke,
  shakeKey = 0,
}) => {
  const width = size * 0.875
  const height = (width * 332) / 273

  const [squishKey, setSquishKey] = useState(0)

  const pupilX = useSpring(0, { stiffness: 260, damping: 20 })
  const pupilY = useSpring(0, { stiffness: 260, damping: 20 })

  useEffect(() => {
    if (mood === 'thinking') return
    if (eyeOffset) {
      pupilX.set(Math.max(-3.2, Math.min(3.2, eyeOffset.x)))
      pupilY.set(Math.max(-3.2, Math.min(3.2, eyeOffset.y)))
    } else if (mood === 'bored') {
      pupilX.set(1)
      pupilY.set(1)
    } else {
      pupilX.set(0)
      pupilY.set(0)
    }
  }, [eyeOffset, mood, pupilX, pupilY])

  const handleTap = () => {
    if (!interactive && !onPoke) return
    setSquishKey((k) => k + 1)
    playPokePop()
    vibrateSafely(15)
    onPoke?.()
  }

  return (
    <motion.div
      className={`relative inline-flex items-center justify-center select-none ${interactive || onPoke ? 'cursor-pointer' : ''
        } ${className}`}
      style={{ width, height }}
      role={interactive || onPoke ? 'button' : 'img'}
      tabIndex={interactive || onPoke ? 0 : undefined}
      aria-label={MOOD_LABELS[mood]}
      data-mood={mood}
      onClick={handleTap}
      onKeyDown={(e) => {
        if ((interactive || onPoke) && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault()
          handleTap()
        }
      }}
      animate={
        breathe
          ? {
            y: [0, -6, 0],
            scaleY: [1, 1.03, 1],
            scaleX: [1, 0.98, 1],
          }
          : mood === 'shocked'
            ? { scale: [1, 1.06, 1] }
            : mood === 'thinking'
              ? { rotate: [0, -2, 2, 0] }
              : { scale: 1, rotate: 0 }
      }
      transition={
        breathe
          ? { duration: 4, ease: 'easeInOut', repeat: Infinity }
          : mood === 'thinking'
            ? { duration: 1.8, repeat: Infinity, ease: 'easeInOut' }
            : { duration: 0.35, ease: 'easeOut' }
      }
    >
      {/* Capa interna para squish líquido al tocar y sacudida al enojarse */}
      <motion.div
        key={`${squishKey}-${shakeKey}`}
        className="w-full h-full"
        animate={
          shakeKey > 0
            ? { x: [-4, 4, -4, 4, 0] }
            : squishKey > 0
              ? { scaleX: [1, 1.18, 0.92, 1], scaleY: [1, 0.84, 1.08, 1] }
              : undefined
        }
        transition={{ duration: 0.4, ease: 'easeOut' }}
      >
        {/* Diseño original de La Gotita (#4EA8DE, silueta regordeta, ojos grandes semicerrados con párpado recto y boca inclinada) */}
        <svg viewBox="0 0 120 146" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <radialGradient id="gotita-orig-grad" cx="42%" cy="38%" r="65%">
              <stop offset="0%" stopColor="#5BB8EC" />
              <stop offset="70%" stopColor="#4EA8DE" />
              <stop offset="100%" stopColor="#3E96CC" />
            </radialGradient>
            <clipPath id="gotita-left-eye">
              <ellipse cx="45" cy="79" rx="11.5" ry={mood === 'shocked' ? 10.5 : 8.5} />
            </clipPath>
            <clipPath id="gotita-right-eye">
              <ellipse cx="75" cy="79" rx="11.5" ry={mood === 'shocked' ? 10.5 : 8.5} />
            </clipPath>
          </defs>

          {/* Silueta original de La Gotita */}
          <path
            d="M60 8 C54 19 14 68 14 96 C14 125 34.5 140 60 140 C85.5 140 106 125 106 96 C106 68 66 19 60 8 Z"
            fill="url(#gotita-orig-grad)"
          />

          {/* Brillo suave en el cuerpo */}
          <ellipse
            cx="44"
            cy="56"
            rx="7"
            ry="15"
            transform="rotate(24 44 56)"
            fill="rgba(255,255,255,0.14)"
          />

          {/* Ojos blancos grandes característicos */}
          <g>
            <ellipse
              cx="45"
              cy="79"
              rx="11.5"
              ry={mood === 'shocked' ? 10.5 : 8.5}
              fill="#FFFFFF"
            />
            <ellipse
              cx="75"
              cy="79"
              rx="11.5"
              ry={mood === 'shocked' ? 10.5 : 8.5}
              fill="#FFFFFF"
            />

            {/* Pupilas oscuras animadas con useSpring */}
            {mood === 'thinking' ? (
              <motion.g
                animate={{ x: [-2.8, 2.8, -2.8], y: [-1, -1.5, -1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <circle cx="46" cy="79.5" r="4.5" fill="#0E131F" />
                <circle cx="74" cy="79.5" r="4.5" fill="#0E131F" />
              </motion.g>
            ) : (
              <motion.g style={{ x: pupilX, y: pupilY }}>
                <circle
                  cx="46"
                  cy="79.5"
                  r={mood === 'shocked' ? 3.5 : 4.5}
                  fill="#0E131F"
                />
                <circle
                  cx="74"
                  cy="79.5"
                  r={mood === 'shocked' ? 3.5 : 4.5}
                  fill="#0E131F"
                />
              </motion.g>
            )}

            {/* Párpado superior recto característico (expresión cansada/desganada) */}
            {mood !== 'shocked' && (
              <>
                <g clipPath="url(#gotita-left-eye)">
                  <path
                    d={
                      mood === 'bored'
                        ? 'M30 66 L60 66 L60 77.5 L30 77.5 Z'
                        : mood === 'angry'
                          ? 'M30 66 L60 66 L60 79.5 L30 74 Z'
                          : 'M30 66 L60 66 L60 76.2 L30 76.2 Z'
                    }
                    fill="#4EA8DE"
                  />
                </g>
                <g clipPath="url(#gotita-right-eye)">
                  <path
                    d={
                      mood === 'bored'
                        ? 'M60 66 L90 66 L90 77.5 L60 77.5 Z'
                        : mood === 'smirk'
                          ? 'M60 66 L90 66 L90 74.2 L60 74.2 Z'
                          : mood === 'angry'
                            ? 'M60 66 L90 66 L90 74 L60 79.5 Z'
                            : 'M60 66 L90 66 L90 76.2 L60 76.2 Z'
                    }
                    fill="#4EA8DE"
                  />
                </g>
              </>
            )}

            {/* Cejas mínimas solo en variaciones extremas */}
            {mood === 'angry' && (
              <>
                <path
                  d="M36 72 L53 77"
                  fill="none"
                  stroke="#0E131F"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
                <path
                  d="M84 72 L67 77"
                  fill="none"
                  stroke="#0E131F"
                  strokeWidth="2.6"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>

          {/* Boca recta levemente inclinada característica */}
          {mood === 'shocked' ? (
            <ellipse cx="60" cy="103" rx="5" ry="6.5" fill="#0E131F" />
          ) : mood === 'angry' ? (
            <path
              d="M49 104 Q60 98 71 104"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          ) : mood === 'smirk' ? (
            <path
              d="M49 102 Q61 104 72 98"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          ) : mood === 'thinking' ? (
            <path
              d="M51 101 Q56 99 60 101 Q64 103 69 101"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : mood === 'bored' ? (
            <path
              d="M49 101 L71 101"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M48 102.5 L72 99"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3.4"
              strokeLinecap="round"
            />
          )}
        </svg>
      </motion.div>
    </motion.div>
  )
}

export default Gotita
