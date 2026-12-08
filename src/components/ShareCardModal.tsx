import React, { useEffect, useId, useState } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import * as Switch from '@radix-ui/react-switch'
import { Download, Share2, X } from 'lucide-react'
import { Gotita, type GotitaMood } from './Gotita'

interface ShareCardModalProps {
  isOpen: boolean
  onClose: () => void
  botText: string
  userText?: string
  dramaScore?: number
}

function moodForScore(score?: number): GotitaMood {
  if (typeof score !== 'number' || !Number.isFinite(score)) return 'smirk'
  if (score <= 3) return 'bored'
  if (score <= 7) return 'smirk'
  return 'shocked'
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/)
  const lines: string[] = []
  let current = ''

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate
    } else {
      if (current) lines.push(current)
      current = word
      if (lines.length === maxLines - 1) break
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current)
  }

  if (lines.length === maxLines) {
    const last = lines[maxLines - 1]
    if (words.join(' ').length > lines.join(' ').length) {
      lines[maxLines - 1] = `${last.slice(0, Math.max(0, last.length - 3))}...`
    }
  }

  return lines
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

async function renderShareCardToBlob(options: {
  botText: string
  userText?: string
  hideUserMessage: boolean
  dramaScore: number
  isDark: boolean
}): Promise<Blob | null> {
  const WIDTH = 1080
  const HEIGHT = 1350
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) return null

  const { botText, userText, hideUserMessage, dramaScore, isDark } = options

  // Fondo principal 4:5
  ctx.fillStyle = isDark ? '#0E131F' : '#F8FAFC'
  ctx.fillRect(0, 0, WIDTH, HEIGHT)

  // Tarjeta interna
  const pad = 64
  const cardX = pad
  const cardY = pad
  const cardW = WIDTH - pad * 2
  const cardH = HEIGHT - pad * 2

  drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 56)
  ctx.fillStyle = isDark ? '#161F33' : '#FFFFFF'
  ctx.fill()
  ctx.lineWidth = 3
  ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : '#E2E8F0'
  ctx.stroke()

  // Ícono de gota vectorial en el header
  const dropX = cardX + 90
  const dropY = cardY + 72
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(dropX, dropY)
  ctx.bezierCurveTo(dropX, dropY, dropX - 30, dropY + 36, dropX - 30, dropY + 56)
  ctx.bezierCurveTo(dropX - 30, dropY + 73, dropX - 16, dropY + 84, dropX, dropY + 84)
  ctx.bezierCurveTo(dropX + 16, dropY + 84, dropX + 30, dropY + 73, dropX + 30, dropY + 56)
  ctx.bezierCurveTo(dropX + 30, dropY + 36, dropX, dropY, dropX, dropY)
  ctx.fillStyle = '#4EA8DE'
  ctx.fill()
  // Ojos de la gota
  ctx.fillStyle = '#FFFFFF'
  ctx.beginPath()
  ctx.arc(dropX - 10, dropY + 50, 5, 0, Math.PI * 2)
  ctx.arc(dropX + 10, dropY + 50, 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#0E131F'
  ctx.beginPath()
  ctx.arc(dropX - 10, dropY + 51, 2.5, 0, Math.PI * 2)
  ctx.arc(dropX + 10, dropY + 51, 2.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Título "La Llorería"
  ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A'
  ctx.font = 'bold 44px Quicksand, sans-serif'
  ctx.fillText('La Llorería', cardX + 144, cardY + 128)

  // Badge de Drama Score
  const badgeText = `Drama: ${dramaScore.toFixed(1)} / 10`
  ctx.font = 'bold 28px Lato, sans-serif'
  const badgeW = ctx.measureText(badgeText).width + 48
  const badgeX = cardX + cardW - 60 - badgeW
  const badgeY = cardY + 86
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, 56, 28)
  ctx.fillStyle = 'rgba(78, 168, 222, 0.16)'
  ctx.fill()
  ctx.fillStyle = '#4EA8DE'
  ctx.fillText(badgeText, badgeX + 24, badgeY + 38)

  let cursorY = cardY + 230

  // Mensaje del usuario (opcional según toggle)
  if (!hideUserMessage && userText?.trim()) {
    ctx.font = '32px Lato, sans-serif'
    const userLines = wrapText(ctx, `“${userText}”`, cardW - 180, 4)
    const boxH = userLines.length * 44 + 56
    drawRoundedRect(ctx, cardX + 60, cursorY, cardW - 120, boxH, 28)
    ctx.fillStyle = isDark ? '#20293A' : '#F1F5F9'
    ctx.fill()

    ctx.fillStyle = isDark ? '#CBD5E1' : '#475569'
    userLines.forEach((line, idx) => {
      ctx.fillText(line, cardX + 92, cursorY + 56 + idx * 44)
    })
    cursorY += boxH + 54
  } else {
    cursorY += 40
  }

  // Etiqueta La Gotita
  ctx.fillStyle = '#4EA8DE'
  ctx.font = 'bold 26px Lato, sans-serif'
  ctx.fillText('LA GOTITA RESPONDIÓ:', cardX + 64, cursorY)
  cursorY += 54

  // Respuesta destacada de La Gotita
  ctx.fillStyle = isDark ? '#FFFFFF' : '#0F172A'
  ctx.font = '600 48px Quicksand, sans-serif'
  const replyLines = wrapText(ctx, botText, cardW - 128, 8)
  replyLines.forEach((line, idx) => {
    ctx.fillText(line, cardX + 64, cursorY + idx * 66)
  })

  // Footer
  ctx.fillStyle = isDark ? 'rgba(142, 156, 174, 0.7)' : '#94A3B8'
  ctx.font = 'bold 26px Lato, sans-serif'
  ctx.fillText('Recibo de Lloro • La Llorería', cardX + 64, cardY + cardH - 56)

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png')
  })
}

export const ShareCardModal: React.FC<ShareCardModalProps> = ({
  isOpen,
  onClose,
  botText,
  userText,
  dramaScore = 5,
}) => {
  const [hideUserMessage, setHideUserMessage] = useState(false)
  const [isExporting, setIsExporting] = useState(false)
  const titleId = useId()
  const switchId = useId()

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onClose()
      }
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  const generateBlob = () => {
    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
    return renderShareCardToBlob({
      botText,
      userText,
      hideUserMessage,
      dramaScore,
      isDark,
    })
  }

  const handleDownload = async () => {
    if (isExporting) return
    setIsExporting(true)
    try {
      const blob = await generateBlob()
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'lloreria-drama.png'
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } finally {
      setIsExporting(false)
    }
  }

  const handleNativeShare = async () => {
    if (isExporting || !canNativeShare) return
    setIsExporting(true)
    try {
      const blob = await generateBlob()
      if (!blob) return
      const file = new File([blob], 'lloreria-drama.png', { type: 'image/png' })
      if (!navigator.canShare || navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: 'Recibo de Lloro — La Llorería',
        })
      }
    } catch (error) {
      if ((error as Error)?.name !== 'AbortError') {
        console.error('[ShareCardModal] Error al compartir:', error)
      }
    } finally {
      setIsExporting(false)
    }
  }

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center p-5 bg-slate-900/60 dark:bg-[#0E131F]/75 backdrop-blur-md"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            className="w-full max-w-sm bg-white dark:bg-[#161F33] text-slate-900 dark:text-white rounded-[32px] p-5 border border-slate-200 dark:border-white/5 shadow-2xl shadow-slate-900/20 dark:shadow-black/60 will-change-transform select-none max-h-[92dvh] overflow-y-auto no-scrollbar"
            initial={{ opacity: 0, scale: 0.93, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            onPointerDownCapture={(e) => e.stopPropagation()}
          >
            {/* Header del modal */}
            <div className="flex items-center justify-between mb-4">
              <h2
                id={titleId}
                className="font-['Quicksand',sans-serif] font-bold text-base text-slate-900 dark:text-white"
              >
                Recibo de Lloro
              </h2>
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar tarjeta compartible"
                className="p-1.5 rounded-full text-slate-400 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            {/* Vista previa 4:5 */}
            <div className="aspect-[4/5] w-full rounded-3xl bg-slate-50 dark:bg-[#0E131F] border border-slate-200 dark:border-white/5 p-5 flex flex-col justify-between shadow-inner overflow-hidden">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-2">
                  <Gotita size={28} mood={moodForScore(dramaScore)} />
                  <span className="font-['Quicksand',sans-serif] font-bold text-sm text-slate-900 dark:text-white">
                    La Llorería
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#4EA8DE]/15 text-[#4EA8DE] font-['Lato',sans-serif] font-bold text-[11px]">
                  Drama: {dramaScore.toFixed(1)} / 10
                </span>
              </div>

              <div className="my-auto py-3 space-y-3">
                {!hideUserMessage && userText && (
                  <p className="rounded-2xl bg-slate-200/70 dark:bg-[#20293A] px-3.5 py-2.5 font-['Lato',sans-serif] text-xs text-slate-600 dark:text-slate-300 italic line-clamp-3">
                    &ldquo;{userText}&rdquo;
                  </p>
                )}

                <div>
                  <p className="font-['Lato',sans-serif] font-bold text-[10px] uppercase tracking-widest text-[#4EA8DE] mb-1.5">
                    La Gotita respondió:
                  </p>
                  <p className="font-['Quicksand',sans-serif] font-semibold text-base leading-snug text-slate-900 dark:text-white line-clamp-6">
                    {botText}
                  </p>
                </div>
              </div>

              <p className="font-['Lato',sans-serif] text-[10px] font-bold text-slate-400 dark:text-[#8E9CAE]/60">
                Recibo de Lloro • La Llorería
              </p>
            </div>

            {/* Toggle de privacidad */}
            {userText && (
              <div className="mt-4 flex items-center justify-between px-1">
                <label
                  htmlFor={switchId}
                  className="font-['Lato',sans-serif] text-xs font-medium text-slate-600 dark:text-[#8E9CAE] cursor-pointer"
                >
                  Ocultar mi mensaje
                </label>
                <Switch.Root
                  id={switchId}
                  checked={hideUserMessage}
                  onCheckedChange={setHideUserMessage}
                  className="relative inline-flex h-5 w-9 flex-shrink-0 items-center rounded-full transition-colors duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]/60 data-[state=checked]:bg-[#4EA8DE] data-[state=unchecked]:bg-slate-200 dark:data-[state=unchecked]:bg-[#0E131F]"
                >
                  <Switch.Thumb className="block h-4 w-4 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[18px]" />
                </Switch.Root>
              </div>
            )}

            {/* Botones de exportación */}
            <div className="mt-4 flex items-center gap-2.5">
              <button
                type="button"
                disabled={isExporting}
                onClick={() => {
                  void handleDownload()
                }}
                className="flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-[#4EA8DE] text-white font-['Quicksand',sans-serif] font-bold text-xs shadow-md shadow-[#4EA8DE]/20 hover:brightness-110 active:scale-[0.97] transition-all cursor-pointer disabled:opacity-50"
              >
                <Download size={15} aria-hidden="true" />
                Descargar PNG
              </button>

              {canNativeShare && (
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={() => {
                    void handleNativeShare()
                  }}
                  aria-label="Compartir en otras apps"
                  className="inline-flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-slate-100 dark:bg-[#0E131F] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-white font-['Quicksand',sans-serif] font-bold text-xs hover:border-[#4EA8DE]/50 active:scale-[0.97] transition-all cursor-pointer disabled:opacity-50"
                >
                  <Share2 size={15} aria-hidden="true" />
                  Compartir
                </button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export default ShareCardModal
