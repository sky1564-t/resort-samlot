<script setup lang="ts">
import { releaseGalleryPreview, requestGalleryPreview } from '~/utils/galleryPreviewSlots'

const props = withDefaults(defineProps<{ src: string, poster?: string, enabled?: boolean }>(), {
  enabled: true,
})

const tile = ref<HTMLElement>()
const video = ref<HTMLVideoElement>()
const posterImage = ref<HTMLImageElement>()
const loadedPoster = ref<string>()
const failedPoster = ref<string>()
const failedVideo = ref(false)
const started = ref(false)
const active = ref(false)
const playing = ref(false)
const slot = Symbol()
let observer: IntersectionObserver | undefined
let motion: MediaQueryList | undefined
let visible = false

function stop() {
  active.value = false
  playing.value = false
  video.value?.pause()
  releaseGalleryPreview(slot)
}

function onVideoError() {
  failedVideo.value = true
  stop()
}

async function play() {
  active.value = true
  started.value = true
  await nextTick()
  if (!active.value || !video.value) return

  video.value.muted = true
  try {
    await video.value.play()
  } catch (error) {
    // leaving the viewport can interrupt a pending play request.
    if (active.value && !(error instanceof DOMException && error.name === 'AbortError')) {
      onVideoError()
    }
  }
}

function updatePlayback() {
  const posterReady = !props.poster || loadedPoster.value === props.poster || failedPoster.value === props.poster
  if (visible && posterReady && props.enabled && !motion?.matches && !document.hidden && !failedVideo.value) {
    requestGalleryPreview(slot, play)
  } else {
    stop()
  }
}

function onPosterReady() {
  loadedPoster.value = props.poster
  updatePlayback()
}

function onPosterError() {
  failedPoster.value = props.poster
  updatePlayback()
}

onMounted(() => {
  motion = window.matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', updatePlayback)
  document.addEventListener('visibilitychange', updatePlayback)
  if (!tile.value || !('IntersectionObserver' in window)) return

  observer = new IntersectionObserver(([entry]) => {
    visible = Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.25)
    updatePlayback()
  }, { threshold: [0, 0.25] })
  observer.observe(tile.value)
  // a cached poster can finish before the hydration handlers are attached.
  if (posterImage.value?.complete) {
    if (posterImage.value.naturalWidth) onPosterReady()
    else onPosterError()
  }
})

watch([() => props.enabled, () => props.poster], updatePlayback)

onBeforeUnmount(() => {
  observer?.disconnect()
  motion?.removeEventListener('change', updatePlayback)
  document.removeEventListener('visibilitychange', updatePlayback)
  stop()
})
</script>

<template>
  <span ref="tile" class="absolute inset-0 block overflow-hidden bg-neutral-900" aria-hidden="true">
    <img
      v-if="poster && failedPoster !== poster"
      ref="posterImage"
      :src="poster"
      alt=""
      loading="lazy"
      decoding="async"
      class="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transform-none"
      @load="onPosterReady"
      @error="onPosterError"
    >
    <video
      v-if="started && !failedVideo"
      ref="video"
      :src="src"
      preload="none"
      muted
      loop
      playsinline
      class="absolute inset-0 h-full w-full object-cover transition-all duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:transform-none"
      :class="playing ? 'opacity-100' : 'opacity-0'"
      @playing="playing = active"
      @error="onVideoError"
    />
    <span v-if="!playing" class="absolute inset-0 flex items-center justify-center">
      <span class="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white">
        <svg viewBox="0 0 24 24" class="h-5 w-5" fill="currentColor">
          <path d="M8 5v14l11-7z" />
        </svg>
      </span>
    </span>
  </span>
</template>
