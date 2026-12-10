<!-- app/pages/admin/blog/index.vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { BlogPost } from '~/types/blog'

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Blog Posts',
})

const { client } = useApi()
const { createBlog, updateBlog, deleteBlog } = useBlogs()

const { data: posts, pending, refresh } = await useAsyncData<BlogPost[]>(
  'admin-blog-posts',
  async () => {
    try {
      const res: any = await client('/cms/blog/', { query: { all: 'true' } })
      return Array.isArray(res) ? res : (res?.results || [])
    } catch {
      try {
        const res: any = await client('/blog/')
        return Array.isArray(res) ? res : (res?.results || [])
      } catch {
        return []
      }
    }
  },
  { default: () => [] }
)

const showModal = ref(false)
const saving = ref(false)
const editingId = ref<number | string | null>(null)
const editingSlug = ref<string | null>(null)
const errorMessage = ref('')

const form = reactive({
  title: '',
  excerpt: '',
  content: '',
  is_published: true,
  imageFile: null as File | null,
  imagePreview: '',
})

const revokePreview = () => {
  if (form.imagePreview.startsWith('blob:')) {
    URL.revokeObjectURL(form.imagePreview)
  }
}

const openCreateModal = () => {
  revokePreview()
  editingId.value = null
  editingSlug.value = null
  form.title = ''
  form.excerpt = ''
  form.content = ''
  form.is_published = true
  form.imageFile = null
  form.imagePreview = ''
  errorMessage.value = ''
  showModal.value = true
}

const openEditModal = (post: BlogPost) => {
  revokePreview()
  editingId.value = post.id ?? null
  editingSlug.value = post.slug
  form.title = post.title
  form.excerpt = post.excerpt || ''
  form.content = post.content || ''
  form.is_published = post.is_published
  form.imageFile = null
  form.imagePreview = post.featured_image || ''
  errorMessage.value = ''
  showModal.value = true
}

const onFileChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  revokePreview()
  form.imageFile = file
  form.imagePreview = URL.createObjectURL(file)
}

const extractErrorMessage = (err: any): string => {
  const data = err?.data || err?.response?._data
  if (typeof data === 'string') return data
  if (data && typeof data === 'object') {
    if (data.detail) return String(data.detail)
    const firstKey = Object.keys(data)[0]
    if (firstKey) {
      const val = data[firstKey]
      return `${firstKey}: ${Array.isArray(val) ? val.join(', ') : String(val)}`
    }
  }
  return err?.message || 'Failed to save blog post.'
}

const handleSubmit = async () => {
  if (saving.value) return
  errorMessage.value = ''
  if (!form.title.trim()) {
    errorMessage.value = 'Article title is required.'
    return
  }

  const formData = new FormData()
  formData.append('title', form.title.trim())
  formData.append('excerpt', form.excerpt.trim())
  formData.append('content', form.content.trim())
  formData.append('is_published', String(form.is_published))
  if (form.imageFile) {
    formData.append('featured_image', form.imageFile)
  }

  saving.value = true
  try {
    if (editingId.value !== null || editingSlug.value) {
      await updateBlog(editingId.value ?? String(editingSlug.value), formData)
    } else {
      await createBlog(formData)
    }
    showModal.value = false
    await refresh()
  } catch (err: any) {
    errorMessage.value = extractErrorMessage(err)
  } finally {
    saving.value = false
  }
}

const handleDelete = async (post: BlogPost) => {
  if (!confirm(`Delete article "${post.title}"?`)) return
  try {
    await deleteBlog(post.id ?? post.slug)
    await refresh()
  } catch (err: any) {
    alert(extractErrorMessage(err))
  }
}

onUnmounted(revokePreview)
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Journal &amp; Blog Posts</h2>
        <p class="text-sm text-slate-500">Publish stories, travel guides, and resort announcements.</p>
      </div>
      <button
        type="button"
        @click="openCreateModal"
        class="rounded-full bg-[#1D3527] px-6 py-2.5 text-sm font-semibold text-[#D4AF37] hover:bg-[#2b4e38] cursor-pointer"
      >
        + New Article
      </button>
    </div>

    <div v-if="pending" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <div v-for="n in 3" :key="n" class="h-72 animate-pulse rounded-2xl bg-slate-200" />
    </div>

    <div v-else-if="posts.length" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <article
        v-for="post in posts"
        :key="post.id"
        class="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
      >
        <div class="relative h-44 bg-slate-100">
          <ResponsiveImage
            v-if="post.featured_image"
            :src="post.featured_image"
            :variants="post.image_variants"
            sizes="96px"
            :alt="post.title"
            class="h-full w-full object-cover"
          />
          <span
            :class="[
              'absolute right-3 top-3 rounded-full px-3 py-1 text-xs font-semibold',
              post.is_published ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
            ]"
          >
            {{ post.is_published ? 'Published' : 'Draft' }}
          </span>
        </div>

        <div class="flex flex-1 flex-col p-5">
          <h3 class="font-serif text-lg font-bold text-slate-900">{{ post.title }}</h3>
          <p class="mt-2 flex-1 text-sm text-slate-600 line-clamp-2">
            {{ post.excerpt || 'No excerpt.' }}
          </p>

          <div class="mt-4 flex gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              @click="openEditModal(post)"
              class="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Edit
            </button>
            <button
              type="button"
              @click="handleDelete(post)"
              class="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 cursor-pointer"
            >
              Delete
            </button>
          </div>
        </div>
      </article>
    </div>

    <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
      No blog articles created yet.
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div class="mb-5 flex items-center justify-between">
          <h3 class="font-serif text-xl font-bold text-[#1D3527]">
            {{ editingSlug ? 'Edit Article' : 'New Article' }}
          </h3>
          <button type="button" @click="showModal = false" class="text-slate-400 hover:text-slate-700 cursor-pointer">✕</button>
        </div>

        <div v-if="errorMessage" class="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate-700">Title</label>
            <input v-model="form.title" type="text" required class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
          </div>

          <div>
            <label class="mb-1 block text-xs font-medium text-slate-700">Excerpt</label>
            <textarea v-model="form.excerpt" rows="2" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-medium text-slate-700">Article Content</label>
            <textarea v-model="form.content" rows="6" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>

          <div>
            <label class="mb-1 block text-xs font-medium text-slate-700">Featured Image</label>
            <input type="file" accept="image/*" @change="onFileChange" class="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <img v-if="form.imagePreview" :src="form.imagePreview" alt="Preview" class="mt-3 h-40 w-full rounded-xl object-cover">
          </div>

          <label class="flex items-center gap-2 text-sm font-medium text-slate-700">
            <input v-model="form.is_published" type="checkbox" class="accent-[#1D3527]">
            Publish immediately
          </label>

          <div class="flex justify-end gap-3 pt-4">
            <button type="button" @click="showModal = false" class="rounded-lg border border-slate-300 px-4 py-2 text-sm cursor-pointer">Cancel</button>
            <button
              type="submit"
              :disabled="saving"
              class="rounded-lg bg-[#1D3527] px-5 py-2 text-sm font-semibold text-[#D4AF37] disabled:opacity-60 cursor-pointer"
            >
              {{ saving ? 'Saving...' : editingSlug ? 'Update Article' : 'Publish Article' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
