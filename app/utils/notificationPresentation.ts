import { addStayDays, resortToday } from './stayDates'

export const notificationCategories = {
  booking: { label: 'Bookings', tone: 'bg-blue-100 text-blue-900', icon: 'M4 19V5m16 14v-6H4m3 0V8h5v5m0-4h4a4 4 0 0 1 4 4' },
  payment: { label: 'Payments', tone: 'bg-emerald-100 text-emerald-900', icon: 'M3 6h18v12H3zm0 4h18M7 14h3' },
  dining: { label: 'Dining', tone: 'bg-amber-100 text-amber-900', icon: 'M4 18h16M6 15v-2a6 6 0 0 1 12 0v2M12 7V5' },
  refund: { label: 'Refunds', tone: 'bg-violet-100 text-violet-900', icon: 'M8 7 4 11l4 4m-4-4h11a4 4 0 0 1 0 8h-2' },
  system: { label: 'System', tone: 'bg-slate-100 text-slate-800', icon: 'M18 8a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8m-8 11a2 2 0 0 0 4 0' },
}

export function categoryStyle(category: string) {
  return notificationCategories[category as keyof typeof notificationCategories] ?? notificationCategories.system
}

const zone = 'Asia/Phnom_Penh'
const time = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: zone })
const date = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: zone })

export const alertTime = (source: string) => time.format(new Date(source))

export function alertDay(source: string) {
  const instant = new Date(source)
  const local = resortToday(instant)
  const today = resortToday()
  if (local === today) return 'Today'
  if (local === addStayDays(today, -1)) return 'Yesterday'
  return date.format(instant)
}

// keep reference and receipt fields readable while preserving plain-text messages.
export function alertContent(message: string) {
  const fields: { label: string; value: string }[] = []
  const paragraphs: string[] = []
  for (const line of message.split(/\r?\n/)) {
    if (!line.trim()) continue
    const field = /^([A-Za-z][A-Za-z ]{0,29}):\s+(.+)$/.exec(line)
    if (field?.[1] && field[2]) fields.push({ label: field[1], value: field[2] })
    else paragraphs.push(line)
  }
  return { fields, paragraphs }
}

export const deliveryLabel = (status: string) => (<Record<string, string>>{
  pending: 'Queued', processing: 'Sending', sent: 'Sent', failed: 'Failed', cancelled: 'Cancelled',
})[status] || status

export const deliveryTone = (status: string) => (<Record<string, string>>{
  sent: 'bg-emerald-100 text-emerald-900',
  failed: 'bg-red-100 text-red-900',
  pending: 'bg-amber-100 text-amber-900',
  processing: 'bg-blue-100 text-blue-900',
})[status] || 'bg-slate-100 text-slate-800'
