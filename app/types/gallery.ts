// app/types/gallery.ts
export interface GalleryImage {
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
  order: number
  is_active: boolean
  created_at?: string
}