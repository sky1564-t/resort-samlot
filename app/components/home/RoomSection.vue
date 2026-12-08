<!-- app/components/home/RoomSection.vue -->
<script setup lang="ts">
import { computed } from 'vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { Room } from '~/types/room'

const { getRooms } = useApi()

// Fallback data for rooms in case the API fails or returns no results
const fallbackImage = '/picture/cam2.jpg'
const imageWidths: Record<string, number> = {
  [fallbackImage]: 4096,
  '/picture/31.jpg': 1311,
  '/picture/22.jpg': 2048,
}
const cardSizes = '(min-width: 1344px) 404px, (min-width: 1024px) calc((100vw - 128px) / 3 - 2px), (min-width: 768px) calc((100vw - 112px) / 3 - 2px), (min-width: 640px) calc(100vw - 50px), calc(100vw - 34px)'

type FallbackRoom = Omit<Partial<Room>, 'id'> & {
  id: number
  name: string
  price_per_night: number
}

const fallbackRooms: FallbackRoom[] = [
  {
    id: 901,
    name: 'Cozy Small Tent (T-01 - T-06)',
    slug: '',
    bed_type: '1 King Bed',
    max_adults: 2,
    price_per_night: 15,
    cover_image: '/picture/cam2.jpg',
    description:
      'Misty mountain view deck, warm lighting, shared pool access, and free Sanctuary Lodge storm backup.',
  },
  {
    id: 902,
    name: 'Panoramic Large Tent (LT-01 - LT-04)',
    slug: '',
    bed_type: '2 Queen Beds',
    max_adults: 4,
    price_per_night: 25,
    cover_image: '/picture/31.jpg',
    description:
      'Spacious family wooden deck near the orchard path with Sanctuary Lodge all-weather protection.',
  },
  {
    id: 903,
    name: 'Mountain Homestay Cabin (H-01 - H-03)',
    slug: '',
    bed_type: 'Private Cabin',
    max_adults: 2,
    price_per_night: 45,
    cover_image: '/picture/22.jpg',
    description:
      'Solid private wooden cabin with en-suite bathroom, hot/cold water, and mountain balcony.',
  },
]

const { data: rooms, pending } = await useAsyncData(
  'home-featured-rooms',
  async () => {
    try {
      const res: any = await getRooms()
      const list = Array.isArray(res) ? res : (res?.results || [])
      return list.slice(0, 3)
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const displayRooms = computed(() =>
  rooms.value.length ? rooms.value : fallbackRooms
)

const formatNightlyRate = (rate: unknown) => {
  const num = Number(rate)
  return Number.isFinite(num) ? `$${num}/night` : '$0/night'
}

const formatMeta = (room: any) => {
  const parts: string[] = []
  if (room.bed_type) parts.push(room.bed_type)
  const guests = (room.max_adults || 0) + (room.max_children || 0)
  if (guests > 0) parts.push(`Up to ${guests} Guests`)
  if (room.size_sqm) parts.push(`${room.size_sqm} m²`)
  return parts.join(' • ')
}
</script>

<template>
  <section class="bg-[#FAF9F6] py-16 md:py-24 px-4 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-neutral-900">
    <div class="mx-auto max-w-7xl">
      <!-- Section Heading -->
      <div class="mx-auto mb-10 md:mb-16 max-w-2xl text-center">
        <p class="mb-2 md:mb-3 font-['Cinzel'] text-xs sm:text-sm uppercase tracking-[4px] md:tracking-[5px] text-[#C8A45D]">
          Mountain Stays
        </p>
        <h2 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium text-[#17362D]">
          Rooms, Tents &amp; Cabins
        </h2>
        <p class="mt-3 md:mt-4 text-sm sm:text-base leading-relaxed text-neutral-600">
          Wake up to Samlot mountain mist in cozy tents, spacious family tents, or solid wooden homestay cabins.
        </p>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="pending" class="grid gap-6 md:grid-cols-3 md:gap-8">
        <div
          v-for="n in 3"
          :key="n"
          class="h-[380px] animate-pulse rounded-3xl bg-white shadow-sm"
        />
      </div>

      <!-- 3-Card Showcase -->
      <div v-else class="grid gap-6 md:grid-cols-3 md:gap-8">
        <article
          v-for="room in displayRooms"
          :key="room.id"
          class="group flex flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-[0_12px_32px_-12px_rgba(23,54,45,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-12px_rgba(23,54,45,0.18)]"
        >
          <NuxtLink
            :to="room.slug ? `/rooms/${room.slug}` : '/rooms'"
            class="relative block aspect-[4/3] w-full overflow-hidden bg-neutral-100"
          >
            <ResponsiveImage
              :src="room.cover_image || fallbackImage"
              :alt="room.name"
              :sizes="cardSizes"
              :source-width="imageWidths[room.cover_image || fallbackImage]"
              :fallback="fallbackImage"
              :fallback-width="imageWidths[fallbackImage]"
              loading="lazy"
              decoding="async"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </NuxtLink>

          <div class="flex flex-1 flex-col justify-between p-5 sm:p-6">
            <div class="min-w-0">
              <div class="flex items-start justify-between gap-3">
                <h3 class="min-w-0 font-['Cinzel'] text-lg sm:text-xl font-medium leading-snug text-[#17362D]">
                  {{ room.name }}
                </h3>
                <span class="shrink-0 text-sm sm:text-base font-bold text-[#C8A45D]">
                  {{ formatNightlyRate(room.price_per_night) }}
                </span>
              </div>

              <p
                v-if="formatMeta(room)"
                class="mt-1.5 text-xs font-medium text-neutral-500"
              >
                {{ formatMeta(room) }}
              </p>

              <p
                v-if="room.description"
                class="mt-3 text-xs sm:text-sm leading-relaxed text-neutral-600 line-clamp-2"
              >
                {{ room.description }}
              </p>
            </div>

            <div class="mt-5 flex items-center justify-between gap-3 border-t border-neutral-100 pt-4">
              <NuxtLink
                :to="room.slug ? `/rooms/${room.slug}` : '/rooms'"
                class="text-xs font-semibold text-[#17362D] transition hover:text-[#C8A45D]"
              >
                Explore Stay →
              </NuxtLink>

              <NuxtLink
                :to="{ path: '/booking', query: { room: room.name } }"
                class="shrink-0 rounded-full bg-[#17362D] px-4 py-2 text-xs font-semibold text-[#D4AF37] transition hover:bg-[#1f473b]"
              >
                Reserve
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <!-- Bottom CTA -->
      <div class="mt-10 md:mt-14 text-center">
        <NuxtLink
          to="/rooms"
          class="inline-flex items-center justify-center rounded-full border border-[#17362D] px-7 py-3 sm:px-8 sm:py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#17362D] transition hover:bg-[#17362D] hover:text-white"
        >
          View All Rooms &amp; Stays
        </NuxtLink>
      </div>
    </div>
  </section>
</template>
