import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { LloroInput } from './LloroInput'

describe('LloroInput', () => {
  it('muestra el placeholder por defecto', () => {
    render(<LloroInput value="" onChange={() => {}} onSubmit={() => {}} />)
    expect(screen.getByPlaceholderText('¿Qué pasó hoy?')).toBeInTheDocument()
  })

  it('mantiene el botón de enviar deshabilitado sin texto', () => {
    render(<LloroInput value="" onChange={() => {}} onSubmit={() => {}} />)
    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled()
  })

  it('envía al hacer click en el botón', async () => {
    const onSubmit = vi.fn()
    render(<LloroInput value="hola" onChange={() => {}} onSubmit={onSubmit} />)
    await userEvent.click(screen.getByRole('button', { name: 'Enviar mensaje' }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('envía al presionar Enter', async () => {
    const onSubmit = vi.fn()
    render(<LloroInput value="hola" onChange={() => {}} onSubmit={onSubmit} />)
    await userEvent.type(screen.getByRole('textbox'), '{Enter}')
    expect(onSubmit).toHaveBeenCalledTimes(1)
  })

  it('no envía con Enter si el texto está vacío', async () => {
    const onSubmit = vi.fn()
    render(<LloroInput value="  " onChange={() => {}} onSubmit={onSubmit} />)
    await userEvent.type(screen.getByRole('textbox'), '{Enter}')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('no muestra el micrófono sin onVoiceRecord', () => {
    render(<LloroInput value="" onChange={() => {}} onSubmit={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Grabar mensaje de voz' })).not.toBeInTheDocument()
  })

  it('informa un error si el navegador no soporta grabación', async () => {
    vi.stubGlobal('MediaRecorder', undefined)
    render(<LloroInput value="" onChange={() => {}} onSubmit={() => {}} onVoiceRecord={() => {}} />)
    await userEvent.click(screen.getByRole('button', { name: 'Grabar mensaje de voz' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('no permite grabar')
    vi.unstubAllGlobals()
  })

  it('muestra la interfaz de grabación cuando isRecording es true', async () => {
    const onCancel = vi.fn()
    const onStop = vi.fn()
    render(
      <LloroInput
        value=""
        onChange={() => {}}
        onSubmit={() => {}}
        isRecording={true}
        recordingTime={15}
        onCancelRecording={onCancel}
        onStopRecording={onStop}
      />,
    )

    // El input de texto normal debe estar oculto
    expect(screen.queryByPlaceholderText('¿Qué pasó hoy?')).not.toBeInTheDocument()

    // Indicador y cronómetro formateado
    expect(screen.getByRole('timer')).toHaveTextContent('00:15')

    // Botones de cancelar y detener
    const cancelBtn = screen.getByRole('button', { name: 'Cancelar grabación' })
    const stopBtn = screen.getByRole('button', { name: 'Detener y enviar grabación' })
    expect(cancelBtn).toBeInTheDocument()
    expect(stopBtn).toBeInTheDocument()

    await userEvent.click(cancelBtn)
    expect(onCancel).toHaveBeenCalledTimes(1)

    await userEvent.click(stopBtn)
    expect(onStop).toHaveBeenCalledTimes(1)
  })

  it('permite dictar por voz con SpeechRecognition y muestra estado activo', async () => {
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

    const recognitionInstance: MockRecognition = {
      lang: '',
      continuous: false,
      interimResults: true,
      onresult: null,
      onerror: null,
      onend: null,
      start: vi.fn(),
      stop: vi.fn(() => {
        recognitionInstance.onend?.()
      }),
      abort: vi.fn(),
    }

    function MockSpeechRecognition() {
      return recognitionInstance
    }

    vi.stubGlobal('SpeechRecognition', MockSpeechRecognition)
    const onChange = vi.fn()

    render(<LloroInput value="" onChange={onChange} onSubmit={() => {}} />)

    const micBtn = screen.getByRole('button', { name: 'Grabar mensaje de voz' })
    await userEvent.click(micBtn)

    expect(screen.getByPlaceholderText('Te escucho, dale...')).toBeInTheDocument()
    const stopDictationBtn = screen.getByRole('button', { name: 'Detener dictado por voz' })
    expect(stopDictationBtn).toHaveClass('text-red-500', 'animate-pulse')

    const { act } = await import('@testing-library/react')
    act(() => {
      recognitionInstance?.onresult?.({
        results: [{ 0: { transcript: 'Qué día horrible' } }],
      })
    })
    expect(onChange).toHaveBeenCalledWith('Qué día horrible')

    await userEvent.click(stopDictationBtn)
    expect(screen.getByPlaceholderText('¿Qué pasó hoy?')).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})
