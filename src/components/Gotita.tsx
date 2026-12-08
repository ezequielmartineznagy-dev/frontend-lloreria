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
      pupilX.set(Math.max(-3.5, Math.min(3.5, eyeOffset.x)))
      pupilY.set(Math.max(-3.5, Math.min(3.5, eyeOffset.y)))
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
      className={`relative inline-flex items-center justify-center select-none ${
        interactive || onPoke ? 'cursor-pointer' : ''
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
            ? { scale: [1, 1.07, 1] }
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
        <svg viewBox="0 0 120 146" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="gotita-body-grad" x1="0%" y1="0%" x2="10%" y2="100%">
              <stop offset="0%" stopColor="#65C3F3" />
              <stop offset="100%" stopColor="#3B9AD1" />
            </linearGradient>
          </defs>

          {/* Silueta de gota */}
          <path
            d="M60 6 C60 6 12 64 12 96 C12 122.5 33.5 140 60 140 C86.5 140 108 122.5 108 96 C108 64 60 6 60 6 Z"
            fill="url(#gotita-body-grad)"
          />

          {/* Reflejo sutil */}
          <path
            d="M38 64 C30 76 28 88 30 98"
            fill="none"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="4"
            strokeLinecap="round"
          />

          {/* Ojos */}
          <g>
            <ellipse
              cx="45"
              cy="82"
              rx="8.5"
              ry={mood === 'shocked' ? 9.5 : 7}
              fill="#FFFFFF"
            />
            <ellipse
              cx="75"
              cy="82"
              rx="8.5"
              ry={mood === 'shocked' ? 9.5 : 7}
              fill="#FFFFFF"
            />

            {/* Pupilas animadas con useSpring */}
            {mood === 'thinking' ? (
              <motion.g
                animate={{ x: [-2.5, 2.5, -2.5], y: [-1, -1.5, -1] }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              >
                <circle cx="45" cy="83" r={4} fill="#0E131F" />
                <circle cx="75" cy="83" r={4} fill="#0E131F" />
              </motion.g>
            ) : (
              <motion.g style={{ x: pupilX, y: pupilY }}>
                <circle
                  cx="45"
                  cy="83"
                  r={mood === 'shocked' ? 3.2 : 4}
                  fill="#0E131F"
                />
                <circle
                  cx="75"
                  cy="83"
                  r={mood === 'shocked' ? 3.2 : 4}
                  fill="#0E131F"
                />
              </motion.g>
            )}

            {/* Párpados superiores según estado de ánimo */}
            {mood !== 'shocked' && (
              <>
                <path
                  d={
                    mood === 'bored'
                      ? 'M35 79 Q45 81 55 79 L55 72 L35 72 Z'
                      : mood === 'smirk'
                        ? 'M35 78 Q45 77 55 78 L55 72 L35 72 Z'
                        : mood === 'angry'
                          ? 'M35 76 L55 80 L55 71 L35 71 Z'
                          : 'M35 78.5 Q45 79.5 55 78.5 L55 72 L35 72 Z'
                  }
                  fill="#47ACE1"
                />
                <path
                  d={
                    mood === 'bored'
                      ? 'M65 79 Q75 81 85 79 L85 72 L65 72 Z'
                      : mood === 'smirk'
                        ? 'M65 76 Q75 73 85 76 L85 71 L65 71 Z'
                        : mood === 'angry'
                          ? 'M65 80 L85 76 L85 71 L65 71 Z'
                          : 'M65 78.5 Q75 79.5 85 78.5 L85 72 L65 72 Z'
                  }
                  fill="#47ACE1"
                />
              </>
            )}

            {/* Cejas expresivas */}
            {mood === 'smirk' && (
              <path
                d="M67 70 Q75 66 83 70"
                fill="none"
                stroke="#0E131F"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            )}
            {mood === 'angry' && (
              <>
                <path
                  d="M36 72 L53 77"
                  fill="none"
                  stroke="#0E131F"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
                <path
                  d="M84 72 L67 77"
                  fill="none"
                  stroke="#0E131F"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                />
              </>
            )}
            {mood === 'shocked' && (
              <>
                <path
                  d="M37 68 Q45 63 53 68"
                  fill="none"
                  stroke="#0E131F"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
                <path
                  d="M67 68 Q75 63 83 68"
                  fill="none"
                  stroke="#0E131F"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                />
              </>
            )}
          </g>

          {/* Boca */}
          {mood === 'shocked' ? (
            <ellipse cx="60" cy="105" rx="5.5" ry="7" fill="#0E131F" />
          ) : mood === 'angry' ? (
            <path
              d="M49 107 Q60 100 71 107"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : mood === 'smirk' ? (
            <path
              d="M50 104 Q62 108 72 100"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : mood === 'thinking' ? (
            <path
              d="M52 104 Q56 101 60 104 Q64 107 68 104"
              fill="none"
              stroke="#0E131F"
              strokeWidth="2.8"
              strokeLinecap="round"
            />
          ) : mood === 'bored' ? (
            <path
              d="M50 105 L70 105"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ) : (
            <path
              d="M50 105 L70 102"
              fill="none"
              stroke="#0E131F"
              strokeWidth="3"
              strokeLinecap="round"
            />
          )}
        </svg>
      </motion.div>
    </motion.div>
  )
}

export default Gotita
