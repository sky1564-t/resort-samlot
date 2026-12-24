// app/composables/useGallery.ts
import galleryBundled from '~/assets/gallery-bundled.json'
import type { GalleryVariant } from '~/types/gallery'

export type GalleryCategory = 'all' | 'clouds' | 'orchards' | 'stays' | 'video'
export type MediaCategory = Exclude<GalleryCategory, 'all' | 'video'>

export interface GalleryMediaItem {
  id?: string | number
  type: 'image' | 'video'
  src: string
  title: string
  category?: MediaCategory
  thumbnail?: string
  variants?: GalleryVariant[]
  poster?: string
  unavailable?: boolean
}

const R2_URL = 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
const mirroredImages = new Set(galleryBundled.images)
const aliases: Record<string, string> = galleryBundled.aliases
const bundledPosters: Record<string, string> = galleryBundled.posters

export const GALLERY_TILE_SIZES = '(min-width: 1440px) 332px, (min-width: 1024px) calc((100vw - 112px) / 4), (min-width: 640px) calc((100vw - 64px) / 2), calc((100vw - 44px) / 2)'

const getBundledThumbnail = (filename: string) => {
  const localName = aliases[filename] || (mirroredImages.has(filename) ? filename : undefined)
  return localName ? `/picture/${localName}` : undefined
}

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

// keep an api item's identity when its playable url changes.
export const galleryMediaKey = (item: GalleryMediaItem): string =>
  item.id === undefined ? `bundled:${item.src}` : `api:${item.id}`

const normalizeMediaUrl = (rawUrl: unknown): string => {
  if (!rawUrl || typeof rawUrl !== 'string') return ''
  let url = rawUrl.trim()

  while (url.startsWith('https://https://')) url = url.replace('https://https://', 'https://')
  while (url.startsWith('http://https://')) url = url.replace('http://https://', 'https://')

  if (/^https?:\/\//i.test(url)) return url
  if (/^\/(picture|video)\/[\w./-]+$/.test(url) && !url.split('/').includes('..')) return url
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

const stripQuery = (url: string) => url.split('?', 1)[0] ?? url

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
].map(item => {
  if (item.type === 'video') return { ...item, poster: bundledPosters[item.src] }
  // only use local thumbnails for hosted photos verified against bundled originals.
  const filename = item.src.slice(`${R2_URL}/image/`.length)
  return { ...item, thumbnail: getBundledThumbnail(filename) }
})

export const useGallery = (paginated = false) => {
  const { getGallery, getGalleryPage } = useApi()
  const { public: { localMediaOnly } } = useRuntimeConfig()

  const galleryError = ref(false)
  const nextPage = ref<number | null>(paginated ? 1 : null)
  const uploadedMedia = paginated ? ref<GalleryMediaItem[]>([]) : useState<GalleryMediaItem[]>('samlot-gallery-uploaded', () => [])
  const hasLoadedApi = useState<boolean>('samlot-gallery-loaded', () => false)
  const loadedMap = useState<Record<string, boolean>>('samlot-gallery-loaded-map', () => ({}))

  const markLoaded = (src: string) => {
    loadedMap.value[src] = true
  }

  const gallerySlots = computed<GalleryMediaItem[]>(() => {
    const merged = localMediaOnly || nextPage.value !== null ? uploadedMedia.value : [...uploadedMedia.value, ...baseGallery]
    const seen = new Set<string>()
    const records = new Set<string>()
    return merged.filter((item) => {
      // compare known mirrors and record ids without guessing from captions
      const record = galleryMediaKey(item)
      const path = stripQuery(item.src)
      const mirror = path.startsWith(R2_URL + '/image/') ? getBundledThumbnail(path.slice(R2_URL.length + 7)) : undefined
      const key = item.unavailable ? galleryMediaKey(item) : `${item.type}:${item.thumbnail || mirror || path}`
      if (records.has(record) || seen.has(key)) return false
      records.add(record)
      seen.add(key)
      return true
    })
  })
  const allItems = computed(() => gallerySlots.value.filter(item => !item.unavailable))

  const filterByCategory = (category: GalleryCategory, includeUnavailable = false) => {
    const items = includeUnavailable ? gallerySlots.value : allItems.value
    if (category === 'all') return items
    if (category === 'video') return items.filter((item) => item.type === 'video')
    return items.filter(
      (item) => (item.category ?? inferCategory(item.title)) === category
    )
  }

  const fetchGallery = async (category?: string) => {
    return await getGallery(category)
  }

  // read numbered pages from the configured api only
  const loadGallery = async (force = false, signal?: AbortSignal) => {
    galleryError.value = false
    if (!paginated && hasLoadedApi.value && !force) return allItems.value
    try {
      const page = nextPage.value
      const res = page && signal ? await getGalleryPage(page, signal) : await getGallery()
      if (signal?.aborted) return allItems.value
      const offset = paginated ? uploadedMedia.value.length : 0
      const items = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : []

      const mapped = items
        .map((row: any, idx: number): GalleryMediaItem | null => {
          if (row?.is_active === false) return null
          const rawSrc =
            row?.media_url || row?.url || row?.video || row?.image || row?.file || row?.src || ''
          const normalized = normalizeMediaUrl(rawSrc)
          const version = row?.updated_at || row?.created_at || row?.uploaded_at
          const type: 'image' | 'video' = isVideoSource(normalized, row?.type || row?.media_type)
            ? 'video'
            : 'image'
          const src = type === 'image' ? withCacheBust(normalized, version) : normalized
          const title = row?.title || row?.caption || `Resort Moment ${offset + idx + 1}`
          // reserve space for a video without giving it a source or a play control.
          const unavailable = !normalized && type === 'video' && row?.id != null && Boolean(row.processing_status)
          if (!normalized && !unavailable) return null

          return {
            id: row?.id ?? `api-${offset + idx}`,
            type,
            src,
            unavailable,
            title,
            category: inferCategory(title, row?.category),
            thumbnail: type === 'image' && normalized.startsWith('/picture/')
              ? getBundledThumbnail(normalized.slice('/picture/'.length))
              : undefined,
            variants: type === 'image' && row.processing_status === 'ready' && Array.isArray(row.variants)
              ? row.variants
              : undefined,
            poster: type === 'video'
              ? normalizeMediaUrl(row?.poster_url) || bundledPosters[stripQuery(src)]
              : undefined,
          }
        })
        .filter((item: GalleryMediaItem | null): item is GalleryMediaItem => item !== null)

      if (paginated && page) {
        const next = !Array.isArray(res) && res.next
          ? Number(new URL(res.next, 'https://localhost').searchParams.get('page')) : null
        if (next !== null && next !== page + 1) throw new Error('Invalid gallery page')
        uploadedMedia.value.push(...mapped)
        nextPage.value = next
      } else {
        uploadedMedia.value = mapped
        hasLoadedApi.value = true
      }
    } catch (err) {
      if (signal?.aborted) return allItems.value
      galleryError.value = true
      console.error('Failed to load gallery from API:', err)
    }
    return allItems.value
  }

  return {
    nextPage,
    galleryError,
    allItems,
    loadedMap,
    markLoaded,
    filterByCategory,
    fetchGallery,
    loadGallery,
  }
}
