import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

vi.mock('./services/ai', () => ({
  generateDiagnosis: vi.fn().mockImplementation(async (text: string) => ({
    reply: `Diagnóstico para: ${text}`,
    dramaScore: 7.5,
  })),
  generateGotitaReply: vi.fn().mockImplementation(async (text: string) => ({
    reply: `Respuesta a: ${text}`,
    dramaScore: 6.5,
  })),
}))

const SLOW = { timeout: 3500 }

describe('App: chatbot multi-sesión y navegación de 3 pantallas', () => {
  beforeEach(() => localStorage.clear())

  const sendFromHome = async (text: string) => {
    await userEvent.type(screen.getByPlaceholderText('¿Qué pasó hoy?'), `${text}{Enter}`)
  }

  it('crea una sesión desde Inicio, mantiene el chat y permite iniciar un nuevo chat', async () => {
    render(<App />)
    await sendFromHome('Se me cortó la leche')
    expect(await screen.findByText('Analizando tu nivel de drama...')).toBeInTheDocument()

    expect(await screen.findByText('La Gotita', {}, SLOW)).toBeInTheDocument()
    expect(screen.getByText('Se me cortó la leche')).toBeInTheDocument()

    // Botón de nuevo chat en la cabecera del ChatView
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo chat' }))
    expect(await screen.findByTestId('home-subtitle')).toBeInTheDocument()

    // Navegar al Historial (izquierda) y verificar que la sesión está guardada
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Historial' }))
    expect(await screen.findByText('Mis Desahogos')).toBeInTheDocument()
    const sessionHeading = screen.getByRole('heading', { level: 2, name: 'Se me cortó la leche' })
    expect(sessionHeading).toBeInTheDocument()

    // Abrir la sesión desde el historial
    await userEvent.click(sessionHeading)
    expect(await screen.findByText('Diagnóstico para: Se me cortó la leche')).toBeInTheDocument()
  }, 10000)

  it('permite navegar entre Historial, Inicio y Perfil mediante los 3 dots', async () => {
    render(<App />)

    expect(screen.getByRole('button', { name: 'Ir a Inicio' })).toHaveAttribute('aria-current', 'page')

    // Ir a Historial (izquierda)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Historial' }))
    expect(await screen.findByText('Mis Desahogos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Historial' })).toHaveAttribute('aria-current', 'page')

    // Ir a Perfil (derecha)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Perfil' }))
    expect(await screen.findByText('Llorón')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Perfil' })).toHaveAttribute('aria-current', 'page')

    // Regresar a Inicio (centro)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Inicio' }))
    expect(await screen.findByTestId('home-subtitle')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Inicio' })).toHaveAttribute('aria-current', 'page')
  })

  it('oculta los dots de paginación en el Chat y permite volver al Home', async () => {
    render(<App />)

    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Paginación horizontal' })).toBeInTheDocument()

    await sendFromHome('Algo dramático')
    expect(await screen.findByText('La Gotita', {}, SLOW)).toBeInTheDocument()

    expect(screen.queryByRole('navigation', { name: 'Paginación horizontal' })).not.toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByTestId('home-subtitle')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Paginación horizontal' })).toBeInTheDocument()
  })

  it('registra estadísticas y limpia tanto métricas como sesiones al borrar historial', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App />)

    await sendFromHome('Se me cortó la leche')
    expect(await screen.findByText('La Gotita', {}, SLOW)).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Ir a Perfil' }))

    expect(await screen.findByText('6 ml')).toBeInTheDocument()
    expect(screen.getByText('7.5')).toBeInTheDocument()
    expect(screen.getByText('1 día')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Borrar todo mi historial de penas' }))

    expect(await screen.findByText('0 ml')).toBeInTheDocument()
    expect(screen.getByText('0.0')).toBeInTheDocument()
    expect(screen.getByText('0 días')).toBeInTheDocument()

    // Verificar que las sesiones también se vaciaron en Historial
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Historial' }))
    expect(await screen.findByText('Todavía no te quejaste de nada. Qué sospechoso.')).toBeInTheDocument()
  })
})
