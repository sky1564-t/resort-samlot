import type { RestaurantItem } from './website'

// the public menu includes order rules and cms category keys
export interface MenuProduct extends Omit<RestaurantItem, 'category' | 'price' | 'order'> {
  category: string
  price: number | string | null
  url?: string | null
  media_url?: string | null
  min_order?: number | string | null
  lead_time?: string
  leadTime?: string
  availability?: string
  season_status?: string | null
  is_orderable?: boolean
}
