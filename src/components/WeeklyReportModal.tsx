import React, { useEffect, useId } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { RefreshCw, X } from 'lucide-react'
import type { WeeklyReport } from '../services/ai'
import { Gotita } from './Gotita'

interface WeeklyReportModalProps {
  isOpen: boolean
  onClose: () => void
  report: WeeklyReport | null
  isLoading: boolean
  onRegenerate: () => void
}

export const WeeklyReportModal: React.FC<WeeklyReportModalProps> = ({
  isOpen,
  onClose,
  report,
  isLoading,
  onRegenerate,
}) => {
  const titleId = useId()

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
            className="w-full max-w-sm bg-white dark:bg-[#161F33] text-slate-900 dark:text-white rounded-[32px] p-6 border border-slate-200 dark:border-white/5 shadow-2xl shadow-slate-900/20 dark:shadow-black/60 will-change-transform select-none max-h-[88dvh] overflow-y-auto no-scrollbar"
            initial={{ opacity: 0, scale: 0.93, y: 14 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: 'spring', damping: 26, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            onPointerDownCapture={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-2 mb-4">
              <div className="inline-flex items-center gap-2">
                <Gotita size={30} mood={isLoading ? 'thinking' : 'smirk'} />
                <span
                  id={titleId}
                  className="font-['Lato',sans-serif] font-bold text-xs uppercase tracking-[0.2em] text-[#4EA8DE]"
                >
                  Boletín de Penas
                </span>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onRegenerate}
                  disabled={isLoading}
                  aria-label="Regenerar reporte semanal"
                  title="Regenerar reporte"
                  className="p-1.5 rounded-full text-slate-400 dark:text-[#8E9CAE] hover:text-[#4EA8DE] hover:bg-[#4EA8DE]/10 transition-colors cursor-pointer disabled:opacity-40"
                >
                  <RefreshCw size={16} className={isLoading ? 'animate-spin' : ''} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar reporte semanal"
                  className="p-1.5 rounded-full text-slate-400 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            {isLoading || !report ? (
              <div className="py-10 flex flex-col items-center justify-center text-center gap-3">
                <p className="font-['Quicksand',sans-serif] text-sm font-medium text-slate-900 dark:text-white opacity-100">
                  Auditando tus dramas de la semana...
                </p>
              </div>
            ) : (
              <div className="space-y-3 text-left">
                <h2 className="font-['Quicksand',sans-serif] font-bold text-xl leading-snug text-slate-900 dark:text-white">
                  {report.headline}
                </h2>

                <div className="bg-slate-50 dark:bg-[#0E131F]/80 border border-slate-200 dark:border-white/5 rounded-2xl p-4">
                  <p className="font-['Lato',sans-serif] text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8E9CAE] mb-1">
                    Disparador principal
                  </p>
                  <p className="font-['Lato',sans-serif] text-sm text-slate-800 dark:text-white leading-relaxed">
                    {report.mainTrigger}
                  </p>
                </div>

                <div className="bg-slate-50 dark:bg-[#0E131F]/80 border border-slate-200 dark:border-white/5 rounded-2xl p-4">
                  <p className="font-['Lato',sans-serif] text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-[#8E9CAE] mb-1">
                    Veredicto emocional
                  </p>
                  <p className="font-['Lato',sans-serif] text-sm text-slate-800 dark:text-white leading-relaxed">
                    {report.verdict}
                  </p>
                </div>

                <div className="bg-[#4EA8DE]/10 border border-[#4EA8DE]/25 rounded-2xl p-4">
                  <p className="font-['Lato',sans-serif] text-[11px] font-bold uppercase tracking-wider text-[#4EA8DE] mb-1">
                    Consejo no solicitado
                  </p>
                  <p className="font-['Quicksand',sans-serif] font-medium text-sm text-slate-900 dark:text-white leading-relaxed">
                    {report.unsolicitedAdvice}
                  </p>
                </div>
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}

export default WeeklyReportModal
