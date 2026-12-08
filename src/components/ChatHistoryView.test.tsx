import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ChatSession } from '../hooks/useChatSessions'
import { ChatHistoryView } from './ChatHistoryView'

const mockSessions: ChatSession[] = [
  {
    id: 's1',
    title: 'Sesión vieja',
    createdAt: 1000,
    updatedAt: 1000,
    messages: [{ id: '1', role: 'user', text: 'Primer mensaje', timestamp: 1000 }],
  },
  {
    id: 's2',
    title: 'Sesión reciente',
    createdAt: 2000,
    updatedAt: 5000,
    messages: [{ id: '2', role: 'model', text: 'Último chisme', timestamp: 5000 }],
  },
]

describe('ChatHistoryView', () => {
  it('muestra estado vacío cuando no hay sesiones', () => {
    render(
      <ChatHistoryView
        sessions={[]}
        onSelectSession={vi.fn()}
        onNewChat={vi.fn()}
        onDeleteSession={vi.fn()}
      />,
    )
    expect(screen.getByText('Todavía no te quejaste de nada. Qué sospechoso.')).toBeInTheDocument()
  })

  it('ordena por updatedAt descendente y permite seleccionar, crear y borrar', async () => {
    const onSelectSession = vi.fn()
    const onNewChat = vi.fn()
    const onDeleteSession = vi.fn()

    render(
      <ChatHistoryView
        sessions={mockSessions}
        onSelectSession={onSelectSession}
        onNewChat={onNewChat}
        onDeleteSession={onDeleteSession}
      />,
    )

    const titles = screen.getAllByRole('heading', { level: 2 }).map((el) => el.textContent)
    expect(titles).toEqual(['Sesión reciente', 'Sesión vieja'])

    await userEvent.click(screen.getByRole('button', { name: 'Nuevo chat' }))
    expect(onNewChat).toHaveBeenCalledTimes(1)

    await userEvent.click(screen.getByRole('button', { name: 'Eliminar conversación Sesión reciente' }))
    expect(onDeleteSession).toHaveBeenCalledWith('s2')
    expect(onSelectSession).not.toHaveBeenCalled()

    await userEvent.click(screen.getByText('Sesión vieja'))
    expect(onSelectSession).toHaveBeenCalledWith('s1')
  })

  it('filtra por título y contenido de mensajes y permite renombrar', async () => {
    const onRenameSession = vi.fn()
    render(
      <ChatHistoryView
        sessions={mockSessions}
        onSelectSession={vi.fn()}
        onNewChat={vi.fn()}
        onDeleteSession={vi.fn()}
        onRenameSession={onRenameSession}
      />,
    )

    const searchInput = screen.getByPlaceholderText('Buscar en mis dramas...')
    await userEvent.type(searchInput, 'chisme')
    expect(screen.getByText('Sesión reciente')).toBeInTheDocument()
    await waitFor(() => {
      expect(screen.queryByText('Sesión vieja')).not.toBeInTheDocument()
    })

    await userEvent.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }))
    expect(screen.getByText('Sesión vieja')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Renombrar conversación Sesión vieja' }))
    const titleInput = screen.getByLabelText('Nuevo título de conversación')
    await userEvent.clear(titleInput)
    await userEvent.type(titleInput, 'Título editado{Enter}')
    expect(onRenameSession).toHaveBeenCalledWith('s1', 'Título editado')
  })
})
