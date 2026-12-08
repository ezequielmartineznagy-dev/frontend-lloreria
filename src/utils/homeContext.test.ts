import { describe, expect, it } from 'vitest'
import { getContextualSubtitle, pickRandomChips, QUICK_START_POOL } from './homeContext'

describe('utils/homeContext', () => {
  it('devuelve saludo de madrugada entre 00:00 y 05:59', () => {
    const res = getContextualSubtitle(new Date(2026, 11, 7, 2, 30), () => 0)
    expect(res).toBe('¿Despierto a esta hora? Seguro estás sobrepensando.')
  })

  it('distingue lunes a la mañana del resto de los días', () => {
    // 2026-12-07 es lunes
    expect(getContextualSubtitle(new Date(2026, 11, 7, 9, 0))).toBe(
      'Lunes otra vez. Arrancamos mal, ¿no?',
    )
    // 2026-12-08 es martes
    expect(getContextualSubtitle(new Date(2026, 11, 8, 9, 0))).toBe(
      'Recién arranca el día y ya venís a quejarte.',
    )
  })

  it('devuelve saludo de tarde entre 12:00 y 19:59', () => {
    const res = getContextualSubtitle(new Date(2026, 11, 8, 16, 0), () => 0)
    expect(res).toBe('A ver quién te arruinó la tarde hoy.')
  })

  it('distingue viernes/sábado a la noche del resto de los días', () => {
    // 2026-12-11 es viernes
    expect(getContextualSubtitle(new Date(2026, 11, 11, 22, 0))).toBe(
      '¿Todos de joda y vos acá con una gota? Contame.',
    )
    // 2026-12-08 es martes
    expect(getContextualSubtitle(new Date(2026, 11, 8, 22, 0))).toBe(
      'Balance del día: ¿cuánta gente te sacó de quicio?',
    )
  })

  it('selecciona 4 píldoras únicas del pool de 10', () => {
    expect(QUICK_START_POOL).toHaveLength(10)
    const picked = pickRandomChips(4)
    expect(picked).toHaveLength(4)
    expect(new Set(picked.map((c) => c.id)).size).toBe(4)
  })
})
