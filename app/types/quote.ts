export interface StayLine {
  accommodation_type: number
  quantity: number
  adults: number
  children: number
}

export interface StaySelection {
  check_in: string
  check_out: string
  lines: StayLine[]
  extras: string[]
}

export interface StayQuote {
  quote_token: string
  check_in: string
  check_out: string
  nights: number
  lines: Array<StayLine & { name: string; nightly_rate: string; subtotal: string }>
  extras: Array<{ id: string; name: string; subtotal: string }>
  total: string
  currency: string
}
