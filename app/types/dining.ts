export type DiningStatus = 'received' | 'preparing' | 'ready' | 'completed'

export interface StaffDiningOrder {
  reference: string
  status: DiningStatus
  created_at: string
  status_updated_at: string | null
  booking_id: number | null
  booking_status: string | null
  accommodation_payment_status: string | null
  dining_payment_status: string
  can_prepare: boolean
  first_name: string
  last_name: string
  phone: string
  email: string
  notes: string
  fulfillment_method: string
  scheduled_for: string | null
  service_booking_reference: string | null
  service_unit_number: string | null
  subtotal: string
  lines: { id: number; name: string; quantity: number; subtotal: string }[]
}
