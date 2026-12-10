<script setup lang="ts">
import staticImages from '~/assets/static-images.json'

// this component is a wrapper around the native <img> element that
// provides responsive image support
const props = withDefaults(defineProps<{
  src?: string | null
  alt: string
  sizes?: string
  width?: number
  height?: number
  aspectRatio?: string
  loading?: 'lazy' | 'eager'
  fetchpriority?: 'high' | 'low' | 'auto'
  quality?: number
  sourceWidth?: number
  fallback?: string
  fallbackWidth?: number
  variants?: { url: string, width: number }[]
}>(), { quality: 82 })

const emit = defineEmits<{ load: [] }>()

const image = useImage()
const widths = [320, 360, 448, 640, 768, 960, 1080, 1200]
const staticVariants: Record<string, { width: number, url: string }[]> = staticImages
const element = ref<HTMLImageElement>()
const failed = ref<string[]>([])
const originalOnly = ref(false)

// Validate the source URL to ensure it is a valid local or remote image path
function validSource(source?: string | null) {
  const value = source?.trim()
  if (!value || /[\\\s]/.test(value)) return undefined
  if (value.startsWith('/') && !value.startsWith('//')) return value
  if (/^https?:\/\//i.test(value) && URL.canParse(value)) return value
}

const primary = computed(() => validSource(props.src))
const fallback = computed(() => validSource(props.fallback))
const source = computed(() => [primary.value, fallback.value].find(value => value && !failed.value.includes(value)))
const sourceWidth = computed(() => source.value === primary.value ? props.sourceWidth : props.fallbackWidth)
const candidates = computed(() => {
  const path = source.value
  if (originalOnly.value || !props.sizes || !path) return []

  // api variants belong to the primary image only.
  if (path === primary.value && props.variants?.length) return props.variants

  // bundled variants are ready to serve without runtime image processing.
  if (staticVariants[path]) return staticVariants[path]

  // resize local photos only when we know their original width.
  if (!sourceWidth.value || !/^\/picture\/[\w./-]+\.(jpe?g|png|webp)$/i.test(path)) return []

  const maxWidth = Math.min(sourceWidth.value, 1200)
  return [...widths.filter(width => width < maxWidth), maxWidth].map(width => ({
    width,
    url: image(path, { width, format: 'webp', quality: props.quality }),
  }))
})
const srcset = computed(() => candidates.value.length
  ? candidates.value.map(({ width, url }) => `${url} ${width}w`).join(', ')
  : undefined)

function onError() {
  if (!source.value) return

  // try the original photo before switching to the fallback
  if (candidates.value.length) {
    originalOnly.value = true
    return
  }
  failed.value = [...failed.value, source.value]
  originalOnly.value = false
}

watch([primary, fallback, () => props.variants], () => {
  failed.value = []
  originalOnly.value = false
})

onMounted(() => {
  if (!source.value || !element.value?.complete) return
  if (element.value.naturalWidth) emit('load')
  else onError()
})
</script>

<template>
  <img
    ref="element"
    :sizes="srcset ? sizes : undefined"
    :srcset="srcset"
    :src="candidates[0]?.url || source"
    :alt="alt"
    :width="width"
    :height="height"
    :style="{ aspectRatio }"
    :loading="loading"
    :fetchpriority="fetchpriority"
    @load="emit('load')"
    @error="onError"
  >
</template>
