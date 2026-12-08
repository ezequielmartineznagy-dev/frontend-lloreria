import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { hasPinConfigured, savePinHash, verifyPin } from '../utils/pin'
import { PinLockScreen } from './PinLockScreen'

describe('PinLockScreen', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('desbloquea con el PIN correcto y muestra error con el incorrecto', async () => {
    const user = userEvent.setup({ delay: null })
    await savePinHash('2580')
    const onUnlock = vi.fn()

    render(<PinLockScreen mode="unlock" onUnlock={onUnlock} />)

    // PIN incorrecto
    for (const d of ['1', '1', '1', '1']) {
      await user.click(screen.getByRole('button', { name: d }))
    }
    expect(await screen.findByText('PIN incorrecto. Probá de nuevo.')).toBeInTheDocument()
    expect(onUnlock).not.toHaveBeenCalled()

    // PIN correcto
    for (const d of ['2', '5', '8', '0']) {
      await user.click(screen.getByRole('button', { name: d }))
    }
    await waitFor(() => expect(onUnlock).toHaveBeenCalledTimes(1))
  }, 10000)

  it('permite configurar y confirmar un nuevo PIN en modo setup', async () => {
    const user = userEvent.setup({ delay: null })
    const onSetupComplete = vi.fn()
    render(<PinLockScreen mode="setup" onSetupComplete={onSetupComplete} onCancel={vi.fn()} />)

    expect(screen.getByText('Creá un PIN de 4 dígitos')).toBeInTheDocument()
    for (const d of ['4', '3', '2', '1']) {
      await user.click(screen.getByRole('button', { name: d }))
    }

    expect(await screen.findByText('Confirmá tu PIN')).toBeInTheDocument()
    for (const d of ['4', '3', '2', '1']) {
      await user.click(screen.getByRole('button', { name: d }))
    }

    await waitFor(() => expect(onSetupComplete).toHaveBeenCalledTimes(1))
    expect(hasPinConfigured()).toBe(true)
    expect(await verifyPin('4321')).toBe(true)
  }, 10000)
})
