export interface StayLine {
  accommodation_type: number
  quantity: number
  adults: number
  children: number
}

export interface StaySelection {
  check_in: string | null
  check_out: string | null
  lines: StayLine[]
  extras: string[]
  food?: Array<{ item: number; quantity: number }>
}

export interface StayQuote {
  quote_token: string
  check_in: string | null
  check_out: string | null
  nights: number
  lines: Array<StayLine & { name: string; nightly_rate: string; subtotal: string }>
  extras: Array<{ id: string; name: string; subtotal: string }>
  accommodation_subtotal?: string
  dining_subtotal?: string
  food?: Array<{ name: string; quantity: number; subtotal: string }>
  total: string
  currency: string
}
