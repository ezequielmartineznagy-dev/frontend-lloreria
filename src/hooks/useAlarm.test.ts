import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ALARM_STORAGE_KEY, useAlarm } from './useAlarm'

describe('hooks/useAlarm', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('persiste hora y estado en localStorage y solicita permisos al activar', async () => {
    const requestPermission = vi.fn().mockResolvedValue('granted')
    vi.stubGlobal('Notification', { permission: 'default', requestPermission })

    const { result } = renderHook(() => useAlarm())
    expect(result.current.alarm).toEqual({ enabled: true, time: '20:00' })

    act(() => {
      result.current.setAlarmTime('22:15')
    })
    expect(result.current.alarm.time).toBe('22:15')
    expect(JSON.parse(localStorage.getItem(ALARM_STORAGE_KEY) ?? '{}')).toEqual({
      enabled: true,
      time: '22:15',
    })

    await act(async () => {
      await result.current.setAlarmEnabled(false)
      await result.current.setAlarmEnabled(true)
    })

    expect(requestPermission).toHaveBeenCalledTimes(1)
  })
})
