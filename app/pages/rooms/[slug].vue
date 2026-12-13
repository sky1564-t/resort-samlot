<!-- app/pages/rooms/[slug].vue -->
<script setup lang="ts">
import RoomPhotoGallery from '~/components/rooms/RoomPhotoGallery.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { Room } from '~/types/room'

const api = useApi()
const route = useRoute()
const slug = computed(() => String(route.params.slug || ''))

const { data: room, pending, error } = await useAsyncData<Room | null>(
  () => `room-${slug.value}`,
  async () => {
    if (!slug.value) return null
    return await api.getRoom(slug.value)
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

const checkIn = ref(typeof route.query.checkIn === 'string' ? route.query.checkIn : '')
const checkOut = ref(typeof route.query.checkOut === 'string' ? route.query.checkOut : '')
const { availability, availabilityStatus, checkAvailability, resetAvailability } = useRooms()
watch([checkIn, checkOut, slug], () => resetAvailability())

const checkDates = async () => {
  if (!room.value || checkOut.value <= checkIn.value) return
  try {
    await checkAvailability(room.value.id, checkIn.value, checkOut.value)
  } catch {
    // the availability state provides the error message.
  }
}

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
        <ResponsiveImage
          :src="heroImage || '/picture/34.jpg'"
          :variants="room.cover_image ? room.image_variants : room.images?.[0]?.image_variants"
          :alt="room.name"
          sizes="100vw"
          loading="eager"
          class="absolute inset-0 h-full w-full object-cover"
        />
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

              <div class="mt-8 overflow-hidden rounded-3xl">
                <RoomPhotoGallery :room="room" sizes="(min-width: 1024px) 55vw, 94vw" />
              </div>
              <details v-if="amenityList.length" class="mt-8 rounded-2xl border border-neutral-200 bg-[#FAF9F6] p-5">
                <summary class="cursor-pointer font-['Cinzel'] text-xl text-[#17362D]">Amenities</summary>
                <ul class="mt-4 grid list-disc gap-2 pl-5 text-sm text-neutral-700 sm:grid-cols-2">
                  <li v-for="amenity in amenityList" :key="amenity.key">{{ amenity.label }}</li>
                </ul>
              </details>
            </div>

            <aside class="h-fit rounded-3xl border border-[#17362D]/10 bg-[#FAF9F6] p-6 lg:sticky lg:top-28">
              <h2 class="font-['Cinzel'] text-xl text-[#17362D]">Plan your stay</h2>
              <p class="mb-5 mt-2 text-sm text-neutral-700">${{ room.price_per_night }} listed nightly rate</p>
              <div class="space-y-3">
                <ResortDatePicker v-model="checkIn" label="Check-in" />
                <ResortDatePicker v-model="checkOut" label="Check-out" :min-date="checkIn" />
              </div>
              <button type="button" :disabled="!checkIn || checkOut <= checkIn || availabilityStatus === 'checking'"
                class="mt-4 w-full rounded-full border border-[#17362D] px-4 py-3 text-sm text-[#17362D] disabled:opacity-50" @click="checkDates">
                {{ availabilityStatus === 'checking' ? 'Checking…' : 'Check availability' }}
              </button>
              <p role="status" class="mt-3 text-sm text-neutral-700">
                {{ availability?.available ? `${availability.remaining_units} available for your stay`
                  : availability?.message || (availabilityStatus === 'error' ? 'Availability could not be checked. Try again.' : '') }}
              </p>
              <NuxtLink :to="{ path: '/booking', query: { room: room.slug, checkIn, checkOut } }"
                class="mt-4 block rounded-full bg-[#17362D] px-4 py-3 text-center text-sm text-white">Continue to booking</NuxtLink>
            </aside>
          </div>
        </div>
      </section>
    </template>
  </div>
</template>
