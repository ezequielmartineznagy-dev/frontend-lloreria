import React, { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Mic, SendHorizontal, StopCircle, Trash2 } from 'lucide-react'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { useSpeechToText } from '../hooks/useSpeechToText'

export interface LloroInputProps {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  /** Se llama al terminar una grabación de voz con el audio resultante. */
  onVoiceRecord?: (audio: Blob) => void
  placeholder?: string
  ariaLabel?: string
  className?: string
  onFocusChange?: (focused: boolean) => void
  isAngryBorder?: boolean

  // Props opcionales para control directo desde useAudioRecorder
  isRecording?: boolean
  recordingTime?: number
  onStartRecording?: () => void
  onStopRecording?: () => void
  onCancelRecording?: () => void
  permissionError?: string | null
}

const formatTime = (s: number) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export const LloroInput: React.FC<LloroInputProps> = ({
  value,
  onChange,
  onSubmit,
  onVoiceRecord,
  placeholder = '¿Qué pasó hoy?',
  ariaLabel,
  className = '',
  onFocusChange,
  isAngryBorder = false,
  isRecording: controlledIsRecording,
  recordingTime: controlledRecordingTime,
  onStartRecording: controlledStartRecording,
  onStopRecording: controlledStopRecording,
  onCancelRecording: controlledCancelRecording,
  permissionError: controlledPermissionError,
}) => {
  const internalRecorder = useAudioRecorder()
  const {
    isListening,
    transcript,
    isSupported: isSpeechSupported,
    error: speechError,
    startListening,
    stopListening,
    resetTranscript,
  } = useSpeechToText()

  const isControlled = typeof controlledIsRecording === 'boolean'
  const isRecording = isControlled ? controlledIsRecording : internalRecorder.isRecording
  const recordingTime = isControlled ? (controlledRecordingTime ?? 0) : internalRecorder.recordingTime
  const permissionError =
    speechError ?? (isControlled ? controlledPermissionError : internalRecorder.permissionError)
  const startRecording = controlledStartRecording ?? internalRecorder.startRecording
  const stopRecording = isControlled ? controlledStopRecording : internalRecorder.stopRecording
  const cancelRecording = isControlled ? controlledCancelRecording : internalRecorder.cancelRecording

  const baseTextRef = useRef('')
  const onChangeRef = useRef(onChange)
  useEffect(() => {
    onChangeRef.current = onChange
  }, [onChange])

  // Sincroniza la transcripción en vivo con el valor del input para poder editarlo antes de enviar
  useEffect(() => {
    if (!transcript) return
    const prefix = baseTextRef.current.trimEnd()
    const nextValue = prefix ? `${prefix} ${transcript.trimStart()}` : transcript
    onChangeRef.current(nextValue)
  }, [transcript])

  // En modo no controlado de audio, notificar al terminar grabación con el blob
  useEffect(() => {
    if (!isControlled && internalRecorder.audioBlob) {
      onVoiceRecord?.(internalRecorder.audioBlob)
      internalRecorder.resetAudio()
    }
  }, [isControlled, internalRecorder.audioBlob, internalRecorder, onVoiceRecord])

  const hasText = value.trim().length > 0
  const useSpeechMode = !isControlled && isSpeechSupported
  const canRecord = useSpeechMode || Boolean(onVoiceRecord || controlledStartRecording)

  const handleMicToggle = () => {
    if (useSpeechMode) {
      if (isListening) {
        stopListening()
      } else {
        baseTextRef.current = value
        startListening()
      }
      return
    }
    startRecording?.()
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (isRecording) {
      stopRecording?.()
      return
    }
    if (isListening) {
      stopListening()
      resetTranscript()
    }
    if (hasText) {
      baseTextRef.current = ''
      resetTranscript()
      onSubmit()
    }
  }

  const activePlaceholder = isListening ? 'Te escucho, dale...' : placeholder

  const iconButton =
    'flex-shrink-0 rounded-full transition-all duration-150 active:scale-[0.96] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#4EA8DE]'

  return (
    <div className={`w-full ${className}`}>
      <motion.form
        onSubmit={handleSubmit}
        animate={isAngryBorder ? { x: [-2, 2, -2, 2, 0] } : { x: 0 }}
        transition={{ duration: 0.3 }}
        className={`relative flex items-center justify-between gap-2 w-full bg-white dark:bg-[#161F33] rounded-full px-6 py-4 shadow-lg border shadow-slate-200/50 dark:shadow-black/20 focus-within:border-[#4EA8DE]/50 transition-all duration-200 ${
          isAngryBorder
            ? 'border-amber-400/70 dark:border-amber-400/50'
            : 'border-slate-200 dark:border-transparent'
        }`}
        aria-label="Formulario para desahogarse"
      >
        {isRecording ? (
          <>
            {/* Botón cancelar a la izquierda */}
            <button
              type="button"
              onClick={cancelRecording}
              className={`${iconButton} p-1 text-slate-400 dark:text-[#8E9CAE] hover:text-[#C94A4A] transition-colors`}
              aria-label="Cancelar grabación"
              title="Cancelar grabación"
            >
              <Trash2 className="w-5 h-5" />
            </button>

            {/* Indicador de grabación centrado */}
            <div className="flex-1 flex items-center justify-center gap-2">
              <span
                className="w-2.5 h-2.5 bg-[#C94A4A] rounded-full animate-pulse"
                aria-hidden="true"
              />
              <span
                className="font-['Lato',sans-serif] font-bold text-[#C94A4A] text-base md:text-lg tabular-nums"
                role="timer"
                aria-live="off"
              >
                {formatTime(recordingTime)}
              </span>
            </div>

            {/* Botón detener / enviar a la derecha */}
            <button
              type="button"
              onClick={stopRecording}
              className={`${iconButton} p-1 text-[#4EA8DE] hover:brightness-110`}
              aria-label="Detener y enviar grabación"
              title="Detener y enviar"
            >
              <StopCircle className="w-6 h-6" />
            </button>
          </>
        ) : (
          <>
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              onFocus={() => onFocusChange?.(true)}
              onBlur={() => onFocusChange?.(false)}
              placeholder={activePlaceholder}
              className="w-full min-w-0 bg-transparent text-slate-900 dark:text-white placeholder-slate-400 dark:placeholder-[#8E9CAE] focus:outline-none font-['Lato',sans-serif] text-base md:text-lg caret-[#4EA8DE]"
              aria-label={ariaLabel ?? placeholder ?? 'Escribe tu desahogo'}
            />
            {canRecord && (
              <button
                type="button"
                onClick={handleMicToggle}
                className={`${iconButton} p-1.5 ${
                  isListening
                    ? 'text-red-500 animate-pulse bg-red-500/10 ring-2 ring-red-500/30'
                    : 'text-slate-400 dark:text-[#8E9CAE] hover:text-[#4EA8DE]'
                }`}
                aria-label={isListening ? 'Detener dictado por voz' : 'Grabar mensaje de voz'}
                aria-pressed={useSpeechMode ? isListening : undefined}
                title={isListening ? 'Detener dictado' : 'Dictar por voz'}
              >
                <Mic className="w-6 h-6 stroke-[1.75]" />
              </button>
            )}
            <button
              type="submit"
              disabled={!hasText}
              className={`${iconButton} -my-1 flex h-8 w-8 items-center justify-center bg-[#4EA8DE] text-white hover:brightness-110 disabled:active:scale-100 disabled:bg-slate-200 dark:disabled:bg-[#8E9CAE]/15 disabled:text-slate-400 dark:disabled:text-[#8E9CAE] disabled:cursor-default disabled:hover:brightness-100`}
              aria-label="Enviar mensaje"
              title="Enviar"
            >
              <SendHorizontal className="h-4 w-4" />
            </button>
          </>
        )}
      </motion.form>
      {permissionError && (
        <p role="alert" className="mt-2 px-6 font-['Lato',sans-serif] text-sm text-[#C94A4A]">
          {permissionError}
        </p>
      )}
    </div>
  )
}

export default LloroInput
