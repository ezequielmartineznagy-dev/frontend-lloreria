import { describe, expect, it } from 'vitest'
import { splitReplyIntoBubbles } from './chatCadence'

describe('utils/chatCadence', () => {
  it('mantiene una sola burbuja cuando hay una sola oración', () => {
    expect(splitReplyIntoBubbles('Qué drama barato.')).toEqual(['Qué drama barato.'])
  })

  it('divide en máximo 2 burbujas cuando hay 2 o más oraciones', () => {
    expect(
      splitReplyIntoBubbles('Tres horas de visto. ¿Ya le revisaste la última conexión? Contame todo.'),
    ).toEqual([
      'Tres horas de visto.',
      '¿Ya le revisaste la última conexión? Contame todo.',
    ])
  })
})
