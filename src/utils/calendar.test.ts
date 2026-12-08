import { describe, expect, it } from 'vitest'
import { buildDailyReminderIcs } from './calendar'

describe('utils/calendar', () => {
  it('genera un archivo .ics recurrente diario con la hora configurada', () => {
    const ics = buildDailyReminderIcs('21:30')
    expect(ics).toContain('BEGIN:VCALENDAR')
    expect(ics).toContain('RRULE:FREQ=DAILY')
    expect(ics).toContain('T213000')
    expect(ics).toContain('SUMMARY:Hora de desahogarte en La Llorería')
    expect(ics).toContain('BEGIN:VALARM')
    expect(ics).toContain('END:VCALENDAR')
  })
})
