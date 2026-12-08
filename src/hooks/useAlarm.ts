import { useCallback, useEffect, useState } from 'react'

export interface AlarmSettings {
  enabled: boolean
  time: string // HH:MM
}

export const ALARM_STORAGE_KEY = 'lloreria_alarm'
const ALARM_FIRED_STORAGE_KEY = 'lloreria_alarm_last_fired'

const DEFAULT_ALARM: AlarmSettings = {
  enabled: true,
  time: '20:00',
}

function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function getCurrentHHMM(now = new Date()): string {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

function getStoredAlarm(): AlarmSettings {
  if (typeof window === 'undefined') return DEFAULT_ALARM
  try {
    const raw = localStorage.getItem(ALARM_STORAGE_KEY)
    if (!raw) return DEFAULT_ALARM
    const parsed = JSON.parse(raw) as Partial<AlarmSettings>
    return {
      enabled: typeof parsed.enabled === 'boolean' ? parsed.enabled : DEFAULT_ALARM.enabled,
      time:
        typeof parsed.time === 'string' && /^\d{2}:\d{2}$/.test(parsed.time)
          ? parsed.time
          : DEFAULT_ALARM.time,
    }
  } catch {
    return DEFAULT_ALARM
  }
}

function persistAlarm(settings: AlarmSettings): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(ALARM_STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function useAlarm(hasWrittenToday?: () => boolean) {
  const [alarm, setAlarm] = useState<AlarmSettings>(getStoredAlarm)

  const setAlarmEnabled = useCallback(async (enabled: boolean) => {
    setAlarm((prev) => {
      const next = { ...prev, enabled }
      persistAlarm(next)
      return next
    })

    if (
      enabled &&
      typeof Notification !== 'undefined' &&
      typeof Notification.requestPermission === 'function'
    ) {
      try {
        await Notification.requestPermission()
      } catch {
        // Ignorar errores si el navegador bloquea el prompt
      }
    }
  }, [])

  const setAlarmTime = useCallback((time: string) => {
    if (!/^\d{2}:\d{2}$/.test(time)) return
    setAlarm((prev) => {
      const next = { ...prev, time }
      persistAlarm(next)
      return next
    })
  }, [])

  // Chequeo periódico en primer plano para disparar notificación local a la hora configurada
  useEffect(() => {
    if (!alarm.enabled || typeof window === 'undefined') return

    const checkAndNotify = () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return

      const now = new Date()
      const todayKey = getTodayDateKey(now)
      if (getCurrentHHMM(now) !== alarm.time) return
      if (hasWrittenToday?.()) return

      try {
        if (localStorage.getItem(ALARM_FIRED_STORAGE_KEY) === todayKey) return
        localStorage.setItem(ALARM_FIRED_STORAGE_KEY, todayKey)
        new Notification('La Llorería — Hora de desahogarte', {
          body: '¿Qué drama te pasó hoy? Contale a La Gotita.',
          icon: '/logo.png',
        })
      } catch {
        // Ignorar errores de notificación en entornos restringidos
      }
    }

    checkAndNotify()
    const timer = window.setInterval(checkAndNotify, 30_000)
    return () => window.clearInterval(timer)
  }, [alarm.enabled, alarm.time, hasWrittenToday])

  return {
    alarm,
    setAlarmEnabled,
    setAlarmTime,
  }
}

export default useAlarm
