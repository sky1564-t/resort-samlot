<!-- app/pages/gallery-explore.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useHead } from '#imports'
import GalleryVideoTile from '~/components/GalleryVideoTile.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import {
  GALLERY_FILTER_TABS,
  GALLERY_TILE_SIZES,
  getPinterestAspectClass,
  galleryMediaKey,
  type GalleryCategory,
  type GalleryMediaItem,
} from '~/composables/useGallery'

useHead({
  title: 'Explore All Moments | Samlot Diamond Resort',
})

const route = useRoute()
const COLUMN_COUNT = 4

const {
  loadedMap,
  markLoaded,
  filterByCategory,
  loadGallery,
} = useGallery()

const initialCat = String(route.query.category || 'all') as GalleryCategory
const mediaFilter = ref<GalleryCategory>(
  GALLERY_FILTER_TABS.some((t) => t.value === initialCat) ? initialCat : 'all'
)
const currentKey = ref<string | null>(null)

const slots = computed(() => filterByCategory(mediaFilter.value, true))
const gallery = computed(() => slots.value.filter(item => !item.unavailable))
const currentIndex = computed(() => gallery.value.findIndex(item => galleryMediaKey(item) === currentKey.value))

const masonryColumns = computed(() => {
  const cols: Array<Array<{ item: GalleryMediaItem; index: number }>> = Array.from(
    { length: COLUMN_COUNT },
    () => []
  )
  slots.value.forEach((item, index) => {
    cols[index % COLUMN_COUNT]!.push({ item, index })
  })
  return cols
})

const activeMedia = computed(() =>
  gallery.value[currentIndex.value] ?? null
)

const closeLightbox = () => {
  currentKey.value = null
}

// skip reserved slots while moving between playable lightbox items.
const nextMedia = () => {
  const idx = currentIndex.value
  const total = gallery.value.length
  if (idx < 0 || total === 0) return
  currentKey.value = galleryMediaKey(gallery.value[(idx + 1) % total]!)
}

const prevMedia = () => {
  const idx = currentIndex.value
  const total = gallery.value.length
  if (idx < 0 || total === 0) return
  currentKey.value = galleryMediaKey(gallery.value[(idx - 1 + total) % total]!)
}

const handleKeydown = (e: KeyboardEvent) => {
  if (!activeMedia.value) return
  if (e.key === 'Escape') closeLightbox()
  else if (e.key === 'ArrowRight') nextMedia()
  else if (e.key === 'ArrowLeft') prevMedia()
}

watch(mediaFilter, () => {
  closeLightbox()
})

onMounted(async () => {
  window.addEventListener('keydown', handleKeydown)
  await loadGallery()
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
const { msg, translated } = useResortLanguage()
</script>

<template>
  <div class="min-h-screen bg-resort-ivory pt-28 md:pt-32 pb-16 md:pb-24 font-['Inter',sans-serif]">
    <section class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
      <!-- Top Header -->
      <div class="mb-8 flex flex-col gap-4 border-b border-resort-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-resort-forest">
            Samlot Diamond Resort
          </p>
          <h1 class="mt-1 font-['Cinzel'] text-3xl sm:text-4xl font-medium text-resort-ink">
            {{ msg('ExploreAllMoments') }}
          </h1>
        </div>

        <NuxtLink
          to="/gallery"
          class="text-xs font-semibold uppercase tracking-wider text-resort-forest transition hover:text-resort-forest"
        >
          {{ msg('BackToHighlights') }}
        </NuxtLink>
      </div>

      <!-- Category Filters -->
      <div class="mb-8 flex flex-wrap items-center gap-2 sm:gap-2.5">
        <button
          v-for="tab in GALLERY_FILTER_TABS"
          :key="tab.value"
          type="button"
          @click="mediaFilter = tab.value"
          :class="[
            'rounded-full px-4 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer border',
            mediaFilter === tab.value
              ? 'bg-resort-forest text-white border-resort-forest shadow-sm'
              : 'bg-resort-surface text-resort-ink border-neutral-300 hover:border-resort-forest hover:text-resort-forest',
          ]"
        >
          {{ translated(tab.label) }}
        </button>
      </div>

      <!-- 4-Column Pinterest Masonry (All Items, Off-Screen Skipped Until Scroll) -->
      <div class="grid grid-cols-2 items-start gap-3 sm:gap-4 lg:grid-cols-4">
        <div
          v-for="(col, colIdx) in masonryColumns"
          :key="colIdx"
          class="flex min-w-0 flex-col gap-3 sm:gap-4"
        >
          <button
            v-for="entry in col"
            :key="galleryMediaKey(entry.item)"
            type="button"
            :disabled="entry.item.unavailable"
            :aria-label="entry.item.unavailable ? 'Video unavailable' : entry.item.type === 'video' ? `Play ${entry.item.title}` : undefined"
            :class="[
              'masonry-card group relative w-full overflow-hidden rounded-2xl cursor-zoom-in bg-neutral-100 shadow-sm',
              getPinterestAspectClass(entry.index),
            ]"
            @click="currentKey = galleryMediaKey(entry.item)"
          >
            <ResponsiveImage
              v-if="entry.item.type === 'image'"
              :src="entry.item.thumbnail || entry.item.src"
              :variants="entry.item.variants"
              :fallback="entry.item.src"
              :sizes="GALLERY_TILE_SIZES"
              :alt="entry.item.title"
              :loading="entry.index < 8 ? 'eager' : 'lazy'"
              :fetchpriority="entry.index < 4 ? 'high' : 'auto'"
              decoding="async"
              @load="markLoaded(entry.item.src)"
              :class="[
                'h-full w-full object-cover transition-opacity duration-300',
                loadedMap[entry.item.src] ? 'opacity-100' : 'opacity-0',
              ]"
            />

            <GalleryVideoTile
              v-else-if="!entry.item.unavailable"
              :key="entry.item.src"
              :src="entry.item.src"
              :poster="entry.item.poster"
              :enabled="!activeMedia"
            />

            <div class="absolute inset-0 bg-black/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />
          </button>
        </div>
      </div>
    </section>

    <!-- Lightbox Modal (Muted Video) -->
    <div
      v-if="activeMedia"
      class="fixed inset-0 z-[1200] flex items-center justify-center bg-black/90 p-4 backdrop-blur-sm"
      @click.self="closeLightbox"
    >
      <button
        type="button"
        :aria-label="msg('Close')"
        @click="closeLightbox"
        class="absolute right-5 top-5 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
      >
        ✕
      </button>

      <button
        type="button"
        :aria-label="msg('Previous')"
        @click="prevMedia"
        class="absolute left-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:left-8"
      >
        ‹
      </button>

      <div class="max-h-[85vh] max-w-5xl overflow-hidden rounded-2xl bg-black shadow-2xl">
        <img
          v-if="activeMedia.type === 'image'"
          :src="activeMedia.src"
          :alt="activeMedia.title"
          class="max-h-[82vh] w-auto object-contain"
        />
        <video
          v-else
          :key="activeMedia.src"
          :src="activeMedia.src"
          class="max-h-[82vh] w-auto object-contain"
          :poster="activeMedia.poster"
          controls
          muted
          autoplay
          loop
          playsinline
          preload="metadata"
        />
      </div>

      <button
        type="button"
        :aria-label="msg('Next')"
        @click="nextMedia"
        class="absolute right-4 flex h-11 w-11 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 sm:right-8"
      >
        ›
      </button>
    </div>
  </div>
</template>

<style scoped>
.masonry-card {
  content-visibility: auto;
  contain-intrinsic-size: 320px;
}
</style>
