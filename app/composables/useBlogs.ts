// app/composables/useBlogs.ts
import type { PaginatedResponse } from '~/composables/useApi'

export interface BlogPostItem {
  id: number
  title: string
  slug: string
  excerpt: string
  content?: string
  featured_image: string | null
  featured_video?: string | null
  is_published: boolean
  published_at: string | null
}

export const useBlogs = () => {
  const { client } = useApi()

  const getBlogs = async (): Promise<BlogPostItem[]> => {
    const res = await client<BlogPostItem[] | PaginatedResponse<BlogPostItem>>('/blog/')
    if (Array.isArray(res)) return res
    return Array.isArray(res?.results) ? res.results : []
  }

  const getBlogBySlug = async (slug: string): Promise<BlogPostItem | null> => {
    if (!slug) return null
    return await client<BlogPostItem>(`/blog/${encodeURIComponent(slug)}/`)
  }

  const createBlog = async (formData: FormData): Promise<BlogPostItem> => {
    return await client<BlogPostItem>('/blog/', {
      method: 'POST',
      body: formData,
    })
  }

  const updateBlog = async (slugOrId: string | number, formData: FormData): Promise<BlogPostItem> => {
    return await client<BlogPostItem>(`/blog/${encodeURIComponent(String(slugOrId))}/`, {
      method: 'PATCH',
      body: formData,
    })
  }

  const deleteBlog = async (slugOrId: string | number): Promise<void> => {
    await client<void>(`/blog/${encodeURIComponent(String(slugOrId))}/`, {
      method: 'DELETE',
    })
  }

  return {
    getBlogs,
    getBlogBySlug,
    createBlog,
    updateBlog,
    deleteBlog,
  }
}