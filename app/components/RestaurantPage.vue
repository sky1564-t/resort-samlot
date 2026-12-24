<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { MenuProduct } from '~/types/menuProduct'

const config = useRuntimeConfig()
const r2BaseUrl = String(
  config.public.r2Url || 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
).replace(/\/+$/, '')

// normalize menu and banner image paths
const normalizeImageUrl = (raw?: string | null): string => {
  if (!raw) return ''
  let url = String(raw).trim()
  while (url.startsWith('https://https://')) {
    url = url.replace('https://https://', 'https://')
  }
  while (url.startsWith('http://https://')) {
    url = url.replace('http://https://', 'https://')
  }
  if (url.startsWith('https//')) {
    url = url.replace('https//', 'https://')
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) {
    return url
  }
  return `${r2BaseUrl}/${url.replace(/^\/+/, '')}`
}

const { getRestaurantItems, getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-restaurant', async () => {
  try {
    return await getHeroByPage('restaurant')
  } catch {
    return null
  }
})

const heroImage = computed(() =>
  normalizeImageUrl(hero.value?.background_image)
)

// fetch once for both sections
const { data: items, pending, error, refresh } = await useAsyncData('public-restaurant-items', async () => {
  const menu: MenuProduct[] = await getRestaurantItems()
  return menu.filter(item => item.is_active !== false).map(item => ({
    ...item, image: normalizeImageUrl(item.url || item.media_url || item.image),
  }))
}, { default: () => [] })

// keep category filters independent
const collections = computed(() => menuCollections(items.value))
</script>

<template>
  <div class="pt-24 bg-resort-ivory text-resort-ink">
    <section v-if="hero?.title || hero?.background_image" class="mx-auto max-w-7xl px-4 pt-4 sm:px-6 lg:px-8">
      <p v-if="hero.eyebrow" :lang="contentLanguage(hero.eyebrow)">{{ hero.eyebrow }}</p>
      <h2 v-if="hero.title" :lang="contentLanguage(hero.title)">{{ hero.title }}</h2>
      <ResponsiveImage v-if="hero.background_image" :src="heroImage" :variants="hero.image_variants"
        sizes="(min-width: 1280px) 1200px, 100vw" alt="" class="mt-4 max-h-80 w-full rounded-2xl object-cover" />
    </section>
    <MenuCollection v-for="collection in collections" :id="collection.anchor" :key="collection.anchor"
      :title="collection.title" :items="collection.products" :pending="pending" :failed="!!error" @retry="refresh()" />
  </div>
</template>
