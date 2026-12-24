export interface StayLine {
  accommodation_type: number
  quantity: number
  adults: number
  children: number
}

export interface MealSchedule {
  method: 'dine_in' | 'room_service'
  date: string
  time: string
}

export interface StaySelection {
  check_in: string | null
  check_out: string | null
  lines: StayLine[]
  extras: string[]
  food?: Array<{ item: number; quantity: number }>
  meal?: MealSchedule
}

export interface StayQuote {
  quote_token: string
  payment_methods?: string[]
  check_in: string | null
  check_out: string | null
  nights: number
  lines: Array<StayLine & { name: string; nightly_rate: string; subtotal: string }>
  extras: Array<{ id: string; name: string; subtotal: string }>
  accommodation_subtotal?: string
  dining_subtotal?: string
  food?: Array<{ item?: number; unit_price?: string; name: string; quantity: number; subtotal: string }>
  total: string
  currency: string
}

export interface CheckoutConfirmation {
  booking_code: string
  price_snapshot?: Partial<StayQuote>
  total_amount: string
  accommodation_subtotal?: string
  dining_subtotal?: string
  dining_status?: 'received' | 'preparing' | 'ready' | 'completed' | null
  meal?: MealSchedule | null
  settlement_status?: string
  payment_attempt?: { method: string; status: string; expires_at: string; qr_payload: string } | null
  status?: string
}
