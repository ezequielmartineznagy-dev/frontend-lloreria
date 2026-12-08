import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { QUICK_START_POOL } from '../utils/homeContext'
import { HomeView } from './HomeView'

describe('HomeView — La Gotita Viva', () => {
  it('reacciona al toque con vibración y muestra un globito efímero', async () => {
    const vibrate = vi.fn()
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true })

    render(<HomeView onSubmitDraft={vi.fn()} />)
    const gotita = screen.getByRole('button', { name: /Gotita/i })

    await userEvent.click(gotita)
    expect(vibrate).toHaveBeenCalledWith(15)
    expect(screen.getByRole('status')).toBeInTheDocument()
  })

  it('activa el easter egg de enojo tras 5 toques seguidos', async () => {
    render(<HomeView onSubmitDraft={vi.fn()} />)
    const gotita = screen.getByRole('button', { name: /Gotita/i })

    for (let i = 0; i < 5; i++) {
      await userEvent.click(gotita)
    }

    expect(gotita).toHaveAttribute('data-mood', 'angry')
    expect(
      screen.getByText('Basta, ya me colmaste la paciencia. Contame tu drama y dejame en paz.'),
    ).toBeInTheDocument()
  })

  it('detecta MAYÚSCULAS (>6 chars, >70%) y cambia el gesto de La Gotita', async () => {
    render(<HomeView onSubmitDraft={vi.fn()} />)
    const input = screen.getByPlaceholderText('¿Qué pasó hoy?')
    const gotita = screen.getByRole('button', { name: /Gotita/i })

    await userEvent.type(input, 'NO DOY MAS CON TODO')
    expect(gotita).toHaveAttribute('data-mood', 'shocked')
  })

  it('muestra 4 píldoras de arranque rápido, las oculta al enfocar y envía su prompt al tocarlas', async () => {
    const onSubmitDraft = vi.fn()
    render(<HomeView onSubmitDraft={onSubmitDraft} />)

    const group = screen.getByRole('group', { name: 'Disparadores rápidos de desahogo' })
    const buttons = within(group).getAllByRole('button')
    expect(buttons).toHaveLength(4)

    const firstLabel = buttons[0].textContent ?? ''
    const matchedChip = QUICK_START_POOL.find((c) => c.label === firstLabel)
    expect(matchedChip).toBeDefined()

    await userEvent.click(buttons[0])
    expect(onSubmitDraft).toHaveBeenCalledWith(matchedChip?.prompt)

    // Al enfocar el input, las píldoras desaparecen
    const input = screen.getByPlaceholderText('¿Qué pasó hoy?')
    await userEvent.click(input)
    await waitFor(() => {
      expect(
        screen.queryByRole('group', { name: 'Disparadores rápidos de desahogo' }),
      ).not.toBeInTheDocument()
    })
  })
})
