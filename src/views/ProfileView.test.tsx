import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import * as aiService from '../services/ai'
import { ProfileView } from './ProfileView'

vi.mock('../services/ai', async () => {
  const actual = await vi.importActual<typeof import('../services/ai')>('../services/ai')
  return {
    ...actual,
    generateWeeklyReport: vi.fn().mockResolvedValue({
      headline: 'Semana patrocinada por el sobrepensamiento',
      mainTrigger: 'Mensajes sin contestar a las 3 AM.',
      verdict: 'Sobreviviste a base de cafeína. Tu drama fue nivel olímpico.',
      unsolicitedAdvice: 'Silenciá el grupo de trabajo el finde.',
    }),
  }
})

const setup = (
  isAlarmEnabled = true,
  extra: Partial<React.ComponentProps<typeof ProfileView>> = {},
) => {
  const props = {
    username: 'Llorón Profesional',
    stats: { volumen: '3.8 L', dramaPromedio: '7.2', rachaActiva: '14 días' },
    onSaveUsername: vi.fn(),
    onAcidityChange: vi.fn(),
    acidityLevel: 'acida' as const,
    onThemeChange: vi.fn(),
    currentTheme: 'dark' as const,
    alarmTime: '20:00 hs',
    isAlarmEnabled,
    onToggleAlarm: vi.fn(),
    onClearHistory: vi.fn(),
    ...extra,
  }
  render(<ProfileView {...props} />)
  return props
}

describe('ProfileView', () => {
  beforeEach(() => {
    localStorage.clear()
    vi.clearAllMocks()
  })

  it('muestra usuario y estadísticas', () => {
    setup()
    expect(screen.getByText('Llorón Profesional')).toBeInTheDocument()
    expect(screen.getByText('3.8 L')).toBeInTheDocument()
    expect(screen.getByText('14 días')).toBeInTheDocument()
  })

  it('marca el tema actual y permite cambiarlo', async () => {
    const props = setup()
    expect(screen.getByRole('radio', { name: 'Oscuro' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Claro' }))
    expect(props.onThemeChange).toHaveBeenCalledWith('light')
  })

  it('alterna la alarma', async () => {
    const props = setup(true)
    const sw = screen.getByRole('switch', { name: 'Alarma de desahogo' })
    expect(sw).toBeChecked()
    await userEvent.click(sw)
    expect(props.onToggleAlarm).toHaveBeenCalledWith(false)
  })

  it('edita el nombre desde el modal', async () => {
    const props = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Editar perfil' }))
    const input = await screen.findByLabelText('Nombre de usuario')
    await userEvent.clear(input)
    await userEvent.type(input, 'Gotita Triste')
    await userEvent.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(props.onSaveUsername).toHaveBeenCalledWith('Gotita Triste')
  })

  it('marca el nivel de acidez actual y permite cambiarlo', async () => {
    const props = setup()
    expect(screen.getByRole('radio', { name: 'Ácida' })).toBeChecked()
    await userEvent.click(screen.getByRole('radio', { name: 'Sin filtro' }))
    expect(props.onAcidityChange).toHaveBeenCalledWith('sin_filtro')
  })

  it('deshabilita el reporte semanal con menos de 3 mensajes e indica cuántos faltan', () => {
    setup(true, { weeklyMessages: ['Uno solo'] })
    expect(screen.getByText(/Te faltan 2 desahogos/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Ver mi reporte semanal' })).toBeDisabled()
  })

  it('genera, cachea y permite regenerar el reporte semanal con 3 o más mensajes', async () => {
    setup(true, { weeklyMessages: ['Drama 1', 'Drama 2', 'Drama 3'] })

    const btn = screen.getByRole('button', { name: 'Ver mi reporte semanal' })
    expect(btn).toBeEnabled()

    await userEvent.click(btn)
    expect(await screen.findByText('Semana patrocinada por el sobrepensamiento')).toBeInTheDocument()
    expect(aiService.generateWeeklyReport).toHaveBeenCalledTimes(1)

    // Cerrar y volver a abrir hoy -> usa caché sin llamar a Gemini
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar reporte semanal' }))
    await userEvent.click(btn)
    expect(await screen.findByText('Semana patrocinada por el sobrepensamiento')).toBeInTheDocument()
    expect(aiService.generateWeeklyReport).toHaveBeenCalledTimes(1)

    // Regenerar manualmente -> vuelve a llamar a Gemini
    await userEvent.click(screen.getByRole('button', { name: 'Regenerar reporte semanal' }))
    expect(aiService.generateWeeklyReport).toHaveBeenCalledTimes(2)
  })

  it('dispara borrar historial', async () => {
    const props = setup()
    await userEvent.click(screen.getByRole('button', { name: 'Borrar todo mi historial de penas' }))
    expect(props.onClearHistory).toHaveBeenCalledTimes(1)
  })
})
