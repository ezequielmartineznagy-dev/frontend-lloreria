import { SESSIONS_STORAGE_KEY } from '../hooks/useChatSessions'
import { PROFILE_STORAGE_KEY } from '../hooks/useUserProfile'
import { STATS_STORAGE_KEY } from './stats'

const THEME_STORAGE_KEY = 'la-lloreria-theme'
const WEEKLY_REPORT_STORAGE_KEY = 'lloreria_weekly_report'

export interface BackupPayload {
  version: number
  exportedAt: string
  data: {
    [SESSIONS_STORAGE_KEY]?: unknown[]
    [STATS_STORAGE_KEY]?: unknown[]
    [PROFILE_STORAGE_KEY]?: Record<string, unknown>
    [THEME_STORAGE_KEY]?: 'light' | 'dark' | 'system'
    [WEEKLY_REPORT_STORAGE_KEY]?: Record<string, unknown>
  }
}

function getLocalDateStamp(): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function safeParseJson<T>(raw: string | null): T | undefined {
  if (!raw) return undefined
  try {
    return JSON.parse(raw) as T
  } catch {
    return undefined
  }
}

export function buildBackupPayload(): BackupPayload {
  const sessions = safeParseJson<unknown[]>(localStorage.getItem(SESSIONS_STORAGE_KEY))
  const stats = safeParseJson<unknown[]>(localStorage.getItem(STATS_STORAGE_KEY))
  const profile = safeParseJson<Record<string, unknown>>(localStorage.getItem(PROFILE_STORAGE_KEY))
  const weeklyReport = safeParseJson<Record<string, unknown>>(
    localStorage.getItem(WEEKLY_REPORT_STORAGE_KEY),
  )
  const theme = localStorage.getItem(THEME_STORAGE_KEY)

  const data: BackupPayload['data'] = {}
  if (Array.isArray(sessions)) data[SESSIONS_STORAGE_KEY] = sessions
  if (Array.isArray(stats)) data[STATS_STORAGE_KEY] = stats
  if (profile && typeof profile === 'object') data[PROFILE_STORAGE_KEY] = profile
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    data[THEME_STORAGE_KEY] = theme
  }
  if (weeklyReport && typeof weeklyReport === 'object') {
    data[WEEKLY_REPORT_STORAGE_KEY] = weeklyReport
  }

  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data,
  }
}

export function exportBackup(): void {
  const payload = buildBackupPayload()
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `lloreria-backup-${getLocalDateStamp()}.json`
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function validateBackupObject(parsed: unknown): parsed is BackupPayload {
  if (typeof parsed !== 'object' || parsed === null) return false
  const obj = parsed as Partial<BackupPayload>
  if (typeof obj.data !== 'object' || obj.data === null || Array.isArray(obj.data)) return false

  const data = obj.data
  const hasAnyKey =
    SESSIONS_STORAGE_KEY in data ||
    STATS_STORAGE_KEY in data ||
    PROFILE_STORAGE_KEY in data ||
    THEME_STORAGE_KEY in data ||
    WEEKLY_REPORT_STORAGE_KEY in data

  if (!hasAnyKey) return false

  if (data[SESSIONS_STORAGE_KEY] !== undefined && !Array.isArray(data[SESSIONS_STORAGE_KEY])) {
    return false
  }
  if (data[STATS_STORAGE_KEY] !== undefined && !Array.isArray(data[STATS_STORAGE_KEY])) {
    return false
  }
  if (
    data[PROFILE_STORAGE_KEY] !== undefined &&
    (typeof data[PROFILE_STORAGE_KEY] !== 'object' ||
      data[PROFILE_STORAGE_KEY] === null ||
      Array.isArray(data[PROFILE_STORAGE_KEY]))
  ) {
    return false
  }
  if (
    data[THEME_STORAGE_KEY] !== undefined &&
    data[THEME_STORAGE_KEY] !== 'light' &&
    data[THEME_STORAGE_KEY] !== 'dark' &&
    data[THEME_STORAGE_KEY] !== 'system'
  ) {
    return false
  }

  return true
}

export async function importBackup(
  file: File,
  onRestoreComplete?: () => void,
): Promise<boolean> {
  let parsed: unknown
  try {
    const text = await file.text()
    parsed = JSON.parse(text)
  } catch {
    throw new Error('El archivo no es un JSON válido.')
  }

  if (!validateBackupObject(parsed)) {
    throw new Error('El archivo no tiene un formato de copia de seguridad válido de La Llorería.')
  }

  const confirmed = window.confirm(
    '¿Querés restaurar esta copia de seguridad? Esto reemplazará tus chats, perfil y estadísticas actuales.',
  )
  if (!confirmed) return false

  const { data } = parsed
  if (data[SESSIONS_STORAGE_KEY] !== undefined) {
    localStorage.setItem(SESSIONS_STORAGE_KEY, JSON.stringify(data[SESSIONS_STORAGE_KEY]))
  }
  if (data[STATS_STORAGE_KEY] !== undefined) {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(data[STATS_STORAGE_KEY]))
  }
  if (data[PROFILE_STORAGE_KEY] !== undefined) {
    localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(data[PROFILE_STORAGE_KEY]))
  }
  if (data[THEME_STORAGE_KEY] !== undefined) {
    localStorage.setItem(THEME_STORAGE_KEY, data[THEME_STORAGE_KEY])
  }
  if (data[WEEKLY_REPORT_STORAGE_KEY] !== undefined) {
    localStorage.setItem(
      WEEKLY_REPORT_STORAGE_KEY,
      JSON.stringify(data[WEEKLY_REPORT_STORAGE_KEY]),
    )
  }

  if (onRestoreComplete) {
    onRestoreComplete()
  } else {
    window.location.reload()
  }

  return true
}
