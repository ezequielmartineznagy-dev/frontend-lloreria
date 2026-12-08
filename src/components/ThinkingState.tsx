import React from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Gotita } from './Gotita'

interface ThinkingStateProps {
  isVisible: boolean
  message?: string
  /** `true` (por defecto) cubre la pantalla; `false` se renderiza en línea. */
  overlay?: boolean
}

export const ThinkingState: React.FC<ThinkingStateProps> = ({
  isVisible,
  message = 'Analizando tu nivel de drama...',
  overlay = true,
}) => (
  <AnimatePresence>
    {isVisible && (
      <motion.div
        role="status"
        aria-live="polite"
        className={
          overlay
            ? 'fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-white/90 dark:bg-[#0B101E]/90 backdrop-blur-md'
            : 'flex flex-col items-center justify-center gap-4'
        }
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          animate={{ scale: [1, 1.05, 1], opacity: [0.8, 1, 0.8] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Gotita size={80} />
        </motion.div>
        <p className="text-center font-['Lato',sans-serif] text-sm font-medium text-slate-900 dark:text-white opacity-100 drop-shadow-sm px-4 py-1.5 rounded-full bg-white/90 dark:bg-[#161F33]/90 border border-slate-200 dark:border-white/10 shadow-sm">
          {message}
        </p>
      </motion.div>
    )}
  </AnimatePresence>
)

export default ThinkingState


