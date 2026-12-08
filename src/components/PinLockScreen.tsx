import React, { useCallback, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { Delete, Lock } from 'lucide-react'
import { savePinHash, verifyPin } from '../utils/pin'
import { Gotita } from './Gotita'

interface PinLockScreenProps {
  mode?: 'unlock' | 'setup'
  onUnlock?: () => void
  onSetupComplete?: () => void
  onCancel?: () => void
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9']

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  mode = 'unlock',
  onUnlock,
  onSetupComplete,
  onCancel,
}) => {
  const [pin, setPin] = useState('')
  const [firstPin, setFirstPin] = useState<string | null>(null)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [shakeKey, setShakeKey] = useState(0)

  const triggerError = useCallback((message: string) => {
    setErrorMsg(message)
    setShakeKey((k) => k + 1)
    setPin('')
  }, [])

  const handleCompletePin = useCallback(
    async (completed: string) => {
      if (mode === 'unlock') {
        const ok = await verifyPin(completed)
        if (ok) {
          onUnlock?.()
        } else {
          triggerError('PIN incorrecto. Probá de nuevo.')
        }
        return
      }

      // Modo 'setup': ingresar y confirmar
      if (firstPin === null) {
        setFirstPin(completed)
        setPin('')
        setErrorMsg(null)
        return
      }

      if (completed === firstPin) {
        await savePinHash(completed)
        onSetupComplete?.()
      } else {
        setFirstPin(null)
        triggerError('Los PIN no coinciden. Empezá de nuevo.')
      }
    },
    [mode, firstPin, onUnlock, onSetupComplete, triggerError],
  )

  const handleDigit = useCallback(
    (digit: string) => {
      if (pin.length >= 4) return
      setErrorMsg(null)
      const next = `${pin}${digit}`
      setPin(next)
      if (next.length === 4) {
        void handleCompletePin(next)
      }
    },
    [pin, handleCompletePin],
  )

  const handleBackspace = useCallback(() => {
    setPin((prev) => prev.slice(0, -1))
  }, [])

  // Soporte de teclado físico
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        handleDigit(e.key)
      } else if (e.key === 'Backspace') {
        handleBackspace()
      } else if (e.key === 'Escape' && mode === 'setup') {
        onCancel?.()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleDigit, handleBackspace, mode, onCancel])

  const heading =
    mode === 'unlock'
      ? 'Ingresá tu PIN'
      : firstPin === null
        ? 'Creá un PIN de 4 dígitos'
        : 'Confirmá tu PIN'

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.04 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="fixed inset-0 z-[100] bg-slate-50 dark:bg-[#0E131F] text-slate-900 dark:text-white flex flex-col items-center justify-center px-6 select-none"
      onPointerDownCapture={(e) => e.stopPropagation()}
    >
      <div className="w-full max-w-xs flex flex-col items-center text-center">
        <div className="mb-4 relative">
          <Gotita size={72} mood={errorMsg ? 'bored' : 'neutral'} />
          <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/10 flex items-center justify-center text-[#4EA8DE] shadow-sm">
            <Lock size={12} aria-hidden="true" />
          </span>
        </div>

        <h1 className="font-['Quicksand',sans-serif] font-bold text-xl text-slate-900 dark:text-white">
          {heading}
        </h1>
        <p className="mt-1 font-['Lato',sans-serif] text-xs text-slate-500 dark:text-[#8E9CAE]">
          {mode === 'unlock'
            ? 'Tus dramas están bajo llave.'
            : 'Se guarda cifrado en tu dispositivo.'}
        </p>

        {/* Indicador de 4 dígitos con animación de sacudida en error */}
        <motion.div
          key={shakeKey}
          animate={shakeKey > 0 ? { x: [-8, 8, -8, 8, 0] } : { x: 0 }}
          transition={{ duration: 0.35 }}
          className="mt-7 mb-3 flex items-center justify-center gap-4"
          aria-label={`PIN ingresado: ${pin.length} de 4 dígitos`}
        >
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length
            return (
              <span
                key={idx}
                className={`w-3.5 h-3.5 rounded-full transition-all duration-150 ${
                  filled
                    ? 'bg-[#4EA8DE] scale-110 shadow-[0_0_10px_rgba(78,168,222,0.5)]'
                    : 'border-2 border-slate-300 dark:border-[#8E9CAE]/40 bg-transparent'
                }`}
              />
            )
          })}
        </motion.div>

        <p
          role="alert"
          className="h-5 font-['Lato',sans-serif] text-xs text-red-500 dark:text-red-400"
        >
          {errorMsg ?? ''}
        </p>

        {/* Teclado numérico minimalista */}
        <div className="mt-4 grid grid-cols-3 gap-4 w-full max-w-[240px]">
          {DIGITS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => handleDigit(d)}
              className="h-16 w-16 mx-auto rounded-full bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 font-['Quicksand',sans-serif] font-bold text-xl text-slate-900 dark:text-white shadow-sm dark:shadow-none hover:border-[#4EA8DE]/50 active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
            >
              {d}
            </button>
          ))}

          {mode === 'setup' ? (
            <button
              type="button"
              onClick={onCancel}
              className="h-16 w-16 mx-auto rounded-full font-['Lato',sans-serif] text-xs font-medium text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Cancelar
            </button>
          ) : (
            <span aria-hidden="true" />
          )}

          <button
            type="button"
            onClick={() => handleDigit('0')}
            className="h-16 w-16 mx-auto rounded-full bg-white dark:bg-[#161F33] border border-slate-200 dark:border-white/5 font-['Quicksand',sans-serif] font-bold text-xl text-slate-900 dark:text-white shadow-sm dark:shadow-none hover:border-[#4EA8DE]/50 active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
          >
            0
          </button>

          <button
            type="button"
            onClick={handleBackspace}
            aria-label="Borrar dígito"
            className="h-16 w-16 mx-auto rounded-full flex items-center justify-center text-slate-500 dark:text-[#8E9CAE] hover:text-slate-900 dark:hover:text-white active:scale-95 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]"
          >
            <Delete size={22} aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.div>
  )
}

export default PinLockScreen
