// app/composables/useGallery.ts
export type GalleryCategory = 'all' | 'clouds' | 'orchards' | 'stays' | 'video'
export type MediaCategory = Exclude<GalleryCategory, 'all' | 'video'>

export interface GalleryMediaItem {
  id?: string | number
  type: 'image' | 'video'
  src: string
  title: string
  category?: MediaCategory
}

const R2_URL = 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
const MAX_CONCURRENT_PRELOADS = 4

export const GALLERY_FILTER_TABS: Array<{ value: GalleryCategory; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'clouds', label: 'Sea of Clouds' },
  { value: 'orchards', label: 'Golden Orchards' },
  { value: 'stays', label: 'Tents & Homestay' },
  { value: 'video', label: 'Videos' },
]

// Deterministic staggered ratios for Pinterest masonry (reserves exact space before load -> zero jump)
const PINTEREST_RATIOS = [
  'aspect-[4/5]',
  'aspect-[4/3]',
  'aspect-[3/4]',
  'aspect-[1/1]',
  'aspect-[16/11]',
  'aspect-[4/5]',
] as const

export const getPinterestAspectClass = (index: number): string =>
  PINTEREST_RATIOS[index % PINTEREST_RATIOS.length]!

const normalizeMediaUrl = (rawUrl: unknown): string => {
  if (!rawUrl || typeof rawUrl !== 'string') return ''
  let url = rawUrl.trim()

  while (url.startsWith('https://https://')) url = url.replace('https://https://', 'https://')
  while (url.startsWith('http://https://')) url = url.replace('http://https://', 'https://')

  if (/^https?:\/\//i.test(url)) return url
  const cleaned = url.replace(/^\/+/, '').replace(/^media\//i, '')
  return `${R2_URL}/${cleaned}`
}

const withCacheBust = (url: string, version?: string): string => {
  if (!url || !version) return url
  const ts = Date.parse(version)
  return Number.isNaN(ts) ? url : `${url}${url.includes('?') ? '&' : '?'}v=${ts}`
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

const preloadedUrls = new Set<string>()
const preloadQueue: string[] = []
let activePreloads = 0

const flushPreloadQueue = () => {
  if (!import.meta.client) return
  while (activePreloads < MAX_CONCURRENT_PRELOADS && preloadQueue.length > 0) {
    const src = preloadQueue.shift()!
    if (preloadedUrls.has(src)) continue
    preloadedUrls.add(src)
    activePreloads++

    const img = new Image()
    img.decoding = 'async'
    const finish = () => {
      activePreloads = Math.max(0, activePreloads - 1)
      flushPreloadQueue()
    }
    img.onload = finish
    img.onerror = finish
    img.src = src
  }
}

export const useGallery = () => {
  const { getGallery } = useApi()

  const uploadedMedia = useState<GalleryMediaItem[]>('samlot-gallery-uploaded', () => [])
  const hasLoadedApi = useState<boolean>('samlot-gallery-loaded', () => false)
  const loadedMap = useState<Record<string, boolean>>('samlot-gallery-loaded-map', () => ({}))

  const markLoaded = (src: string) => {
    loadedMap.value[src] = true
  }

  const allItems = computed<GalleryMediaItem[]>(() => {
    const merged = [...uploadedMedia.value, ...baseGallery]
    const seen = new Set<string>()
    return merged.filter((item) => {
      const key = `${item.type}:${stripQuery(item.src)}`
      if (!item.src || seen.has(key)) return false
      seen.add(key)
      return true
    })
  })

  const filterByCategory = (category: GalleryCategory) => {
    if (category === 'all') return allItems.value
    if (category === 'video') return allItems.value.filter((item) => item.type === 'video')
    return allItems.value.filter(
      (item) => (item.category ?? inferCategory(item.title)) === category
    )
  }

  const preloadImages = (items: GalleryMediaItem[], limit = 8) => {
    if (!import.meta.client) return
    for (const item of items.slice(0, limit)) {
      if (
        item.type === 'image' &&
        !preloadedUrls.has(item.src) &&
        !preloadQueue.includes(item.src)
      ) {
        preloadQueue.push(item.src)
      }
    }
    flushPreloadQueue()
  }

  const fetchGallery = async (category?: string) => {
    return await getGallery(category)
  }

  const loadGallery = async (force = false) => {
    if (hasLoadedApi.value && !force) return allItems.value
    try {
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

      hasLoadedApi.value = true
    } catch (err) {
      console.error('Failed to load gallery from API:', err)
    }
    return allItems.value
  }

  return {
    allItems,
    loadedMap,
    markLoaded,
    filterByCategory,
    preloadImages,
    fetchGallery,
    loadGallery,
  }
}