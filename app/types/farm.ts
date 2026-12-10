// app/types/farm.ts
export interface FarmFeature {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  title: string
  description: string
  image: string
  button_text: string
  button_link: string
  order: number
  is_active: boolean
  created_at?: string
  updated_at?: string
}
