<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { Room } from '~/types/room'

const props = defineProps<{ room: Room; sizes: string }>()
const index = ref(0)
const preview = ref<HTMLDialogElement>()
const trigger = ref<HTMLButtonElement>()
const previewOpen = ref(false)

const photos = computed(() => {
  const { room } = props
  const images = (room.images ?? []).map(image => ({
    src: image.image,
    variants: image.image_variants,
    alt: image.caption || room.name,
  }))
  if (room.cover_image && !images.some(image => image.src === room.cover_image)) {
    images.unshift({ src: room.cover_image, variants: room.image_variants, alt: room.name })
  }
  return images.length ? images : [{ src: '/picture/cam2.jpg', variants: undefined, alt: room.name }]
})
watch(() => props.room.id, () => { index.value = 0 })
const photo = computed(() => photos.value[index.value] ?? photos.value[0]!)
const move = (step: number) => {
  index.value = (index.value + step + photos.value.length) % photos.value.length
}
const { msg } = useResortLanguage()
</script>

<template>
  <div
    class="relative resort-media"
    role="group"
    :aria-label="`${room.name} photos`"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <button
      ref="trigger"
      type="button"
      class="block size-full focus-visible:outline focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-resort-gold"
      :aria-label="`Enlarge ${room.name} photo`"
      @click="preview?.showModal(); previewOpen = true"
    >
      <ResponsiveImage :src="photo.src" :alt="photo.alt" :variants="photo.variants" :sizes="sizes" class="size-full object-cover" />
    </button>
    <div v-if="photos.length > 1" class="absolute inset-x-3 bottom-3 flex items-center justify-between">
      <button type="button" :aria-label="msg('PreviousPhoto')" class="size-10 rounded-full bg-resort-surface text-resort-forest shadow" @click="move(-1)">‹</button>
      <span role="status" class="rounded-full bg-resort-forest/90 px-3 py-1 text-xs text-white">{{ index + 1 }} / {{ photos.length }}</span>
      <button type="button" :aria-label="msg('NextPhoto')" class="size-10 rounded-full bg-resort-surface text-resort-forest shadow" @click="move(1)">›</button>
    </div>
    <dialog
      ref="preview"
      :aria-label="`${room.name} photo preview`"
      class="fixed inset-0 m-auto w-[min(94vw,70rem)] max-w-none rounded-2xl bg-resort-forest p-3 text-white backdrop:bg-black/80"
      @close="previewOpen = false; trigger?.focus()"
    >
      <div class="mb-2 flex items-center justify-between gap-4">
        <span role="status" class="text-sm">{{ index + 1 }} / {{ photos.length }}</span>
        <form method="dialog"><button autofocus class="rounded-full bg-resort-surface px-4 py-2 text-sm text-resort-forest">{{ msg('ClosePreview') }}</button></form>
      </div>
      <img v-if="previewOpen" :src="photo.src" :alt="photo.alt" class="mx-auto max-h-[72vh] w-full object-contain">
      <div v-if="photos.length > 1" class="mt-2 flex justify-between">
        <button type="button" class="p-2" @click="move(-1)">{{ msg('PreviousPhoto') }}</button>
        <button type="button" class="p-2" @click="move(1)">{{ msg('NextPhoto') }}</button>
      </div>
    </dialog>
  </div>
</template>
