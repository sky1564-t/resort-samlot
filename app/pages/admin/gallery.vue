<!-- app/pages/admin/gallery/index.vue -->
<script setup lang="ts">
import type { GalleryProcessingStatus } from '~/types/gallery'
import GalleryVideoTile from '~/components/GalleryVideoTile.vue'

definePageMeta({
  layout: 'admin',
  title: 'Gallery',
})

useHead({
  title: 'Gallery Admin | Samlot Diamond Resort',
})

interface PreviewMediaItem {
  poster?: string
  id?: string | number
  title: string
  type: 'image' | 'video'
  src: string
  category?: string
  fileName?: string
  fileSize?: string
  addedAt?: string
  source?: 'api' | 'local' | 'r2'
}

interface AdminGalleryRecord extends PreviewMediaItem {
  processingStatus?: GalleryProcessingStatus | null
  id: string | number
  title: string
  type: 'image' | 'video'
  src: string
  category: string
  addedAt: string
  source: 'api' | 'local' | 'r2'
}

const R2_BASE = 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
const HISTORY_STORAGE_KEY = 'samlot_diamond_gallery_history_v2'

const INITIAL_VISIBLE_ROWS = 4
const showAllMedia = ref<boolean>(false)
const viewportWidth = ref<number>(1280)

const updateViewportWidth = () => {
  if (import.meta.client) {
    viewportWidth.value = window.innerWidth
  }
}

const gridColumnsCount = computed(() => {
  if (viewportWidth.value >= 1280) return 4
  if (viewportWidth.value >= 640) return 2
  return 1
})

const initialMediaLimit = computed(() => INITIAL_VISIBLE_ROWS * gridColumnsCount.value)

const normalizeMediaUrl = (raw: unknown): string => {
  if (!raw || typeof raw !== 'string') return ''
  let url = raw.trim()
  while (url.startsWith('https://https://')) {
    url = url.replace('https://https://', 'https://')
  }
  while (url.startsWith('http://https://')) {
    url = url.replace('http://https://', 'https://')
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('blob:') || url.startsWith('data:')) {
    return url
  }
  const cleaned = url.replace(/^\/+/, '').replace(/^media\//i, '')
  return `${R2_BASE}/${cleaned}`
}

const withCacheBust = (url: string, version?: string): string => {
  if (!url || url.startsWith('blob:') || url.startsWith('data:') || !version) return url
  const ts = Date.parse(version)
  if (Number.isNaN(ts)) return url
  const sep = url.includes('?') ? '&' : '?'
  return `${url}${sep}v=${ts}`
}

const detectMediaType = (
  urlOrName: string,
  explicitType?: unknown,
  mimeType?: string
): 'image' | 'video' => {
  if (mimeType?.startsWith('video/')) return 'video'
  if (explicitType === 'video' || explicitType === 'mp4' || explicitType === 'mov') return 'video'
  return /\.(mp4|mov|m4v|webm|ogg)(\?.*)?$/i.test(urlOrName) ? 'video' : 'image'
}

const formatFileSize = (bytes?: number): string => {
  if (!bytes || bytes <= 0) return '—'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const val = bytes / Math.pow(1024, idx)
  return `${val.toFixed(val >= 10 || idx === 0 ? 0 : 1)} ${units[idx]}`
}

const formatTimestamp = (iso: string): string => {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const buildCloudflareSeedMedia = (): AdminGalleryRecord[] => {
  const featured: Array<{ type: 'image' | 'video'; path: string; title: string; category: string }> = [
    { type: 'image', path: 'image/f1.jpg', title: 'Tropical Paradise', category: 'Resort' },
    { type: 'video', path: 'video/v2.mp4', title: 'Resort Walkthrough', category: 'Videos' },
    { type: 'video', path: 'video/v3.mp4', title: 'Ocean Views', category: 'Videos' },
    { type: 'image', path: 'image/f4.jpg', title: 'Luxury Villa', category: 'Villas' },
    { type: 'image', path: 'image/f8.jpg', title: 'Evening Dining', category: 'Dining' },
    { type: 'image', path: 'image/f13.jpg', title: 'Poolside View', category: 'Resort' },
    { type: 'video', path: 'video/v4.mp4', title: 'Spa Experience', category: 'Videos' },
    { type: 'image', path: 'image/f14.jpg', title: 'Interior Suite', category: 'Villas' },
    { type: 'image', path: 'image/f15.jpg', title: 'Spa & Wellness', category: 'Wellness' },
    { type: 'image', path: 'image/f17.jpg', title: 'Garden Walkway', category: 'Nature' },
    { type: 'video', path: 'video/v5.mp4', title: 'Resort Activities', category: 'Videos' },
    { type: 'video', path: 'video/v6.mp4', title: 'Garden Walkthrough 6', category: 'Videos' },
    { type: 'video', path: 'video/v7.mp4', title: 'Garden Walkthrough 7', category: 'Videos' },
    { type: 'video', path: 'video/v8.mp4', title: 'Garden Walkthrough 8', category: 'Videos' },
    { type: 'video', path: 'video/v9.mp4', title: 'Garden Walkthrough 9', category: 'Videos' },
  ]

  const list: AdminGalleryRecord[] = featured.map((item, index) => ({
    id: `r2-seed-${index}`,
    title: item.title,
    type: item.type,
    category: item.category,
    src: `${R2_BASE}/${item.path}`,
    addedAt: '2026-11-19T12:00:00.000Z',
    source: 'r2',
  }))

  for (let i = 1; i <= 35; i++) {
    list.push({
      id: `r2-view-${i}`,
      title: `Resort View ${i}`,
      type: 'image',
      category: 'Resort',
      src: `${R2_BASE}/image/${i}.jpg`,
      addedAt: '2026-11-19T12:00:00.000Z',
      source: 'r2',
    })
  }

  return list
}

const seedMedia = useRuntimeConfig().public.localMediaOnly ? [] : buildCloudflareSeedMedia()
const apiMedia = ref<AdminGalleryRecord[]>([])
const addHistory = ref<AdminGalleryRecord[]>([])
const activeFilter = ref<'all' | 'image' | 'video'>('all')
const isLoading = ref<boolean>(true)
const isSubmitting = ref<boolean>(false)
const statusBanner = ref<{ tone: 'success' | 'warning'; message: string } | null>(null)
const previewTarget = ref<PreviewMediaItem | null>(null)

const titlePrefix = ref<string>('')
const selectedKind = ref<'image' | 'video' | 'auto'>('auto')
const categoryName = ref<string>('Resort')
const queuedFiles = ref<Array<{ file: File; previewUrl: string; type: 'image' | 'video' }>>([])
const fileInputEl = ref<HTMLInputElement | null>(null)

const loadSavedHistory = () => {
  if (!import.meta.client) return
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      addHistory.value = parsed
        .map((entry: any) => ({
          ...entry,
          src: normalizeMediaUrl(entry?.src),
        }))
        .filter((entry: AdminGalleryRecord) => Boolean(entry.src))
    }
  } catch {
    // Ignore malformed localStorage data
  }
}

const persistHistory = () => {
  if (!import.meta.client) return
  try {
    const clean = addHistory.value.map((entry) => ({
      ...entry,
      src: entry.src?.startsWith('blob:') ? '' : entry.src,
    }))
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(clean))
  } catch {
    // Ignore storage quota issues
  }
}

const pushToHistory = (record: AdminGalleryRecord) => {
  addHistory.value = [record, ...addHistory.value.filter((item) => item.id !== record.id)]
  persistHistory()
}

const removeFromHistory = (id: string | number) => {
  addHistory.value = addHistory.value.filter((item) => item.id !== id)
  persistHistory()
}

const clearHistory = () => {
  addHistory.value = []
  persistHistory()
}

const handleFilesPicked = (event: Event) => {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])
  if (files.length === 0) return

  const added = files.map((file) => {
    const inferredType =
      selectedKind.value === 'auto'
        ? detectMediaType(file.name, undefined, file.type)
        : selectedKind.value
    return {
      file,
      previewUrl: URL.createObjectURL(file),
      type: inferredType,
    }
  })

  queuedFiles.value = [...queuedFiles.value, ...added]

  if (fileInputEl.value) {
    fileInputEl.value.value = ''
  }
}

const removeQueuedFile = (index: number) => {
  const target = queuedFiles.value[index]
  if (target?.previewUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(target.previewUrl)
  }
  queuedFiles.value = queuedFiles.value.filter((_, idx) => idx !== index)
}

const clearQueuedFiles = () => {
  queuedFiles.value.forEach((q) => {
    if (q.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(q.previewUrl)
    }
  })
  queuedFiles.value = []
  titlePrefix.value = ''
  if (fileInputEl.value) {
    fileInputEl.value.value = ''
  }
}

const mapApiRow = (row: any, idx: number): AdminGalleryRecord | null => {
  if (row && row.is_active === false) return null
  const rawSrc =
    row?.media_url || row?.url || row?.video || row?.image || row?.file || row?.src || ''
  const normalized = normalizeMediaUrl(rawSrc)
  if (!normalized && !(row?.media_type === 'video' && row?.processing_status)) return null

  const addedAt = row?.updated_at || row?.created_at || row?.uploaded_at || new Date().toISOString()
  const type = detectMediaType(normalized, row?.type || row?.media_type)
  return {
    id: row?.id ?? `api-${idx}`,
    title: row?.title || row?.caption || `Gallery Media ${idx + 1}`,
    type,
    category: row?.category || (type === 'video' ? 'Videos' : 'Resort'),
    src: type === 'image' ? withCacheBust(normalized, addedAt) : normalized,
    addedAt,
    source: 'api',
    processingStatus: row?.processing_status,
    poster: normalizeMediaUrl(row?.poster_url) || undefined,
  }
}

const loadApiItems = async () => {
  isLoading.value = true
  try {
    const { getGallery } = useApi()
    const res: any = await getGallery()
    const rows = Array.isArray(res) ? res : Array.isArray(res?.results) ? res.results : []

    apiMedia.value = rows
      .map((row: any, idx: number) => mapApiRow(row, idx))
      .filter((x: AdminGalleryRecord | null): x is AdminGalleryRecord => x !== null)
  } catch (err) {
    console.error('Failed to load admin gallery:', err)
  } finally {
    isLoading.value = false
  }
}

const handleAddQueuedMedia = async () => {
  statusBanner.value = null

  if (queuedFiles.value.length === 0) {
    statusBanner.value = {
      tone: 'warning',
      message: 'Please choose one or more image or video files first.',
    }
    return
  }

  isSubmitting.value = true
  const { uploadGalleryImage } = useApi()
  let successCount = 0
  let fallbackCount = 0

  for (let i = 0; i < queuedFiles.value.length; i++) {
    const entry = queuedFiles.value[i]
    if (!entry) continue
    const file = entry.file
    const mediaType =
      selectedKind.value === 'auto' ? entry.type : selectedKind.value
    const baseTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]+/g, ' ')
    const itemTitle = titlePrefix.value.trim()
      ? queuedFiles.value.length > 1
        ? `${titlePrefix.value.trim()} ${i + 1}`
        : titlePrefix.value.trim()
      : baseTitle || `Resort ${mediaType} ${i + 1}`
    const itemCategory = categoryName.value.trim() || (mediaType === 'video' ? 'Videos' : 'Resort')
    const nowIso = new Date().toISOString()

    try {
      const formData = new FormData()
      formData.append('title', itemTitle)
      formData.append('category', itemCategory)
      formData.append('type', mediaType)
      formData.append('media_type', mediaType)
      formData.append('is_active', 'true')

      if (mediaType === 'video') {
        formData.append('video', file)
      } else {
        formData.append('image', file)
      }

      const created: any = await uploadGalleryImage(formData)
      const createdAt = created?.updated_at || created?.created_at || nowIso
      const returnedUrl = normalizeMediaUrl(
        created?.media_url || created?.url || created?.video || created?.image || created?.file || created?.src || ''
      )
      const resolvedType = detectMediaType(
        returnedUrl || file.name,
        created?.type || created?.media_type || mediaType,
        file.type
      )
      const resolvedSrc = returnedUrl
        ? resolvedType === 'image'
          ? withCacheBust(returnedUrl, createdAt)
          : returnedUrl
        : entry.previewUrl

      const record: AdminGalleryRecord = {
        id: created?.id ?? `api-added-${Date.now()}-${i}`,
        title: created?.title || itemTitle,
        type: resolvedType,
        category: created?.category || itemCategory,
        src: resolvedSrc,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        addedAt: createdAt,
        source: 'api',
        processingStatus: created?.processing_status,
        poster: normalizeMediaUrl(created?.poster_url) || undefined,
      }

      if (record.processingStatus || (record.src && !record.src.startsWith('blob:'))) {
        apiMedia.value = [record, ...apiMedia.value.filter((x) => x.id !== record.id)]
      }
      pushToHistory(record)
      successCount += 1
    } catch (err) {
      console.error('Gallery upload failed:', err)
      const localRecord: AdminGalleryRecord = {
        id: `local-added-${Date.now()}-${i}`,
        title: itemTitle,
        type: mediaType,
        category: itemCategory,
        src: entry.previewUrl,
        fileName: file.name,
        fileSize: formatFileSize(file.size),
        addedAt: nowIso,
        source: 'local',
      }
      pushToHistory(localRecord)
      fallbackCount += 1
    }
  }

  isSubmitting.value = false

  if (successCount > 0 && fallbackCount === 0) {
    statusBanner.value = {
      tone: 'success',
      message: `Added ${successCount} media item(s) and saved to API.`,
    }
  } else {
    statusBanner.value = {
      tone: 'warning',
      message: `Added ${successCount + fallbackCount} item(s) (${successCount} saved to API, ${fallbackCount} failed — check Console).`,
    }
  }

  clearQueuedFiles()
  await loadApiItems()
}

const stripQuery = (url: string) => url.split('?')[0]

const allLibraryItems = computed<AdminGalleryRecord[]>(() => {
  const apiOnly = apiMedia.value.filter((item) => Boolean(item.src || item.processingStatus))
  const combined = [...apiOnly, ...seedMedia]
  const seen = new Set<string>()
  return combined.filter((item) => {
    const key = item.src ? `${item.type}:${stripQuery(item.src)}` : `pending:${item.id}`
    if (seen.has(key)) return false
    seen.add(key)
    return true
  })
})

const filteredLibraryItems = computed<AdminGalleryRecord[]>(() => {
  if (activeFilter.value === 'all') return allLibraryItems.value
  return allLibraryItems.value.filter((item) => item.type === activeFilter.value)
})

const hasMoreRows = computed(() => filteredLibraryItems.value.length > initialMediaLimit.value)

const displayedLibraryItems = computed<AdminGalleryRecord[]>(() => {
  if (showAllMedia.value || !hasMoreRows.value) {
    return filteredLibraryItems.value
  }
  return filteredLibraryItems.value.slice(0, initialMediaLimit.value)
})

watch(activeFilter, () => {
  showAllMedia.value = false
})

const totalImages = computed(() => allLibraryItems.value.filter((x) => x.type === 'image').length)
const totalVideos = computed(() => allLibraryItems.value.filter((x) => x.type === 'video').length)

let processingPoll: ReturnType<typeof setInterval> | undefined
let refreshingProcessing = false

// refresh only uploads that are still waiting for the worker.
async function refreshProcessing() {
  const waiting = apiMedia.value.filter(item => typeof item.id === 'number'
    && (item.processingStatus === 'pending' || item.processingStatus === 'processing'))
  if (!waiting.length || refreshingProcessing || document.hidden) return
  refreshingProcessing = true
  try {
    const { getGalleryItem } = useApi()
    await Promise.allSettled(waiting.map(async (item) => {
      const result = await getGalleryItem(Number(item.id))
      const current = apiMedia.value.find(row => row.id === item.id)
      if (current) {
        current.processingStatus = result.processing_status
        current.poster = normalizeMediaUrl(result.poster_url) || undefined
        if (current.type === 'video') current.src = normalizeMediaUrl(result.media_url)
      }
    }))
  } finally {
    refreshingProcessing = false
  }
}

onMounted(() => {
  updateViewportWidth()
  window.addEventListener('resize', updateViewportWidth)
  loadSavedHistory()
  loadApiItems()
  processingPoll = setInterval(refreshProcessing, 5000)
})

onActivated(() => {
  loadApiItems()
})

onUnmounted(() => {
  clearInterval(processingPoll)
  if (import.meta.client) {
    window.removeEventListener('resize', updateViewportWidth)
  }
  queuedFiles.value.forEach((q) => {
    if (q.previewUrl?.startsWith('blob:')) {
      URL.revokeObjectURL(q.previewUrl)
    }
  })
})

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] px-4 py-8 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Page Header -->
      <header class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-xs sm:p-8">
        <div class="mb-1.5 flex items-center gap-2.5">
          <span class="h-px w-7 bg-[#C8A45D]" />
          <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-[#9E7C38]">
            Samlot Diamond Resort Admin
          </p>
        </div>
        <h1 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
          Gallery &amp; Media Library
        </h1>
        <p class="mt-1 text-xs text-neutral-500">
          Upload photos and videos, review addition history, and manage resort gallery media.
        </p>
      </header>

      <!-- Add More Images & Videos Panel -->
      <section class="rounded-[2rem] border border-[#17362D]/10 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Upload Queue
            </p>
            <h2 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
              Add Images &amp; Videos
            </h2>
            <p class="text-xs text-neutral-500">
              Select one or multiple images and videos at once. Every addition is saved to history.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2 text-xs">
            <span class="rounded-full bg-[#FAF9F6] px-3 py-1 font-semibold text-[#17362D] ring-1 ring-[#17362D]/15">
              Images: {{ totalImages }}
            </span>
            <span class="rounded-full bg-amber-50 px-3 py-1 font-semibold text-[#9E7C38] ring-1 ring-[#C8A45D]/30">
              Videos: {{ totalVideos }}
            </span>
            <span class="rounded-full bg-[#17362D]/10 px-3 py-1 font-semibold text-[#17362D]">
              History: {{ addHistory.length }}
            </span>
          </div>
        </div>

        <!-- Status Banner -->
        <div
          v-if="statusBanner"
          :class="[
            'mt-4 px-4 py-3 rounded-xl text-xs sm:text-sm font-medium flex items-center justify-between gap-3 border',
            statusBanner.tone === 'success'
              ? 'bg-emerald-50 text-[#17362D] border-emerald-200'
              : 'bg-amber-50 text-amber-950 border-amber-200',
          ]"
        >
          <span>{{ statusBanner.message }}</span>
          <button
            type="button"
            aria-label="Close message"
            @click="statusBanner = null"
            class="p-1 rounded hover:bg-black/5 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form @submit.prevent="handleAddQueuedMedia" class="mt-5 space-y-5">
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <!-- Type Mode -->
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Media Type Mode
              </label>
              <div class="grid grid-cols-3 gap-1.5 bg-[#FAF9F6] p-1 rounded-xl border border-neutral-200/80">
                <button
                  type="button"
                  @click="selectedKind = 'auto'"
                  :class="[
                    'py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                    selectedKind === 'auto' ? 'bg-[#17362D] text-[#D4AF37]' : 'text-neutral-600 hover:text-[#17362D]',
                  ]"
                >
                  Auto
                </button>
                <button
                  type="button"
                  @click="selectedKind = 'image'"
                  :class="[
                    'py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                    selectedKind === 'image' ? 'bg-[#17362D] text-[#D4AF37]' : 'text-neutral-600 hover:text-[#17362D]',
                  ]"
                >
                  Image
                </button>
                <button
                  type="button"
                  @click="selectedKind = 'video'"
                  :class="[
                    'py-2 px-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer',
                    selectedKind === 'video' ? 'bg-[#17362D] text-[#D4AF37]' : 'text-neutral-600 hover:text-[#17362D]',
                  ]"
                >
                  Video
                </button>
              </div>
            </div>

            <!-- Category -->
            <div>
              <label for="admin-gallery-category" class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Category
              </label>
              <input
                id="admin-gallery-category"
                v-model="categoryName"
                type="text"
                placeholder="Resort, Villas, Dining, Videos"
                :class="inputClass"
              />
            </div>

            <!-- Title / Batch Prefix -->
            <div>
              <label for="admin-gallery-title" class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Title (Optional)
              </label>
              <input
                id="admin-gallery-title"
                v-model="titlePrefix"
                type="text"
                placeholder="Defaults to file name if blank"
                :class="inputClass"
              />
            </div>
          </div>

          <!-- File Picker + Add More Queue -->
          <div class="rounded-2xl border border-dashed border-[#17362D]/25 bg-[#FAF9F6] p-4">
            <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <p class="text-sm font-semibold text-[#17362D]">
                  Choose images or videos ({{ queuedFiles.length }} queued)
                </p>
                <p class="text-xs text-neutral-500">
                  Supports JPG, PNG, WebP, MP4, MOV, and WebM. Pick again to add more files to the queue.
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                <input
                  ref="fileInputEl"
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  @change="handleFilesPicked"
                  class="hidden"
                />
                <button
                  type="button"
                  @click="fileInputEl?.click()"
                  class="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-neutral-50 text-[#17362D] border border-[#17362D]/20 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <span>+ Select Files</span>
                </button>

                <button
                  type="submit"
                  :disabled="isSubmitting || queuedFiles.length === 0"
                  class="inline-flex items-center gap-1.5 px-5 py-2 rounded-full bg-[#17362D] hover:bg-[#1f473b] disabled:opacity-50 text-[#D4AF37] text-xs font-semibold uppercase tracking-wider shadow-xs transition-colors cursor-pointer"
                >
                  <span>{{ isSubmitting ? 'Saving...' : `Add ${queuedFiles.length || ''} to Gallery` }}</span>
                </button>
              </div>
            </div>

            <!-- Queued Files Strip -->
            <div v-if="queuedFiles.length > 0" class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3 mt-4">
              <div
                v-for="(q, idx) in queuedFiles"
                :key="q.previewUrl"
                class="relative rounded-xl overflow-hidden border border-neutral-200 bg-neutral-950 aspect-video group"
              >
                <video
                  v-if="q.type === 'video'"
                  :src="q.previewUrl"
                  class="w-full h-full object-cover"
                  autoplay
                  muted
                  loop
                  playsinline
                  preload="metadata"
                />
                <img
                  v-else
                  :src="q.previewUrl"
                  :alt="q.file.name"
                  class="w-full h-full object-cover"
                />
                <span class="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-semibold text-[#D4AF37] uppercase">
                  {{ q.type }}
                </span>
                <button
                  type="button"
                  aria-label="Remove queued file"
                  @click="removeQueuedFile(idx)"
                  class="absolute top-1.5 right-1.5 p-1 rounded bg-black/70 text-white hover:bg-red-600 transition-colors cursor-pointer"
                >
                  ✕
                </button>
              </div>
            </div>
          </div>
        </form>
      </section>

      <!-- Add History Table -->
      <section class="rounded-[2rem] border border-[#17362D]/10 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Activity Log
            </p>
            <h2 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
              Add History
            </h2>
            <p class="text-xs text-neutral-500">
              Every image and video added in this admin panel is logged here.
            </p>
          </div>

          <button
            v-if="addHistory.length > 0"
            type="button"
            @click="clearHistory"
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider text-red-700 bg-red-50 hover:bg-red-100 border border-red-200/70 transition-colors self-start sm:self-auto cursor-pointer"
          >
            <span>Clear History</span>
          </button>
        </div>

        <div v-if="addHistory.length === 0" class="py-8 text-center text-sm text-neutral-400">
          No additions recorded yet. Add images or videos above to see their full history.
        </div>

        <div v-else class="overflow-x-auto mt-4">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-neutral-200/80 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
                <th class="py-3 px-4">Title</th>
                <th class="py-3 px-3">Type</th>
                <th class="py-3 px-3">Category</th>
                <th class="py-3 px-3">File / Size</th>
                <th class="py-3 px-3">Status</th>
                <th class="py-3 px-3">Added At</th>
                <th class="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100 text-sm">
              <tr v-for="entry in addHistory" :key="entry.id" class="hover:bg-[#FAF9F6]/70">
                <td class="py-3 px-4 font-medium text-neutral-900 truncate max-w-[220px]">{{ entry.title }}</td>
                <td class="py-3 px-3">
                  <span
                    :class="[
                      'inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize',
                      entry.type === 'video' ? 'bg-amber-100 text-[#9E7C38]' : 'bg-[#17362D]/10 text-[#17362D]',
                    ]"
                  >
                    {{ entry.type }}
                  </span>
                </td>
                <td class="py-3 px-3 text-neutral-600">{{ entry.category }}</td>
                <td class="py-3 px-3 text-xs text-neutral-500">
                  <div>{{ entry.fileName || '—' }}</div>
                  <div class="text-neutral-400">{{ entry.fileSize || '' }}</div>
                </td>
                <td class="py-3 px-3">
                  <span
                    :class="[
                      'inline-block px-2.5 py-0.5 rounded-full text-xs font-medium',
                      entry.source === 'api'
                        ? 'bg-emerald-50 text-[#17362D] border border-emerald-200'
                        : 'bg-[#FAF9F6] text-neutral-700 border border-neutral-200',
                    ]"
                  >
                    {{ entry.source === 'api' ? 'API Saved' : 'Local Session' }}
                  </span>
                </td>
                <td class="py-3 px-3 text-xs text-neutral-500 whitespace-nowrap">{{ formatTimestamp(entry.addedAt) }}</td>
                <td class="py-3 px-4 text-right whitespace-nowrap">
                  <div class="inline-flex items-center gap-2.5">
                    <button
                      v-if="entry.src"
                      type="button"
                      @click="previewTarget = entry"
                      class="text-xs font-semibold text-[#17362D] hover:text-[#C8A45D] cursor-pointer"
                    >
                      Preview
                    </button>
                    <button
                      type="button"
                      @click="removeFromHistory(entry.id)"
                      class="text-xs font-semibold text-red-600 hover:underline cursor-pointer"
                    >
                      Delete
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- Gallery Media Grid with "See More" After 4 Rows -->
      <section class="rounded-[2rem] border border-[#17362D]/10 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-neutral-100">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Media Repository
            </p>
            <h2 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
              Gallery Library
            </h2>
            <p class="text-xs text-neutral-500">
              Showing {{ displayedLibraryItems.length }} of {{ filteredLibraryItems.length }} items
              ({{ INITIAL_VISIBLE_ROWS }} rows initially).
            </p>
          </div>

          <div class="inline-flex items-center gap-1 bg-[#FAF9F6] p-1 rounded-full border border-neutral-200/80 self-start">
            <button
              type="button"
              @click="activeFilter = 'all'"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                activeFilter === 'all' ? 'bg-[#17362D] text-[#D4AF37]' : 'text-neutral-600 hover:text-[#17362D]',
              ]"
            >
              All ({{ allLibraryItems.length }})
            </button>
            <button
              type="button"
              @click="activeFilter = 'image'"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                activeFilter === 'image' ? 'bg-[#17362D] text-[#D4AF37]' : 'text-neutral-600 hover:text-[#17362D]',
              ]"
            >
              Images ({{ totalImages }})
            </button>
            <button
              type="button"
              @click="activeFilter = 'video'"
              :class="[
                'px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer',
                activeFilter === 'video' ? 'bg-[#17362D] text-[#D4AF37]' : 'text-neutral-600 hover:text-[#17362D]',
              ]"
            >
              Videos ({{ totalVideos }})
            </button>
          </div>
        </div>

        <div v-if="isLoading" class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">
          <div v-for="n in 8" :key="n" class="h-48 rounded-2xl bg-[#FAF9F6] animate-pulse" />
        </div>

        <div v-else class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mt-5">
          <button
            v-for="item in displayedLibraryItems"
            :key="item.id"
            type="button"
            @click="item.src && (previewTarget = item)"
            class="group relative rounded-2xl overflow-hidden border border-[#17362D]/10 bg-white text-left hover:border-[#C8A45D] shadow-xs transition-all cursor-pointer"
          >
            <div class="relative aspect-video w-full overflow-hidden bg-neutral-950">
              <img
                v-if="item.type === 'image'"
                :src="item.src"
                :alt="item.title"
                loading="lazy"
                decoding="async"
                class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
              />
              <GalleryVideoTile
                v-else-if="item.src"
                :key="item.src"
                :src="item.src"
                :poster="item.poster"
                :enabled="!previewTarget"
              />
            </div>

            <span
              :class="[
                'absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider',
                item.type === 'video' ? 'bg-[#D4AF37] text-[#17362D]' : 'bg-[#17362D]/85 text-white',
              ]"
            >
              {{ item.type === 'video' ? 'Video' : 'Image' }}
            </span>

            <div class="p-3.5 bg-white border-t border-neutral-100">
              <p class="font-['Cinzel'] text-sm font-semibold text-[#17362D] truncate">{{ item.title }}</p>
              <p class="text-xs text-neutral-500">{{ item.category }}</p>
              <p v-if="item.processingStatus" class="text-xs text-neutral-600">
                {{ item.type === 'video' ? 'video poster' : 'image optimization' }}: {{ item.processingStatus }}
              </p>
            </div>
          </button>
        </div>

        <!-- See More / Show Less Button -->
        <div v-if="hasMoreRows" class="mt-6 flex justify-center">
          <button
            type="button"
            @click="showAllMedia = !showAllMedia"
            class="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#17362D] hover:bg-[#1f473b] text-[#D4AF37] text-xs font-semibold uppercase tracking-wider shadow-sm transition-colors cursor-pointer"
          >
            <span>
              {{
                showAllMedia
                  ? 'Show Less'
                  : `See More (${filteredLibraryItems.length - displayedLibraryItems.length} more)`
              }}
            </span>
          </button>
        </div>
      </section>
    </div>

    <!-- Preview Modal -->
    <div
      v-if="previewTarget"
      class="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 backdrop-blur-xs"
      @click.self="previewTarget = null"
    >
      <div class="bg-white rounded-[2rem] max-w-3xl w-full overflow-hidden shadow-2xl border border-[#17362D]/10">
        <div class="flex items-center justify-between px-5 py-4 border-b border-neutral-100">
          <div class="truncate pr-4">
            <p class="font-['Cinzel'] text-base font-semibold text-[#17362D] truncate">{{ previewTarget.title }}</p>
            <p class="text-xs text-neutral-500">{{ previewTarget.category || 'Gallery' }}</p>
          </div>
          <button
            type="button"
            @click="previewTarget = null"
            class="px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-wider bg-[#FAF9F6] hover:bg-neutral-200 text-[#17362D] cursor-pointer"
          >
            Close
          </button>
        </div>
        <div class="bg-neutral-950 flex items-center justify-center max-h-[75vh]">
          <video
            v-if="previewTarget.type === 'video'"
            :src="previewTarget.src"
            :poster="previewTarget.poster"
            class="max-h-[75vh] w-full object-contain"
            controls
            autoplay
            loop
            playsinline
          />
          <img
            v-else
            :src="previewTarget.src"
            :alt="previewTarget.title"
            class="max-h-[75vh] w-full object-contain"
          />
        </div>
      </div>
    </div>
  </div>
</template>
