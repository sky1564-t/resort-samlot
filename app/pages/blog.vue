<!-- app/pages/blog/index.vue -->
<script setup lang="ts">
import type { BlogPostItem } from '~/composables/useBlogs'

useHead({
  title: 'Journal & Stories | Samlot Diamond Resort',
})

const { getHeroByPage } = useApi()
const { getBlogs } = useBlogs()

const { data: hero } = await useAsyncData('hero-blog', async () => {
  try {
    return await getHeroByPage('blog')
  } catch {
    return null
  }
})

const { data: posts, pending } = await useAsyncData<BlogPostItem[]>(
  'public-blog-posts',
  async () => {
    try {
      return await getBlogs()
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const formatDate = (iso: string | null) => {
  if (!iso) return ''
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return iso
  return parsed.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })
}
</script>

<template>
  <div class="min-h-screen bg-[#F8F7F4] text-neutral-900">
    <!-- Hero -->
    <section class="relative h-[65vh] overflow-hidden bg-neutral-950">
      <img
        :src="hero?.background_image || '/picture/34.jpg'"
        :alt="hero?.title || 'Resort Journal'"
        class="absolute inset-0 h-full w-full object-cover opacity-80"
      >
      <div class="absolute inset-0 bg-black/50" />

      <div class="relative flex h-full items-center justify-center px-6 text-center text-white">
        <div class="max-w-3xl">
          <p class="mb-4 text-xs uppercase tracking-[6px] text-[#D4AF37]">
            {{ hero?.eyebrow || 'Stories & Updates' }}
          </p>
          <h1 class="font-['Cinzel'] text-5xl md:text-7xl">
            {{ hero?.title || 'Resort Journal' }}
          </h1>
          <p class="mx-auto mt-5 max-w-xl text-sm text-white/80 md:text-base">
            {{ hero?.description || 'Seasonal harvest notes, mountain guides, and stories from Samlot Diamond Resort.' }}
          </p>
        </div>
      </div>
    </section>

    <!-- Blog Grid -->
    <section class="mx-auto max-w-7xl px-6 py-24">
      <div v-if="pending" class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 3" :key="n" class="h-96 animate-pulse rounded-3xl bg-neutral-200" />
      </div>

      <div v-else-if="posts.length" class="grid gap-8 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="post in posts"
          :key="post.id"
          class="flex flex-col overflow-hidden rounded-3xl bg-white shadow-md transition hover:-translate-y-1 hover:shadow-xl"
        >
          <div class="h-56 w-full bg-neutral-100">
            <img
              :src="post.featured_image || '/picture/34.jpg'"
              :alt="post.title"
              class="h-full w-full object-cover"
            >
          </div>

          <div class="flex flex-1 flex-col p-6">
            <p v-if="post.published_at" class="mb-2 text-xs uppercase tracking-widest text-[#D4AF37]">
              {{ formatDate(post.published_at) }}
            </p>

            <h2 class="font-['Cinzel'] text-2xl font-semibold text-[#1D3527]">
              {{ post.title }}
            </h2>

            <p class="mt-3 flex-1 text-sm leading-relaxed text-neutral-600 line-clamp-3">
              {{ post.excerpt }}
            </p>

            <div class="mt-6 border-t border-neutral-100 pt-4">
              <NuxtLink
                :to="`/blog/${post.slug}`"
                class="text-xs font-semibold uppercase tracking-widest text-[#1D3527] hover:text-[#D4AF37]"
              >
                Read Article →
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="py-16 text-center text-neutral-500">
        No articles published yet.
      </div>
    </section>
  </div>
</template>