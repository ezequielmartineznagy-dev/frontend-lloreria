import React from 'react'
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

export const QuickStartChips: React.FC<QuickStartChipsProps> = ({
  chips,
  visible,
  onSelectChip,
}) => {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          exit="exit"
          onPointerDownCapture={(e) => e.stopPropagation()}
          className="mb-3 flex gap-2 overflow-x-auto no-scrollbar px-4 -mx-4"
          role="group"
          aria-label="Disparadores rápidos de desahogo"
        >
          {chips.map((chip) => (
            <motion.button
              key={chip.id}
              type="button"
              variants={chipVariants}
              whileTap={{ scale: 0.92 }}
              onClick={() => {
                playSendDrop()
                vibrateSafely(12)
                onSelectChip(chip)
              }}
              className="bg-white/75 dark:bg-[#161F33]/75 backdrop-blur-md border border-slate-200/80 dark:border-white/10 text-slate-700 dark:text-slate-200 hover:border-[#4EA8DE]/60 text-xs font-medium px-3.5 py-2 rounded-full whitespace-nowrap shadow-sm cursor-pointer transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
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
