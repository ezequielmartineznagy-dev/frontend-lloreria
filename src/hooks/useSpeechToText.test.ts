import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useSpeechToText } from './useSpeechToText'

interface MockRecognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((e: { results: ArrayLike<{ [i: number]: { transcript: string } }> }) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  abort: ReturnType<typeof vi.fn>
}

describe('hooks/useSpeechToText', () => {
  let mockInstance: MockRecognition

  beforeEach(() => {
    mockInstance = {
      lang: '',
      continuous: true,
      interimResults: false,
      onresult: null,
      onerror: null,
      onend: null,
      start: vi.fn(),
      stop: vi.fn(() => {
        mockInstance.onend?.()
      }),
      abort: vi.fn(),
    }

    function MockSpeechRecognition() {
      return mockInstance
    }

    vi.stubGlobal('SpeechRecognition', MockSpeechRecognition)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('detecta soporte, configura es-AR y transcribe resultados en vivo', () => {
    const { result } = renderHook(() => useSpeechToText())
    expect(result.current.isSupported).toBe(true)

    act(() => {
      result.current.startListening()
    })

    expect(result.current.isListening).toBe(true)
    expect(mockInstance.lang).toBe('es-AR')
    expect(mockInstance.continuous).toBe(false)
    expect(mockInstance.interimResults).toBe(true)

    act(() => {
      mockInstance.onresult?.({
        results: [{ 0: { transcript: 'Se me cayó el café' } }],
      })
    })
    expect(result.current.transcript).toBe('Se me cayó el café')

    act(() => {
      result.current.stopListening()
    })
    expect(result.current.isListening).toBe(false)

    act(() => {
      result.current.resetTranscript()
    })
    expect(result.current.transcript).toBe('')
  })

  it('maneja errores de permisos sin romper la app', () => {
    const { result } = renderHook(() => useSpeechToText())

    act(() => {
      result.current.startListening()
    })

    act(() => {
      mockInstance.onerror?.({ error: 'not-allowed' })
    })

    expect(result.current.isListening).toBe(false)
    expect(result.current.error).toBe('Permiso de micrófono denegado.')
  })

  it('reporta isSupported=false cuando el navegador no soporta SpeechRecognition', () => {
    vi.stubGlobal('SpeechRecognition', undefined)
    vi.stubGlobal('webkitSpeechRecognition', undefined)

    const { result } = renderHook(() => useSpeechToText())
    expect(result.current.isSupported).toBe(false)
  })
})
