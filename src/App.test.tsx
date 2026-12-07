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

// El diagnóstico y transición tarda 1.5s
const SLOW = { timeout: 3500 }

describe('App: navegación por gestos y paginación horizontal', () => {
  beforeEach(() => localStorage.clear())

  const sendFromHome = async (text: string) => {
    await userEvent.type(screen.getByPlaceholderText('¿Qué pasó hoy?'), `${text}{Enter}`)
  }

  it('muestra estado de carga y pasa directo a ChatView con el lloro y diagnóstico', async () => {
    render(<App />)
    await sendFromHome('Se me cortó la leche')
    expect(await screen.findByText('Analizando tu nivel de drama...')).toBeInTheDocument()

    // Llega directamente a ChatView sin pasar por el modal
    expect(await screen.findByText('La Gotita', {}, SLOW)).toBeInTheDocument()
    expect(screen.getByText('Se me cortó la leche')).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('permite navegar entre Inicio y Perfil mediante el indicador de paginación de 2 dots', async () => {
    render(<App />)

    // Solo deben mostrarse 2 dots (Inicio y Perfil), sin Muro
    expect(screen.queryByRole('button', { name: 'Ir a Muro' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Inicio' })).toHaveAttribute('aria-current', 'page')

    // Ir a Perfil (derecha)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Perfil' }))
    expect(await screen.findByText('Llorón Profesional')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Perfil' })).toHaveAttribute('aria-current', 'page')

    // Regresar a Inicio (izquierda)
    await userEvent.click(screen.getByRole('button', { name: 'Ir a Inicio' }))
    expect(await screen.findByText('Desahogate')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ir a Inicio' })).toHaveAttribute('aria-current', 'page')
  })

  it('oculta los dots de paginación en el Chat y permite volver al Home', async () => {
    render(<App />)

    // BottomNav eliminada por completo y dots presentes en Home
    expect(screen.queryByRole('navigation', { name: 'Navegación principal' })).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Paginación horizontal' })).toBeInTheDocument()

    await sendFromHome('Algo dramático')
    expect(await screen.findByText('La Gotita', {}, SLOW)).toBeInTheDocument()

    // En el chat los dots de paginación NO deben renderizarse en el DOM
    expect(screen.queryByRole('navigation', { name: 'Paginación horizontal' })).not.toBeInTheDocument()

    // Al tocar volver en el chat, regresa al home y los dots reaparecen
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    expect(await screen.findByText('Desahogate')).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Paginación horizontal' })).toBeInTheDocument()
  })

  it('registra estadísticas reales al desahogarse y las limpia al borrar el historial', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App />)

    // Enviar mensaje de 5 palabras -> 5 + 1 = 6 ml, dramaScore mockeado = 7.5, racha = 1 día
    await sendFromHome('Se me cortó la leche')
    expect(await screen.findByText('La Gotita', {}, SLOW)).toBeInTheDocument()

    // Volver al Home e ir al Perfil
    await userEvent.click(screen.getByRole('button', { name: 'Volver' }))
    await userEvent.click(await screen.findByRole('button', { name: 'Ir a Perfil' }))

    expect(await screen.findByText('6 ml')).toBeInTheDocument()
    expect(screen.getByText('7.5')).toBeInTheDocument()
    expect(screen.getByText('1 día')).toBeInTheDocument()

    // Borrar todo mi historial de penas -> reinicia métricas a cero
    await userEvent.click(screen.getByRole('button', { name: 'Borrar todo mi historial de penas' }))

    expect(await screen.findByText('0 ml')).toBeInTheDocument()
    expect(screen.getByText('0.0')).toBeInTheDocument()
    expect(screen.getByText('0 días')).toBeInTheDocument()
  })
})
