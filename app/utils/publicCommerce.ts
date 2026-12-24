interface Offer {
  id: number
  is_active: boolean
  is_verified?: boolean
  valid_until?: string | null
  title: string
  description: string
}

// require explicit approval because active alone does not verify an offer
export function publicOffers(rows: Offer[], today: string) {
  return rows.filter(row => {
    if (row.is_active !== true || row.is_verified !== true || !row.title?.trim()) return false
    const end = row.valid_until
    if (end == null) return true
    return /^\d{4}-\d{2}-\d{2}$/.test(end) && end >= today
      && Number.isFinite(Date.parse(end)) && new Date(end).toISOString().slice(0, 10) === end
  }).map(({ id, title, description }) => ({ id, title, description }))
}

// accept only the identifier formats understood by the stay and menu quote
export function validCartId(line: { id: string | number, itemType?: string }) {
  if (!line || !['string', 'number'].includes(typeof line.id)) return false
  const id = String(line.id)
  if (/^offer-/i.test(id)) return false
  if (line.itemType !== 'food' && line.itemType !== 'stay') return true
  const key = line.itemType === 'stay' ? /^stay-([1-9]\d*)$/.exec(id)?.[1] : id
  return !!key && /^[1-9]\d*$/.test(key) && Number.isSafeInteger(Number(key))
}

// keep uncertain inventory separate from confirmed sellouts
export function needsInquiry(status?: string) {
  return status === 'unreconciled' || status === 'inventory_review'
}

export const inquiryMessage = 'Please contact the resort to check availability.'

// translate internal inventory errors from the public quote and reservation endpoints
export function guestMessage(message: string) {
  return /inventory is awaiting reconciliation|overlapping bookings require inventory review/i.test(message)
    ? inquiryMessage : message
}
