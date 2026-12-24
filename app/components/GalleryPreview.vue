<!-- components/GalleryPreview.vue (or app/components/GalleryPreview.vue) -->
<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

export interface GalleryPreviewItem {
  id?: string | number
  title: string
  type: 'image' | 'video'
  src: string
  category?: string
  fileName?: string
  fileSize?: string
  addedAt?: string
}

const props = defineProps<{
  item: GalleryPreviewItem | null
}>()

const emit = defineEmits<{
  close: []
}>()

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && props.item) {
    emit('close')
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown)
})
</script>

<template>
  <Teleport to="body">
    <div
      v-if="item"
      class="resort-lightbox fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xs"
      @click.self="emit('close')"
    >
      <div class="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-neutral-950 text-white shadow-2xl border border-neutral-800">
        <button
          type="button"
          aria-label="Close preview"
          @click="emit('close')"
          class="absolute top-3 right-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-resort-ink hover:bg-white transition-colors cursor-pointer"
        >
          ✕
        </button>

        <div class="flex items-center justify-center bg-black min-h-[260px] max-h-[75vh]">
          <video
            v-if="item.type === 'video'"
            :key="item.src"
            :src="item.src"
            class="max-h-[75vh] w-full object-contain"
            controls
            autoplay
            playsinline
          />
          <img
            v-else
            :src="item.src"
            :alt="item.title"
            class="max-h-[75vh] w-full object-contain"
          />
        </div>

        <div class="flex flex-wrap items-center justify-between gap-3 p-4 bg-neutral-950 border-t border-neutral-800">
          <div>
            <h3 :lang="contentLanguage(item.title)" class="text-sm sm:text-base font-semibold text-white">{{ item.title }}</h3>
            <p class="text-xs text-neutral-400">
              {{ item.category || 'Resort' }}
              <span v-if="item.fileName"> · {{ item.fileName }}</span>
              <span v-if="item.fileSize"> ({{ item.fileSize }})</span>
            </p>
          </div>

          <span
            :class="[
              'px-2.5 py-1 rounded text-xs font-semibold uppercase',
              item.type === 'video' ? 'bg-amber-400 text-emerald-950' : 'bg-emerald-900 text-emerald-200',
            ]"
          >
            {{ item.type }}
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>