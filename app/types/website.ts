// app/types/website.ts
export type { HeroSection } from './hero'

export interface ContactInquiry {
  id: number
  name: string
  phone: string
  email: string
  inquiry: string
  check_in: string | null
  check_out: string | null
  message: string
  status: 'new' | 'read' | 'replied' | 'archived'
  created_at: string
}

export interface RestaurantItem {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  name: string
  category: 'breakfast' | 'khmer' | 'western' | 'drinks' | 'dessert'
  description: string
  price: number | string
  image: string | null
  is_featured: boolean
  is_active: boolean
  order: number
  created_at?: string
}

export interface SpecialOffer {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  title: string
  badge: string
  description: string
  discount_text: string
  valid_until: string | null
  image: string | null
  is_active: boolean
  order: number
  created_at?: string
}

export interface ResortEvent {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  title: string
  category: string
  description: string
  event_date: string | null
  capacity: string
  image: string | null
  is_active: boolean
  order: number
  created_at?: string
}
