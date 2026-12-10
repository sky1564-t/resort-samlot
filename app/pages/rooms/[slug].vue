<!-- app/pages/rooms/[slug].vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { Room } from '~/types/room'

const api = useApi()
const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))

const { data: room, pending, error } = await useAsyncData<Room | null>(
  () => `room-${slug.value}`,
  async () => {
    if (!slug.value) return null
    try {
      return await api.getRoom(slug.value)
    } catch {
      return null
    }
  },
  {
    watch: [slug],
    default: () => null,
  }
)

useHead(() => ({
  title: room.value
    ? `${room.value.name} | Samlot Diamond Resort`
    : 'Room Details',
}))

const heroImage = computed(() => {
  return room.value?.cover_image || room.value?.images?.[0]?.image || null
})

const amenityList = computed(() => {
  const raw = room.value?.amenities
  if (!Array.isArray(raw)) return []
  return raw.map((item: any, idx: number) => {
    if (typeof item === 'string') {
      return { key: `${item}-${idx}`, label: item }
    }
    return {
      key: item?.id ?? `${item?.name || 'amenity'}-${idx}`,
      label: item?.name || String(item ?? ''),
    }
  })
})
</script>

<template>
  <div>
    <div
      v-if="pending"
      class="flex min-h-[60vh] items-center justify-center"
    >
      Loading...
    </div>

    <div
      v-else-if="error || !room"
      class="flex min-h-[60vh] items-center justify-center"
    >
      <p class="text-red-600">
        Unable to load room.
      </p>
    </div>

    <template v-else>
      <!-- Hero -->
      <section class="relative h-[70vh] overflow-hidden">
        <img
          v-if="heroImage"
          :src="heroImage"
          :alt="room.name"
          class="absolute inset-0 h-full w-full object-cover"
        />

        <img
          v-else
          src="/picture/34.jpg"
          :alt="room.name"
          class="absolute inset-0 h-full w-full object-cover"
        >

        <div class="absolute inset-0 bg-black/45" />

        <div class="relative flex h-full items-center justify-center px-6 text-center text-white">
          <div>
            <p class="mb-4 text-sm uppercase tracking-[0.35em] text-[#d4af37]">
              Accommodation
            </p>

            <h1 class="font-serif text-5xl md:text-7xl">
              {{ room.name }}
            </h1>
          </div>
        </div>
      </section>

      <!-- Content -->
      <section class="bg-white py-20">
        <div class="mx-auto max-w-7xl px-6">
          <div class="grid gap-16 lg:grid-cols-[2fr_380px]">
            <!-- Main -->
            <div>
              <h2 class="font-serif text-4xl">
                About This Room
              </h2>

              <p class="mt-6 leading-8 text-neutral-600">
                {{ room.description }}
              </p>

              <!-- Gallery -->
              <div
                v-if="room.images && room.images.length"
                class="mt-14 grid gap-4 md:grid-cols-2"
              >
                <ResponsiveImage
                  v-for="image in room.images"
                  :key="image.id"
                  :src="image.image"
                  :variants="image.image_variants"
                  sizes="(min-width: 1024px) 30vw, (min-width: 768px) 50vw, 100vw"
                  :alt="image.caption || room.name"
                  class="h-[280px] w-full rounded-2xl object-cover"
                />
              </div>

              <!-- Amenities -->
              <div
                v-if="amenityList.length"
                class="mt-16"
              >
                <h3 class="font-serif text-3xl">
                  Amenities
                </h3>

                <div class="mt-8 grid gap-4 sm:grid-cols-2">
                  <div
                    v-for="amenity in amenityList"
                    :key="amenity.key"
                    class="rounded-xl border border-neutral-200 p-4"
                  >
                    {{ amenity.label }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Sidebar -->
            <RoomsRoomSidebar
              :room="room"
            />
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
