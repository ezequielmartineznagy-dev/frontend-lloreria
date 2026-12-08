import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { ChatView, type ChatMessage } from './ChatView'

const messages: ChatMessage[] = [
  { id: '1', sender: 'user', text: 'Se me cortó la leche' },
  { id: '2', sender: 'gotita', text: 'Tragedia.' },
]

const setup = (extra: Partial<React.ComponentProps<typeof ChatView>> = {}) => {
  const props = { messages, onBack: vi.fn(), onSendMessage: vi.fn(), ...extra }
  render(<ChatView {...props} />)
  return props
}

describe('ChatView', () => {
  it('renderiza el historial como lista', () => {
    setup()
    expect(screen.getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByText('Tragedia.')).toBeInTheDocument()
  })

  it('envía el borrador y lo limpia', async () => {
    const props = setup()
    const input = screen.getByLabelText('¿Qué pasó hoy?')
    await userEvent.type(input, 'hola{Enter}')
    expect(props.onSendMessage).toHaveBeenCalledWith('hola')
    expect(input).toHaveValue('')
  })

  it('deshabilita enviar sin texto', () => {
    setup()
    expect(screen.getByRole('button', { name: 'Enviar mensaje' })).toBeDisabled()
  })

  it('muestra el micrófono solo con onVoiceRecord y lo dispara', async () => {
    const onVoiceRecord = vi.fn()
    setup({ onVoiceRecord })
    await userEvent.click(screen.getByRole('button', { name: 'Grabar mensaje de voz' }))
    expect(onVoiceRecord).toHaveBeenCalledTimes(1)
  })

  it('vuelve con la flecha', async () => {
    const props = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    expect(props.onBack).toHaveBeenCalledTimes(1)
  })

  it('ajusta la expresión de La Gotita según el dramaScore y el estado de espera', () => {
    const { rerender } = render(
      <ChatView
        messages={[{ id: '1', sender: 'gotita', text: 'Meh', dramaScore: 2 }]}
        onBack={vi.fn()}
        onSendMessage={vi.fn()}
      />,
    )
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('data-mood', 'bored')

    rerender(
      <ChatView
        messages={[{ id: '1', sender: 'gotita', text: 'Qué drama', dramaScore: 9 }]}
        onBack={vi.fn()}
        onSendMessage={vi.fn()}
      />,
    )
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('data-mood', 'shocked')

    rerender(
      <ChatView
        messages={[{ id: '1', sender: 'gotita', text: 'Qué drama', dramaScore: 9 }]}
        onBack={vi.fn()}
        onSendMessage={vi.fn()}
        isWaitingReply={true}
      />,
    )
    expect(screen.getAllByRole('img')[0]).toHaveAttribute('data-mood', 'thinking')
  })

  it('abre ShareCardModal al tocar compartir en una burbuja de Gotita y permite ocultar el mensaje del usuario', async () => {
    render(
      <ChatView
        messages={[
          { id: '1', sender: 'user', text: 'Mi drama privado' },
          { id: '2', sender: 'gotita', text: 'Qué exagerado sos.', dramaScore: 8.5 },
        ]}
        onBack={vi.fn()}
        onSendMessage={vi.fn()}
      />,
    )

    await userEvent.click(screen.getByRole('button', { name: 'Compartir respuesta' }))

    const dialog = await screen.findByRole('dialog', { name: 'Recibo de Lloro' })
    expect(within(dialog).getByText('Drama: 8.5 / 10')).toBeInTheDocument()
    expect(within(dialog).getByText(/Mi drama privado/)).toBeInTheDocument()

    await userEvent.click(within(dialog).getByRole('switch', { name: 'Ocultar mi mensaje' }))
    expect(within(dialog).queryByText(/Mi drama privado/)).not.toBeInTheDocument()
  })
})
