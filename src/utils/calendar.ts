export function buildDailyReminderIcs(time: string): string {
  const [rawHour = '20', rawMinute = '00'] = time.split(':')
  const hour = rawHour.padStart(2, '0')
  const minute = rawMinute.padStart(2, '0')

  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const dtStart = `${y}${m}${d}T${hour}${minute}00`

  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//La Lloreria//Alarma de Desahogo//ES',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:la-lloreria-alarm-${y}${m}${d}@lalloreria.app`,
    `DTSTAMP:${y}${m}${d}T000000Z`,
    `DTSTART:${dtStart}`,
    'RRULE:FREQ=DAILY',
    'SUMMARY:Hora de desahogarte en La Llorería',
    'DESCRIPTION:Contale a La Gotita qué drama te pasó hoy.',
    'BEGIN:VALARM',
    'TRIGGER:-PT0M',
    'ACTION:DISPLAY',
    'DESCRIPTION:Hora de desahogarte en La Llorería',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n')
}

export function downloadDailyReminderIcs(time: string): void {
  const content = buildDailyReminderIcs(time)
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'la-lloreria-recordatorio.ics'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
