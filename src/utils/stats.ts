export interface StatRecord {
  timestamp: number
  wordCount: number
  dramaScore: number
}

export interface CalculatedStats {
  volumen: string
  dramaPromedio: string
  rachaActiva: string
}

export const STATS_STORAGE_KEY = 'lloreria_stats'

export function countWords(text: string): number {
  const trimmed = text.trim()
  if (!trimmed) return 0
  return trimmed.split(/\s+/).filter(Boolean).length
}

function toLocalDateKey(dateInput: number | Date): string {
  const d = typeof dateInput === 'number' ? new Date(dateInput) : new Date(dateInput.getTime())
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getStoredStats(): StatRecord[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(STATS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []

    return parsed.filter(
      (item): item is StatRecord =>
        typeof item === 'object' &&
        item !== null &&
        typeof (item as StatRecord).timestamp === 'number' &&
        Number.isFinite((item as StatRecord).timestamp) &&
        typeof (item as StatRecord).wordCount === 'number' &&
        Number.isFinite((item as StatRecord).wordCount) &&
        typeof (item as StatRecord).dramaScore === 'number' &&
        Number.isFinite((item as StatRecord).dramaScore),
    )
  } catch {
    return []
  }
}

export function saveStoredStats(records: StatRecord[]): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(STATS_STORAGE_KEY, JSON.stringify(records))
  } catch {
    // Ignorar errores de almacenamiento (cuota o modo privado)
  }
}

export function recordStat(text: string, dramaScore: number, timestamp = Date.now()): StatRecord[] {
  const safeScore = Number.isFinite(dramaScore) ? Math.min(10, Math.max(1, dramaScore)) : 5
  const next: StatRecord[] = [
    ...getStoredStats(),
    {
      timestamp,
      wordCount: countWords(text),
      dramaScore: safeScore,
    },
  ]
  saveStoredStats(next)
  return next
}

export function clearStoredStats(): void {
  if (typeof window === 'undefined') return
  try {
    localStorage.removeItem(STATS_STORAGE_KEY)
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function calculateStats(records: StatRecord[], now = Date.now()): CalculatedStats {
  if (records.length === 0) {
    return {
      volumen: '0 ml',
      dramaPromedio: '0.0',
      rachaActiva: '0 días',
    }
  }

  // Volumen: 5 ml base por mensaje + 1 ml por cada 5 palabras
  const totalMl = records.reduce(
    (acc, r) => acc + 5 + Math.floor(Math.max(0, r.wordCount) / 5),
    0,
  )
  const volumen = totalMl < 1000 ? `${totalMl} ml` : `${(totalMl / 1000).toFixed(1)} L`

  // Drama promedio con 1 decimal
  const totalDrama = records.reduce((acc, r) => acc + r.dramaScore, 0)
  const dramaPromedio = (totalDrama / records.length).toFixed(1)

  // Racha activa en días calendario locales consecutivos
  const uniqueDates = new Set(records.map((r) => toLocalDateKey(r.timestamp)))
  const cursor = new Date(now)
  const todayKey = toLocalDateKey(cursor)

  cursor.setDate(cursor.getDate() - 1)
  const yesterdayKey = toLocalDateKey(cursor)

  let streak = 0
  if (uniqueDates.has(todayKey) || uniqueDates.has(yesterdayKey)) {
    const checkDate = new Date(now)
    if (!uniqueDates.has(todayKey)) {
      checkDate.setDate(checkDate.getDate() - 1)
    }

    while (uniqueDates.has(toLocalDateKey(checkDate))) {
      streak += 1
      checkDate.setDate(checkDate.getDate() - 1)
    }
  }

  const rachaActiva = streak === 1 ? '1 día' : `${streak} días`

  return {
    volumen,
    dramaPromedio,
    rachaActiva,
  }
}
