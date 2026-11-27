<!-- Blog Detail Template -->
<script setup lang="ts">
import type { BlogPostItem } from '~/composables/useBlogs'

const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))
const { getBlogBySlug } = useBlogs()

const { data: post, pending, error } = await useAsyncData<BlogPostItem | null>(
  () => `blog-post-${slug.value}`,
  () => getBlogBySlug(slug.value),
  {
    watch: [slug],
    default: () => null,
  }
)

useHead(() => ({
  title: post.value?.title
    ? `${post.value.title} | Samlot Diamond Resort`
    : 'Journal Article | Samlot Diamond Resort',
}))
</script>

<template>
  <div>
    <section class="relative h-[60vh] overflow-hidden">
      <img
        :src="post?.featured_image || '/picture/34.jpg'"
        :alt="post?.title || 'Blog'"
        class="absolute inset-0 h-full w-full object-cover"
      >

      <div class="absolute inset-0 bg-black/50" />

      <div class="relative flex h-full items-center justify-center text-center text-white">
        <div>
          <p class="mb-4 uppercase tracking-[6px] text-[#D4AF37]">
            Article
          </p>

          <h1 class="font-['Cinzel'] text-5xl md:text-7xl">
            {{ post?.title || slug }}
          </h1>
        </div>
      </div>
    </section>

    <section class="bg-white py-24">
      <div class="mx-auto max-w-4xl px-6">
        <div v-if="pending" class="space-y-4">
          <div class="h-10 w-2/3 animate-pulse rounded bg-neutral-200" />
          <div class="h-4 w-full animate-pulse rounded bg-neutral-200" />
          <div class="h-4 w-5/6 animate-pulse rounded bg-neutral-200" />
        </div>

        <div v-else-if="error || !post" class="space-y-4 text-neutral-600">
          <h2 class="font-['Cinzel'] text-3xl text-neutral-900">
            Article Not Found
          </h2>
          <p class="leading-8">
            This journal article is unavailable or has not been published yet.
          </p>
        </div>

        <template v-else>
          <h2 class="mb-8 font-['Cinzel'] text-5xl">
            {{ post.title }}
          </h2>

          <video
            v-if="post.featured_video"
            :src="post.featured_video"
            controls
            preload="metadata"
            class="mb-8 w-full rounded-2xl bg-black"
          />

          <div class="space-y-6 leading-8 text-neutral-600 whitespace-pre-line">
            <p v-if="post.excerpt" class="font-medium text-neutral-800">
              {{ post.excerpt }}
            </p>
            <p>{{ post.content }}</p>
          </div>
        </template>
      </div>
    </section>
  </div>
</template>