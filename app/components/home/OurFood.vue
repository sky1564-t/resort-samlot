<!-- app/components/OurFood.vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { ref, computed } from 'vue'
import type { GalleryImage } from '~/types/gallery'

const R2_URL = 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
const { getOurFood, getGallery } = useApi()

const normalizeImageUrl = (raw: unknown): string => {
  if (!raw || typeof raw !== 'string') return ''
  let url = raw.trim()
  while (url.startsWith('https://https://')) url = url.replace('https://https://', 'https://')
  while (url.startsWith('http://https://')) url = url.replace('http://https://', 'https://')
  if (/^https?:\/\//i.test(url)) return url
  return `${R2_URL}/${url.replace(/^\/+/, '')}`
}

const { data: foodItems } = await useAsyncData<Array<GalleryImage & { image: string }>>(
  'public-ourfood',
  async () => {
    try {
      const primary = await getOurFood(false)
      const source =
        Array.isArray(primary) && primary.length > 0
          ? primary
          : await getGallery('food')
      const list = Array.isArray(source) ? source : ((source as any)?.results || [])
      return list
        .filter((item: any) => item?.is_active !== false)
        .sort((a: any, b: any) => (a?.order ?? 0) - (b?.order ?? 0))
        .map((item: any) => ({
          ...item,
          image_variants: item.image_variants,
          image: normalizeImageUrl(item?.image || item?.url || item?.media_url)
        }))
        .filter((item: any) => Boolean(item.image))
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const showAllMobile = ref(false)

</script>

<template>
  <section v-if="foodItems.length" class="resort-wrap showcase">
    <div class="collection-heading">
      <div><p>Food gallery</p><h2>At the resort table</h2></div>
    </div>
    <div class="food-photos" :class="{ expanded: showAllMobile }">
      <NuxtLink v-for="item in foodItems" :key="item.id" to="/rooms#full-menu"
        :aria-label="item.title ? 'Browse menu ? ' + item.title : 'Browse menu'"
        class="highlight-card relative overflow-hidden rounded-xl bg-black/5">
        <ResponsiveImage :src="item.image" :variants="item.image_variants"
          sizes="(min-width: 1024px) 33vw, 50vw" :alt="item.title || ''"
          loading="lazy" decoding="async" class="absolute inset-0 size-full object-cover" />
      </NuxtLink>
    </div>
    <button v-if="foodItems.length > 4" type="button" class="mt-4 min-h-11 font-semibold lg:hidden"
      :aria-expanded="showAllMobile" @click="showAllMobile = !showAllMobile">
      {{ showAllMobile ? 'Show fewer photos' : 'Show all photos' }}
    </button>
  </section>
</template>

<style scoped>
.food-photos {
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
.food-photos a { aspect-ratio: 4 / 5 }
@media (max-width: 1023px) {
  .food-photos:not(.expanded) a:nth-child(n+5) { display: none }
}
@media (min-width: 1024px) {
  .food-photos { display: flex; height: clamp(320px, 32vw, 480px) }
  .food-photos a { flex: 1; min-width: 0; transition: flex .45s ease }
  .food-photos a:is(:hover, :focus-visible) { flex: 2 }
}
</style>
