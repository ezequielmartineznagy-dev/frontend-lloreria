import React, { useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import type { QuickStartChip } from '../utils/homeContext'
import { playSendDrop, vibrateSafely } from '../utils/sound'

interface QuickStartChipsProps {
  chips: QuickStartChip[]
  visible: boolean
  onSelectChip: (chip: QuickStartChip) => void
}

const containerVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      staggerChildren: 0.06,
    },
  },
  exit: {
    opacity: 0,
    y: 10,
    scale: 0.96,
    transition: { duration: 0.18 },
  },
}

const chipVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
}

const CAROUSEL_MASK_STYLE: React.CSSProperties = {
  WebkitMaskImage:
    'linear-gradient(to right, transparent 0%, black 12px, black calc(100% - 24px), transparent 100%)',
  maskImage:
    'linear-gradient(to right, transparent 0%, black 12px, black calc(100% - 24px), transparent 100%)',
}

export const QuickStartChips: React.FC<QuickStartChipsProps> = ({
  chips,
  visible,
  onSelectChip,
}) => {
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const dragStateRef = useRef({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  })

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || !scrollRef.current) return
    dragStateRef.current = {
      isDown: true,
      startX: e.clientX,
      scrollLeft: scrollRef.current.scrollLeft,
      moved: false,
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const state = dragStateRef.current
    if (!state.isDown || !scrollRef.current) return
    const dx = e.clientX - state.startX
    if (Math.abs(dx) > 5) {
      state.moved = true
    }
    if (state.moved) {
      scrollRef.current.scrollLeft = state.scrollLeft - dx
    }
  }

  const stopDragging = () => {
    dragStateRef.current.isDown = false
  }

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          ref={scrollRef}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onPointerDown={(e) => e.stopPropagation()}
          onPointerDownCapture={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onTouchMove={(e) => e.stopPropagation()}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={stopDragging}
          onMouseLeave={stopDragging}
          onWheel={(e) => {
            if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
              e.currentTarget.scrollLeft += e.deltaY
            }
          }}
          style={CAROUSEL_MASK_STYLE}
          className="mb-3 w-full min-w-0 overflow-x-auto flex flex-nowrap items-center gap-2 px-4 py-2 touch-pan-x cursor-grab active:cursor-grabbing [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] after:content-[''] after:w-4 after:shrink-0"
          role="group"
          aria-label="Disparadores rápidos de desahogo"
        >
          {chips.map((chip) => (
            <motion.button
              key={chip.id}
              type="button"
              variants={chipVariants}
              whileTap={{ scale: 0.92 }}
              onClick={(e) => {
                if (dragStateRef.current.moved) {
                  e.preventDefault()
                  dragStateRef.current.moved = false
                  return
                }
                playSendDrop()
                vibrateSafely(12)
                onSelectChip(chip)
              }}
              className="shrink-0 whitespace-nowrap bg-white/75 dark:bg-[#161F33]/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[#4EA8DE]/60 text-xs font-medium px-3.5 py-2 rounded-full shadow-sm cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
            >
              {chip.label}
            </motion.button>
          ))}
        </motion.div>
      )}
    </AnimatePresence>
  )
}

export default QuickStartChips
