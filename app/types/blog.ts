// app/types/blog.ts
export interface BlogPost {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  title: string
  slug: string
  excerpt: string
  content?: string
  featured_image: string | null
  featured_video?: string | null
  is_published: boolean
  published_at: string | null
  created_at?: string
  updated_at?: string
}
