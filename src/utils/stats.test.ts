import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  calculateStats,
  clearStoredStats,
  countWords,
  getStoredStats,
  recordStat,
  type StatRecord,
} from './stats'

describe('utils/stats', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('devuelve métricas en cero cuando no hay registros', () => {
    expect(calculateStats([])).toEqual({
      volumen: '0 ml',
      dramaPromedio: '0.0',
      rachaActiva: '0 días',
    })
  })

  it('calcula el volumen como 5 ml base + 1 ml cada 5 palabras y formatea en ml o L', () => {
    expect(countWords('hola mundo cruel hoy si')).toBe(5)

    const small: StatRecord[] = [
      { timestamp: Date.now(), wordCount: 5, dramaScore: 6 }, // 5 + 1 = 6 ml
      { timestamp: Date.now(), wordCount: 14, dramaScore: 8 }, // 5 + 2 = 7 ml
    ]
    expect(calculateStats(small).volumen).toBe('13 ml')

    const large: StatRecord[] = Array.from({ length: 200 }, () => ({
      timestamp: Date.now(),
      wordCount: 5,
      dramaScore: 5,
    })) // 200 * 6 = 1200 ml -> 1.2 L
    expect(calculateStats(large).volumen).toBe('1.2 L')
  })

  it('calcula el drama promedio con un decimal', () => {
    const records: StatRecord[] = [
      { timestamp: Date.now(), wordCount: 3, dramaScore: 7.5 },
      { timestamp: Date.now(), wordCount: 3, dramaScore: 8.0 },
    ]
    expect(calculateStats(records).dramaPromedio).toBe('7.8')
  })

  it('calcula la racha activa contando días consecutivos hacia atrás desde hoy o ayer', () => {
    const now = new Date(2026, 11, 7, 14, 0, 0).getTime()
    const dayMs = 86_400_000

    // Solo hoy -> 1 día
    expect(
      calculateStats([{ timestamp: now, wordCount: 2, dramaScore: 5 }], now).rachaActiva,
    ).toBe('1 día')

    // Hoy y ayer -> 2 días
    expect(
      calculateStats(
        [
          { timestamp: now, wordCount: 2, dramaScore: 5 },
          { timestamp: now - dayMs, wordCount: 2, dramaScore: 5 },
          { timestamp: now - dayMs * 3, wordCount: 2, dramaScore: 5 },
        ],
        now,
      ).rachaActiva,
    ).toBe('2 días')

    // Ayer y anteayer (hoy todavía no escribió) -> racha sigue activa: 2 días
    expect(
      calculateStats(
        [
          { timestamp: now - dayMs, wordCount: 2, dramaScore: 5 },
          { timestamp: now - dayMs * 2, wordCount: 2, dramaScore: 5 },
        ],
        now,
      ).rachaActiva,
    ).toBe('2 días')

    // Hace 2 días (pasó más de 1 día sin escribir) -> 0 días
    expect(
      calculateStats([{ timestamp: now - dayMs * 2, wordCount: 2, dramaScore: 5 }], now)
        .rachaActiva,
    ).toBe('0 días')
  })

  it('persiste y limpia registros en localStorage', () => {
    recordStat('Me clavó el visto hace tres horas', 8.5, 1000)
    expect(getStoredStats()).toEqual([{ timestamp: 1000, wordCount: 7, dramaScore: 8.5 }])

    clearStoredStats()
    expect(getStoredStats()).toEqual([])
  })

  it('tolera datos corruptos en localStorage', () => {
    localStorage.setItem('lloreria_stats', '{no-json')
    expect(getStoredStats()).toEqual([])
    vi.restoreAllMocks()
  })
})
