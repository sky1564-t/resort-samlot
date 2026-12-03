<!-- app/components/BlogPage.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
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

const selectedCategory = ref<string>('all')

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

const getPostCategory = (post: BlogPostItem): string => {
  const item: any = post
  return String(item?.category || item?.tag || 'Journal').trim()
}

const categories = computed(() => {
  const set = new Set<string>()
  for (const post of posts.value || []) {
    const cat = getPostCategory(post)
    if (cat) set.add(cat)
  }
  return ['all', ...Array.from(set)]
})

const filteredPosts = computed(() => {
  const list = posts.value || []
  if (selectedCategory.value === 'all') return list
  return list.filter(
    (post) => getPostCategory(post).toLowerCase() === selectedCategory.value.toLowerCase()
  )
})

const featuredPost = computed(() => filteredPosts.value[0] ?? null)
const remainingPosts = computed(() => filteredPosts.value.slice(1))
</script>

<template>
  <div class="min-h-screen bg-[#FAF9F6] text-neutral-900">
    <!-- Dark Editorial Hero -->
    <section class="relative h-[58vh] min-h-[380px] overflow-hidden bg-[#1D1D1B]">
      <img
        :src="hero?.background_image || '/picture/34.jpg'"
        :alt="hero?.title || 'Resort Journal'"
        class="h-full w-full object-cover opacity-45 grayscale"
      >
      <div class="absolute inset-0 bg-gradient-to-b from-black/55 via-black/45 to-black/65" />

      <div class="relative flex h-full items-center justify-center px-6 text-center text-white">
        <div class="max-w-3xl">
          <p class="mb-3 font-['Cinzel'] text-xs uppercase tracking-[5px] text-[#D4AF37]">
            {{ hero?.eyebrow || 'Stories & Updates' }}
          </p>
          <h1 class="font-['Cinzel'] text-4xl sm:text-6xl md:text-7xl tracking-wide">
            {{ hero?.title || 'The Resort Journal' }}
          </h1>
          <p class="mx-auto mt-4 max-w-xl text-xs sm:text-sm uppercase tracking-[2.5px] text-white/80 leading-relaxed">
            {{ hero?.description || 'Seasonal harvest notes, mountain guides, and stories from Samlot Diamond Resort.' }}
          </p>
        </div>
      </div>
    </section>

    <!-- Editorial Category Filter Bar ("Browse the journal:") -->
    <div class="border-b border-neutral-200/90 bg-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-6 py-4">
        <span class="font-serif italic text-base sm:text-lg text-neutral-700">
          Browse the journal :
        </span>
        <button
          v-for="cat in categories"
          :key="cat"
          type="button"
          @click="selectedCategory = cat"
          :class="[
            'text-[11px] font-semibold uppercase tracking-[2.5px] pb-1 border-b-2 transition-colors cursor-pointer',
            selectedCategory === cat
              ? 'border-[#1D3527] text-[#1D3527]'
              : 'border-transparent text-neutral-500 hover:text-neutral-900',
          ]"
        >
          {{ cat === 'all' ? 'All Posts' : cat }}
        </button>
      </div>
    </div>

    <!-- Main Editorial Content -->
    <section class="mx-auto max-w-6xl px-4 sm:px-6 py-14 sm:py-20">
      <div v-if="pending" class="grid gap-8 md:grid-cols-3">
        <div v-for="n in 3" :key="n" class="h-96 animate-pulse bg-neutral-200" />
      </div>

      <div v-else-if="filteredPosts.length" class="space-y-20">
        <!-- Lead Feature with Overlapping Badge & White Card -->
        <article v-if="featuredPost" class="relative mx-auto max-w-5xl">
          <div class="grid items-center md:grid-cols-12">
            <div class="relative md:col-span-7 bg-neutral-100">
              <!-- Circular "Read The Latest" Stamp -->
              <div
                class="hidden sm:flex absolute -left-5 -top-5 z-20 h-20 w-20 -rotate-12 items-center justify-center rounded-full bg-[#1F1F1D] text-center text-[9px] font-semibold uppercase tracking-[1.8px] text-white shadow-md leading-tight p-2"
              >
                Read<br>The<br>Latest
              </div>

              <img
                :src="featuredPost.featured_image || '/picture/34.jpg'"
                :alt="featuredPost.title"
                class="aspect-[4/3] w-full object-cover"
              >
            </div>

            <!-- Overlapping White Editorial Box -->
            <div class="relative z-10 bg-white p-7 sm:p-10 md:-ml-12 md:col-span-6 shadow-sm border border-neutral-100">
              <div class="mb-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[2.5px] text-[#9A7B2C]">
                <span>{{ getPostCategory(featuredPost) }}</span>
                <span v-if="featuredPost.published_at" class="text-neutral-300">/</span>
                <span v-if="featuredPost.published_at" class="text-neutral-400">
                  {{ formatDate(featuredPost.published_at) }}
                </span>
              </div>

              <h2 class="font-['Cinzel'] text-2xl sm:text-3xl font-normal uppercase tracking-wide text-neutral-900 leading-snug">
                {{ featuredPost.title }}
              </h2>

              <p class="mt-4 text-xs sm:text-sm leading-relaxed text-neutral-600 line-clamp-4">
                {{ featuredPost.excerpt }}
              </p>

              <div class="mt-6">
                <NuxtLink
                  :to="`/blog/${featuredPost.slug}`"
                  class="inline-block border border-neutral-300 bg-[#FAF9F6] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[2.5px] text-neutral-800 hover:border-neutral-900 hover:bg-neutral-900 hover:text-white transition-colors"
                >
                  Read Post
                </NuxtLink>
              </div>
            </div>
          </div>
        </article>

        <!-- 3-Column Editorial Grid with Side Category Labels -->
        <div v-if="remainingPosts.length" class="grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="post in remainingPosts"
            :key="post.id"
            class="flex flex-col"
          >
            <div class="flex items-stretch gap-2">
              <div class="w-4 shrink-0 flex items-center justify-center select-none">
                <span
                  class="[writing-mode:vertical-rl] rotate-180 text-[9px] font-semibold uppercase tracking-[2.5px] text-neutral-400 whitespace-nowrap"
                >
                  {{ getPostCategory(post) }}
                </span>
              </div>

              <div class="flex-1 aspect-[4/3] overflow-hidden bg-neutral-100">
                <img
                  :src="post.featured_image || '/picture/34.jpg'"
                  :alt="post.title"
                  class="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                >
              </div>
            </div>

            <div class="pl-6 pt-4 flex flex-1 flex-col text-center">
              <p v-if="post.published_at" class="mb-1.5 text-[10px] uppercase tracking-[2px] text-neutral-400">
                {{ formatDate(post.published_at) }}
              </p>

              <h2 class="font-serif text-xl sm:text-2xl text-neutral-900 leading-snug">
                {{ post.title }}
              </h2>

              <p class="mt-2.5 flex-1 text-xs leading-relaxed text-neutral-600 line-clamp-3">
                {{ post.excerpt }}
              </p>

              <div class="mt-5 pt-3">
                <NuxtLink
                  :to="`/blog/${post.slug}`"
                  class="inline-flex items-center gap-2 font-serif italic text-xs text-neutral-800 hover:text-[#9A7B2C] transition-colors"
                >
                  <span>Read More</span>
                  <span class="not-italic text-neutral-400">──&gt;</span>
                </NuxtLink>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div v-else class="py-16 text-center text-neutral-500">
        No articles published yet.
      </div>
    </section>
  </div>
</template>