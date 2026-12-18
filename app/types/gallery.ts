// app/types/gallery.ts
export type GalleryProcessingStatus = 'pending' | 'processing' | 'ready' | 'failed'

export interface GalleryVariant {
  url: string
  width: number
  height: number
  format: string
  bytes: number
}

export interface GalleryImage {
  image_variants?: GalleryVariant[]
  id: number
  title: string
  description?: string
  category: 'food' | 'rooms' | 'nature' | 'pool' | 'events' | 'videos'
  category_label?: string
  type?: 'image' | 'video'
  media_type?: 'image' | 'video'
  image: string | null
  video?: string | null
  url?: string | null
  media_url?: string | null
  processing_status?: GalleryProcessingStatus | null
  thumbnail_url?: string | null
  poster_url?: string | null
  variants?: GalleryVariant[]
  order: number
  is_active: boolean
  created_at?: string
}
