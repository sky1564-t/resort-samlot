const resortDateFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Phnom_Penh',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

// use the resort calendar date regardless of the visitor's timezone.
export function resortToday(now = new Date()) {
  const parts = resortDateFormat.formatToParts(now)
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type)?.value).join('-')
}

// validate date-only values using UTC so daylight saving cannot affect stay length.
function utcDay(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
  const instant = Date.parse(value)
  return Number.isFinite(instant) && new Date(instant).toISOString().slice(0, 10) === value ? instant : NaN
}

export function addStayDays(value: string, days: number) {
  const instant = utcDay(value)
  return Number.isFinite(instant) ? new Date(instant + days * 86_400_000).toISOString().slice(0, 10) : ''
}

export function stayNights(start: string, end: string) {
  return (utcDay(end) - utcDay(start)) / 86_400_000
}
