export interface QuickStartChip {
  id: string
  label: string
  prompt: string
}

export const QUICK_START_POOL: QuickStartChip[] = [
  {
    id: 'dia-insoportable',
    label: 'Día insoportable',
    prompt: 'Tuve un día de mierda y necesito descargarme un rato.',
  },
  {
    id: 'clavaron-visto',
    label: 'Me clavaron el visto',
    prompt: 'Me clavaron el visto y ya me estoy haciendo la cabeza.',
  },
  {
    id: 'sobrepensando',
    label: 'Sobrepensando',
    prompt: 'No puedo parar de sobrepensar boludeces.',
  },
  {
    id: 'bardo-laburo',
    label: 'Bardo en el laburo',
    prompt: 'No aguanto más a la gente de mi trabajo/facultad.',
  },
  {
    id: 'paja-todo',
    label: 'Me da paja todo',
    prompt: 'Hoy tengo cero energía y me da paja absoluta todo.',
  },
  {
    id: 'me-pelee',
    label: 'Me peleé',
    prompt: 'Me acabo de pelear y necesito contarle a alguien antes de explotar.',
  },
  {
    id: 'traigo-chisme',
    label: 'Traigo chisme',
    prompt: 'Vengo con un drama fresco de primera mano, ¿estás lista?',
  },
  {
    id: 'colapso-mental',
    label: 'Colapso mental',
    prompt: 'Siento que tengo mil cosas encima y no doy más.',
  },
  {
    id: 'gente-infumable',
    label: 'Gente infumable',
    prompt: 'Hoy la paciencia con la humanidad me llegó a cero.',
  },
  {
    id: 'necesito-bardeo',
    label: 'Necesito que me bardees',
    prompt: 'Vengo a que me pongas los pies en la tierra porque estoy haciendo drama al pedo.',
  },
]

function pickOne(options: string[], rng = Math.random): string {
  return options[Math.floor(rng() * options.length)] ?? options[0]
}

export function getContextualSubtitle(now = new Date(), rng = Math.random): string {
  const hour = now.getHours()
  const day = now.getDay() // 0 = Dom, 1 = Lun, 5 = Vie, 6 = Sáb

  if (hour >= 0 && hour <= 5) {
    return pickOne(
      [
        '¿Despierto a esta hora? Seguro estás sobrepensando.',
        'Nada bueno pasa después de las 12, contame.',
      ],
      rng,
    )
  }

  if (hour >= 6 && hour <= 11) {
    if (day === 1) {
      return 'Lunes otra vez. Arrancamos mal, ¿no?'
    }
    return 'Recién arranca el día y ya venís a quejarte.'
  }

  if (hour >= 12 && hour <= 19) {
    return pickOne(
      [
        'A ver quién te arruinó la tarde hoy.',
        'Soltalo antes de que te haga mal.',
      ],
      rng,
    )
  }

  // 20:00 - 23:59
  if (day === 5 || day === 6) {
    return '¿Todos de joda y vos acá con una gota? Contame.'
  }
  return 'Balance del día: ¿cuánta gente te sacó de quicio?'
}

export function pickRandomChips(count = 4, rng = Math.random): QuickStartChip[] {
  const copy = [...QUICK_START_POOL]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy.slice(0, count)
}
