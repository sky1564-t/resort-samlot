<script setup lang="ts">
import { ref, computed, watch, onMounted, onActivated, onUnmounted } from 'vue'
import { useHead } from '#imports'

useHead({
  title: 'The Moments | Samlot Diamond Resort',
})

type GalleryCategory = 'all' | 'clouds' | 'orchards' | 'stays' | 'video'
type MediaCategory = Exclude<GalleryCategory, 'all' | 'video'>

interface GalleryMediaItem {
  id?: string | number
  type: 'image' | 'video'
  src: string
  title: string
  category?: MediaCategory
}

const R2_URL = 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
const GRID_BATCH_SIZE = 15
const BASE_MASONRY_HEIGHT = 760
const EXPLORE_BATCH_SIZE = 20

const FILTER_TABS: Array<{ value: GalleryCategory; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'clouds', label: 'Sea of Clouds' },
  { value: 'orchards', label: 'Golden Orchards' },
  { value: 'stays', label: 'Tents & Homestay' },
  { value: 'video', label: 'Videos' },
]

// Media helpers
const normalizeMediaUrl = (rawUrl: unknown): string => {
  if (!rawUrl || typeof rawUrl !== 'string') return ''
  let url = rawUrl.trim()

  while (url.startsWith('https://https://')) {
    url = url.replace('https://https://', 'https://')
  }
  while (url.startsWith('http://https://')) {
    url = url.replace('http://https://', 'https://')
  }

  if (/^https?:\/\//i.test(url)) return url
  const cleaned = url.replace(/^\/+/, '').replace(/^media\//i, '')
  return `${R2_URL}/${cleaned}`
}

const withCacheBust = (url: string, version?: string): string => {
  if (!url || !version) return url
  const ts = Date.parse(version)
  if (Number.isNaN(ts)) return url
  return `${url}${url.includes('?') ? '&' : '?'}v=${ts}`
}

const isVideoSource = (url: string, explicitType?: unknown): boolean => {
  if (explicitType === 'video' || explicitType === 'mp4' || explicitType === 'mov') return true
  return /\.(mp4|mov|webm|ogg)(\?.*)?$/i.test(url)
}

const stripQuery = (url: string) => url.split('?')[0]

const inferCategory = (title: string, rawCategory?: unknown): MediaCategory => {
  const text = `${String(rawCategory || '')} ${title}`.toLowerCase()
  if (/cloud|sunset|sunrise|view|mountain|sky|mist|morning|ocean/.test(text)) return 'clouds'
  if (/orchard|fruit|farm|garden|walkway|tree|harvest|nature|tropical/.test(text)) return 'orchards'
  return 'stays'
}

// Base media
const specificMedia: GalleryMediaItem[] = [
  { type: 'image', src: `${R2_URL}/image/f1.jpg`, title: 'Tropical Paradise', category: 'clouds' },
  { type: 'video', src: `${R2_URL}/video/v3.mp4`, title: 'Ocean Views', category: 'clouds' },
  { type: 'image', src: `${R2_URL}/image/f4.jpg`, title: 'Luxury Villa', category: 'stays' },
  { type: 'image', src: `${R2_URL}/image/f8.jpg`, title: 'Evening Dining', category: 'stays' },
  { type: 'image', src: `${R2_URL}/image/f13.jpg`, title: 'Poolside View', category: 'stays' },
  { type: 'video', src: `${R2_URL}/video/v4.mp4`, title: 'Spa Experience', category: 'stays' },
  { type: 'image', src: `${R2_URL}/image/f14.jpg`, title: 'Interior Suite', category: 'stays' },
  { type: 'image', src: `${R2_URL}/image/f17.jpg`, title: 'Garden Walkway', category: 'orchards' },
  { type: 'video', src: `${R2_URL}/video/v5.mp4`, title: 'Resort Activities', category: 'orchards' },
  { type: 'video', src: `${R2_URL}/video/v6.mp4`, title: 'Garden Walkway', category: 'orchards' },
  { type: 'video', src: `${R2_URL}/video/v7.mp4`, title: 'Garden Walkway', category: 'orchards' },
  { type: 'video', src: `${R2_URL}/video/v8.mp4`, title: 'Garden Walkway', category: 'orchards' },
  { type: 'image', src: `${R2_URL}/image/f15.jpg`, title: 'Spa & Wellness', category: 'stays' },
]

const generateSequentialImages = (start: number, end: number): GalleryMediaItem[] => {
  const categories: MediaCategory[] = ['clouds', 'orchards', 'stays']
  const images: GalleryMediaItem[] = []
  for (let i = start; i <= end; i++) {
    images.push({
      type: 'image',
      src: `${R2_URL}/image/${i}.jpg`,
      title: `Resort View ${i}`,
      category: categories[i % categories.length],
    })
  }
  return images
}

const baseGallery: GalleryMediaItem[] = [
  ...specificMedia,
  ...generateSequentialImages(1, 35),
]

// Gallery state
const uploadedMedia = ref<GalleryMediaItem[]>([])
const mediaFilter = ref<GalleryCategory>('all')
const columnCount = ref(5)
const gridLimit = ref(GRID_BATCH_SIZE)
const masonryHeight = ref(BASE_MASONRY_HEIGHT)
const currentIndex = ref<number | null>(null)
const exploreLimit = ref(EXPLORE_BATCH_SIZE)

const gallery = computed<GalleryMediaItem[]>(() => {
  const merged = [...uploadedMedia.value, ...baseGallery]
  const seen = new Set<string>()
  const unique = merged.filter((item) => {
    const key = `${item.type}:${stripQuery(item.src)}`
    if (!item.src || seen.has(key)) return false
    seen.add(key)
    return true
  })

  if (mediaFilter.value === 'all') return unique
  if (mediaFilter.value === 'video') return unique.filter((item) => item.type === 'video')
  return unique.filter(
    (item) => (item.category ?? inferCategory(item.title)) === mediaFilter.value
  )
})

const visibleGallery = computed(() => gallery.value.slice(0, gridLimit.value))
const hasMoreGridItems = computed(() => gridLimit.value < gallery.value.length)

// Distribute items across columns to prevent reflow on Load More
const masonryColumns = computed(() => {
  const cols: Array<Array<{ item: GalleryMediaItem; index: number }>> = Array.from(
    { length: columnCount.value },
    () => []
  )
  visibleGallery.value.forEach((item, index) => {
    cols[index % columnCount.value]!.push({ item, index })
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

// Responsive columns & preloading
const updateColumnCount = () => {
  if (!import.meta.client) return
  const w = window.innerWidth
  if (w >= 1280) columnCount.value = 5
  else if (w >= 1024) columnCount.value = 4
  else if (w >= 640) columnCount.value = 3
  else columnCount.value = 2
}

const preloadedUrls = new Set<string>()

const preloadNextBatch = () => {
  if (!import.meta.client) return
  const nextItems = gallery.value.slice(gridLimit.value, gridLimit.value + GRID_BATCH_SIZE)
  for (const item of nextItems) {
    if (item.type === 'image' && !preloadedUrls.has(item.src)) {
      preloadedUrls.add(item.src)
      const img = new Image()
      img.decoding = 'async'
      img.src = item.src
    }
  }
}

// Actions
const loadMoreGrid = () => {
  gridLimit.value += GRID_BATCH_SIZE
  masonryHeight.value += BASE_MASONRY_HEIGHT
  preloadNextBatch()
}

const seeMore = () => {
  exploreLimit.value += EXPLORE_BATCH_SIZE
}

const showAllMore = () => {
  exploreLimit.value = allMoreItems.value.length
}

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
  if (currentIndex.value === null || !gallery.value.length) return
  currentIndex.value = (currentIndex.value + 1) % gallery.value.length
}

const prevMedia = () => {
  if (currentIndex.value === null || !gallery.value.length) return
  currentIndex.value = (currentIndex.value - 1 + gallery.value.length) % gallery.value.length
}

const handleKeydown = (e: KeyboardEvent) => {
  if (currentIndex.value === null) return
  if (e.key === 'Escape') closeDetailView()
  if (e.key === 'ArrowRight') nextMedia()
  if (e.key === 'ArrowLeft') prevMedia()
}

// API fetch
const loadApiGallery = async () => {
  try {
    const { getGallery } = useApi()
    const res: any = await getGallery()
    const items = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : []

    uploadedMedia.value = items
      .map((row: any, idx: number): GalleryMediaItem | null => {
        if (row?.is_active === false) return null
        const rawSrc =
          row?.media_url || row?.url || row?.video || row?.image || row?.file || row?.src || ''
        const normalized = normalizeMediaUrl(rawSrc)
        if (!normalized) return null

        const version = row?.updated_at || row?.created_at || row?.uploaded_at
        const type: 'image' | 'video' = isVideoSource(normalized, row?.type || row?.media_type)
          ? 'video'
          : 'image'
        const src = type === 'image' ? withCacheBust(normalized, version) : normalized
        const title = row?.title || row?.caption || `Resort Moment ${idx + 1}`

        return {
          id: row?.id ?? `api-${idx}`,
          type,
          src,
          title,
          category: inferCategory(title, row?.category),
        }
      })
      .filter((item: GalleryMediaItem | null): item is GalleryMediaItem => item !== null)

    preloadNextBatch()
  } catch (err) {
    console.error('Failed to load gallery from API:', err)
  }
}

watch(mediaFilter, () => {
  currentIndex.value = null
  gridLimit.value = GRID_BATCH_SIZE
  masonryHeight.value = BASE_MASONRY_HEIGHT
  exploreLimit.value = EXPLORE_BATCH_SIZE
  preloadNextBatch()
})

watch(currentIndex, () => {
  exploreLimit.value = EXPLORE_BATCH_SIZE
})

onMounted(() => {
  updateColumnCount()
  window.addEventListener('resize', updateColumnCount, { passive: true })
  window.addEventListener('keydown', handleKeydown)
  loadApiGallery()
  preloadNextBatch()
})

onActivated(() => {
  loadApiGallery()
})

onUnmounted(() => {
  window.removeEventListener('resize', updateColumnCount)
  window.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <div class="min-h-screen bg-white pt-28 md:pt-32 pb-16 md:pb-24 font-['Inter',sans-serif]">
    <div id="gallery-content" class="scroll-mt-24">
      <!-- Gallery grid -->
      <div v-show="currentIndex === null">
        <section class="mx-auto max-w-[1520px] px-4 sm:px-6 lg:px-8">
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
                v-for="tab in FILTER_TABS"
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

          <!-- Masonry grid -->
          <div
            class="relative overflow-hidden transition-[max-height] duration-300 ease-out"
            :style="hasMoreGridItems ? { maxHeight: `${masonryHeight}px` } : undefined"
          >
            <div class="flex items-start gap-3 sm:gap-4">
              <div
                v-for="(col, colIdx) in masonryColumns"
                :key="colIdx"
                class="flex flex-1 flex-col gap-3 sm:gap-4 min-w-0"
              >
                <button
                  v-for="entry in col"
                  :key="entry.item.id ?? `${entry.item.src}-${entry.index}`"
                  type="button"
                  class="group relative w-full overflow-hidden rounded-2xl cursor-zoom-in bg-neutral-100 shadow-sm"
                  @click="openDetailView(entry.index)"
                >
                  <img
                    v-if="entry.item.type === 'image'"
                    :src="entry.item.src"
                    :alt="entry.item.title"
                    class="w-full h-auto block object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
                    loading="lazy"
                    decoding="async"
                  />

                  <video
                    v-else-if="entry.item.type === 'video'"
                    :key="entry.item.src"
                    :src="entry.item.src"
                    class="w-full h-auto block object-cover transition-transform duration-700 ease-in-out group-hover:scale-105"
                    autoplay
                    muted
                    loop
                    playsinline
                    preload="metadata"
                  />

                  <div class="absolute inset-0 bg-black/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />
                </button>
              </div>
            </div>
          </div>

          <div v-if="hasMoreGridItems" class="mt-6 flex justify-center">
            <button
              type="button"
              @click="loadMoreGrid"
              class="rounded-full bg-[#17362D] px-8 py-3 text-xs sm:text-sm font-medium text-white shadow-[0_8px_20px_-6px_rgba(23,54,45,0.45)] transition hover:bg-[#1f473b] hover:shadow-[0_10px_24px_-6px_rgba(23,54,45,0.55)] cursor-pointer"
            >
              Load More
            </button>
          </div>
        </section>
      </div>

      <!-- Lightbox view -->
      <div v-if="activeMedia" class="mx-auto max-w-[1520px] px-4 sm:px-6 lg:px-8 pt-2">
        <div class="relative w-full bg-neutral-100 flex items-center justify-center min-h-[50vh] sm:min-h-[70vh] lg:min-h-[82vh] rounded-2xl sm:rounded-[2rem] overflow-hidden shadow-[0_10px_40px_rgba(0,0,0,0.08)] group">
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
            class="w-full h-full max-h-[82vh] object-contain"
          />

          <video
            v-else
            :key="activeMedia.src"
            :src="activeMedia.src"
            class="w-full h-full max-h-[82vh] object-contain"
            controls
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

        <!-- More to explore -->
        <div class="mt-12 sm:mt-16 pt-8 sm:pt-12 border-t border-neutral-200">
          <h3 class="font-['Cinzel'] text-xl sm:text-2xl md:text-3xl mb-6 sm:mb-8 text-neutral-900 text-center">
            More to Explore
          </h3>

          <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            <button
              v-for="media in visibleMoreItems"
              :key="media.item.id ?? `${media.item.src}-${media.index}`"
              type="button"
              class="group relative aspect-[4/3] w-full overflow-hidden rounded-2xl cursor-zoom-in bg-neutral-100 shadow-sm"
              @click="openDetailView(media.index)"
            >
              <img
                v-if="media.item.type === 'image'"
                :src="media.item.src"
                :alt="media.item.title"
                class="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                loading="lazy"
                decoding="async"
              />

              <video
                v-else
                :key="media.item.src"
                :src="media.item.src"
                class="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                autoplay
                preload="metadata"
                muted
                loop
                playsinline
              />

              <div class="absolute inset-0 bg-black/15 opacity-0 transition-opacity duration-300 group-hover:opacity-100 pointer-events-none" />

              <div
                v-if="media.item.type === 'video'"
                class="pointer-events-none absolute inset-0 flex items-center justify-center"
              >
                <span class="flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-xs">
                  <svg viewBox="0 0 24 24" fill="currentColor" class="h-4 w-4 translate-x-0.5">
                    <path d="M8 5v14l11-7z" />
                  </svg>
                </span>
              </div>
            </button>
          </div>

          <div v-if="remainingMoreCount > 0" class="mt-8 sm:mt-10 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              @click="seeMore"
              class="rounded-full bg-[#17362D] px-7 py-3 text-xs sm:text-sm font-medium text-white shadow-sm transition hover:bg-[#1f473b] cursor-pointer"
            >
              Load More
            </button>

            <button
              type="button"
              @click="showAllMore"
              class="rounded-full border border-neutral-300 bg-white px-6 py-3 text-xs sm:text-sm font-medium text-neutral-800 transition hover:bg-neutral-50 cursor-pointer"
            >
              Explore All
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>