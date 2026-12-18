<!-- app/pages/gallery.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onActivated, onUnmounted } from 'vue'
import { useHead } from '#imports'
import GalleryVideoTile from '~/components/GalleryVideoTile.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import {
  GALLERY_FILTER_TABS,
  GALLERY_TILE_SIZES,
  getPinterestAspectClass,
  type GalleryCategory,
  type GalleryMediaItem,
} from '~/composables/useGallery'

useHead({
  title: 'The Moments | Samlot Diamond Resort',
})

const COLUMN_COUNT = 4
const ROW_COUNT = 3
const PREVIEW_LIMIT = COLUMN_COUNT * ROW_COUNT // 12 items (4 cols x 3 rows)
const EXPLORE_BATCH_SIZE = 12

const {
  loadedMap,
  markLoaded,
  filterByCategory,
  loadGallery,
} = useGallery()

const mediaFilter = ref<GalleryCategory>('all')
const currentIndex = ref<number | null>(null)
const exploreLimit = ref(EXPLORE_BATCH_SIZE)

const gallery = computed(() => filterByCategory(mediaFilter.value))
const previewGallery = computed(() => gallery.value.slice(0, PREVIEW_LIMIT))
const remainingCount = computed(() => Math.max(0, gallery.value.length - PREVIEW_LIMIT))

// 4-column x 3-row Pinterest masonry distribution (staggered heights, zero jump)
const masonryColumns = computed(() => {
  const cols: Array<Array<{ item: GalleryMediaItem; index: number }>> = Array.from(
    { length: COLUMN_COUNT },
    () => []
  )
  previewGallery.value.forEach((item, index) => {
    cols[index % COLUMN_COUNT]!.push({ item, index })
  })
  return cols
})

const activeMedia = computed(() =>
  currentIndex.value === null ? null : (gallery.value[currentIndex.value] ?? null)
)

const allMoreItems = computed(() => {
  if (currentIndex.value === null) return []
  return gallery.value
    .map((item, index) => ({ item, index }))
    .filter((media) => media.index !== currentIndex.value)
})

const visibleMoreItems = computed(() => allMoreItems.value.slice(0, exploreLimit.value))
const remainingMoreCount = computed(() =>
  Math.max(0, allMoreItems.value.length - visibleMoreItems.value.length)
)

const moreMasonryColumns = computed(() => {
  const cols: Array<Array<{ item: GalleryMediaItem; index: number }>> = Array.from(
    { length: COLUMN_COUNT },
    () => []
  )
  visibleMoreItems.value.forEach((entry, idx) => {
    cols[idx % COLUMN_COUNT]!.push(entry)
  })
  return cols
})

const scrollToContent = () => {
  setTimeout(() => {
    document.getElementById('gallery-content')?.scrollIntoView({ behavior: 'smooth' })
  }, 50)
}

const openDetailView = (index: number) => {
  currentIndex.value = index
  scrollToContent()
}

const closeDetailView = () => {
  currentIndex.value = null
  scrollToContent()
}

const nextMedia = () => {
  const idx = currentIndex.value
  const total = gallery.value.length
  if (idx === null || total === 0) return
  currentIndex.value = (idx + 1) % total
}

const prevMedia = () => {
  const idx = currentIndex.value
  const total = gallery.value.length
  if (idx === null || total === 0) return
  currentIndex.value = (idx - 1 + total) % total
}

const handleKeydown = (e: KeyboardEvent) => {
  if (currentIndex.value === null) return
  if (e.key === 'Escape') closeDetailView()
  else if (e.key === 'ArrowRight') nextMedia()
  else if (e.key === 'ArrowLeft') prevMedia()
}

watch(mediaFilter, () => {
  currentIndex.value = null
  exploreLimit.value = EXPLORE_BATCH_SIZE
})

watch(currentIndex, () => {
  exploreLimit.value = EXPLORE_BATCH_SIZE
})

onMounted(async () => {
  window.addEventListener('keydown', handleKeydown)
  await loadGallery()
})

onActivated(async () => {
  await loadGallery(true)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="min-h-screen bg-white pt-28 md:pt-32 pb-16 md:pb-24 font-['Inter',sans-serif]">
    <div id="gallery-content" class="scroll-mt-24">
      <!-- 4-Column x 3-Row Pinterest Masonry Preview (12 Items) -->
      <div v-show="currentIndex === null">
        <section class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
          <div class="mb-8 sm:mb-10 text-center">
            <h1 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-neutral-900">
              The Moments at Samlot Diamond
            </h1>
            <p class="mx-auto mt-3 max-w-2xl text-xs sm:text-sm md:text-base text-neutral-600">
              Real mornings above the sea of clouds, golden milk fruit harvests, and fireside nights
            </p>

            <!-- Category filters -->
            <div class="mt-6 flex flex-wrap items-center justify-center gap-2 sm:gap-2.5">
              <button
                v-for="tab in GALLERY_FILTER_TABS"
                :key="tab.value"
                type="button"
                @click="mediaFilter = tab.value"
                :class="[
                  'rounded-full px-4 sm:px-5 py-1.5 sm:py-2 text-xs sm:text-sm font-medium transition-all duration-200 cursor-pointer border',
                  mediaFilter === tab.value
                    ? 'bg-[#17362D] text-white border-[#17362D] shadow-sm'
                    : 'bg-white text-neutral-700 border-neutral-300 hover:border-[#17362D] hover:text-[#17362D]',
                ]"
              >
                {{ tab.label }}
              </button>
            </div>
          </div>

          <!-- 4-Column Pinterest Masonry (3 Items per Column = 12 Total) -->
          <div class="grid grid-cols-2 items-start gap-3 sm:gap-4 lg:grid-cols-4">
            <div
              v-for="(col, colIdx) in masonryColumns"
              :key="colIdx"
              class="flex min-w-0 flex-col gap-3 sm:gap-4"
            >
              <button
                v-for="entry in col"
                :key="entry.item.id ?? `${entry.item.src}-${entry.index}`"
                type="button"
                :aria-label="entry.item.type === 'video' ? `Play ${entry.item.title}` : undefined"
                :class="[
                  'group relative w-full overflow-hidden rounded-2xl cursor-zoom-in bg-neutral-100 shadow-sm',
                  getPinterestAspectClass(entry.index),
                ]"
                @click="openDetailView(entry.index)"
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
                    'h-full w-full object-cover transition-all duration-500 ease-out group-hover:scale-105',
                    loadedMap[entry.item.src] ? 'opacity-100' : 'opacity-0',
                  ]"
                />

                <GalleryVideoTile
                  v-else
                  :key="entry.item.src"
                  :src="entry.item.src"
                  :poster="entry.item.poster"
                  :enabled="currentIndex === null"
                />

                <div class="absolute inset-0 bg-black/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />
              </button>
            </div>
          </div>

          <!-- See More & Explore -> Opens Dedicated Next Page -->
          <div class="mt-10 sm:mt-12 flex justify-center">
            <NuxtLink
              :to="{ path: '/gallery-explore', query: mediaFilter !== 'all' ? { category: mediaFilter } : {} }"
              class="inline-flex items-center gap-2.5 rounded-full bg-[#17362D] px-8 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#D4AF37] shadow-[0_8px_20px_-6px_rgba(23,54,45,0.45)] transition hover:bg-[#1f473b] hover:shadow-[0_10px_24px_-6px_rgba(23,54,45,0.55)]"
            >
              <span>See More </span>
            </NuxtLink>
          </div>
        </section>
      </div>

      <!-- Detail View (Video Muted) -->
      <div v-if="activeMedia" class="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 pt-2">
        <div class="relative w-full bg-neutral-100 flex items-center justify-center min-h-[50vh] sm:min-h-[70vh] lg:min-h-[80vh] rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.08)] group">
          <button
            type="button"
            class="absolute top-3 sm:top-6 left-3 sm:left-6 z-20 flex h-10 w-10 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-white/90 text-neutral-800 hover:bg-white transition-colors shadow-md backdrop-blur-sm cursor-pointer"
            @click="closeDetailView"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-5 h-5 sm:w-6 sm:h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
          </button>

          <img
            v-if="activeMedia.type === 'image'"
            :src="activeMedia.src"
            :alt="activeMedia.title"
            class="w-full h-full max-h-[80vh] object-contain"
          />

          <video
            v-else
            :key="activeMedia.src"
            :src="activeMedia.src"
            class="w-full h-full max-h-[80vh] object-contain"
            :poster="activeMedia.poster"
            controls
            muted
            autoplay
            loop
            playsinline
          />

          <button
            type="button"
            @click="prevMedia"
            class="hidden sm:flex absolute left-4 top-1/2 -translate-y-1/2 z-10 h-12 w-12 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/45 backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
          </button>

          <button
            type="button"
            @click="nextMedia"
            class="hidden sm:flex absolute right-4 top-1/2 -translate-y-1/2 z-10 h-12 w-12 items-center justify-center rounded-full bg-black/25 text-white hover:bg-black/45 backdrop-blur-md transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
          >
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" class="w-6 h-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
            </svg>
          </button>
        </div>

        <!-- More to Explore (4-Column Pinterest Masonry) -->
        <div class="mt-12 sm:mt-16 pt-8 sm:pt-12 border-t border-neutral-200">
          <h3 class="font-['Cinzel'] text-xl sm:text-2xl md:text-3xl mb-6 sm:mb-8 text-neutral-900 text-center">
            More to Explore
          </h3>

          <div class="grid grid-cols-2 items-start gap-3 sm:gap-4 lg:grid-cols-4">
            <div
              v-for="(col, colIdx) in moreMasonryColumns"
              :key="colIdx"
              class="flex min-w-0 flex-col gap-3 sm:gap-4"
            >
              <button
                v-for="media in col"
                :key="media.item.id ?? `${media.item.src}-${media.index}`"
                type="button"
                :aria-label="media.item.type === 'video' ? `Play ${media.item.title}` : undefined"
                :class="[
                  'group relative w-full overflow-hidden rounded-2xl cursor-zoom-in bg-neutral-100 shadow-sm',
                  getPinterestAspectClass(media.index),
                ]"
                @click="openDetailView(media.index)"
              >
                <ResponsiveImage
                  v-if="media.item.type === 'image'"
                  :src="media.item.thumbnail || media.item.src"
                  :variants="media.item.variants"
                  :fallback="media.item.src"
                  :sizes="GALLERY_TILE_SIZES"
                  :alt="media.item.title"
                  class="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  loading="lazy"
                  decoding="async"
                />

                <GalleryVideoTile v-else :key="media.item.src" :src="media.item.src" :poster="media.item.poster" />

                <div class="absolute inset-0 bg-black/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />
              </button>
            </div>
          </div>

          <div v-if="remainingMoreCount > 0" class="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              @click="exploreLimit += EXPLORE_BATCH_SIZE"
              class="rounded-full bg-[#17362D] px-7 py-3 text-xs sm:text-sm font-medium text-white shadow-sm transition hover:bg-[#1f473b] cursor-pointer"
            >
              Load More
            </button>

            <NuxtLink
              :to="{ path: '/gallery-explore', query: mediaFilter !== 'all' ? { category: mediaFilter } : {} }"
              class="rounded-full border border-neutral-300 bg-white px-6 py-3 text-xs sm:text-sm font-medium text-neutral-800 transition hover:bg-neutral-50"
            >
              Explore All Page →
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
