<!-- app/components/RoomTest.vue -->
<script setup lang="ts">
import type { Room } from '~/types/room'

useHead({
  title: 'Rooms & Suites | Samlot Diamond Resort'
})

const router = useRouter()
const route = useRoute()
const { getRooms, getHeroByPage } = useApi()

const { data: rooms, pending } = await useAsyncData<Room[]>(
  'public-rooms',
  () => getRooms(),
  { default: () => [] }
)

const { data: hero } = await useAsyncData('hero-rooms', async () => {
  try {
    return await getHeroByPage('rooms')
  } catch {
    return null
  }
})

const toLocalIso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const today = toLocalIso(new Date())
const tomorrow = toLocalIso(new Date(Date.now() + 86400000))

const searchForm = reactive({
  checkIn: (route.query.checkIn as string) || today,
  checkOut: (route.query.checkOut as string) || tomorrow,
  guests: (route.query.guests as string) || '2 Adults'
})

const addOns = [
  { id: 'bbq', label: 'Mountain Sunset BBQ', price: 18 },
  { id: 'breakfast', label: 'Morning Cloud Breakfast', price: 8 },
  { id: 'fruit', label: 'Golden Milk Fruit Basket', price: 12 },
  { id: 'romantic', label: 'Romantic Event Setup', price: 25 }
]

const selectedAddOns = ref<string[]>([])

const toggleAddOn = (id: string) => {
  if (selectedAddOns.value.includes(id)) {
    selectedAddOns.value = selectedAddOns.value.filter((item) => item !== id)
  } else {
    selectedAddOns.value.push(id)
  }
}

watch(
  () => searchForm.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!searchForm.checkOut || searchForm.checkOut <= newIn) {
      const [y, m, d] = newIn.split('-').map(Number)
      if (y && m && d) {
        searchForm.checkOut = toLocalIso(new Date(y, m - 1, d + 1))
      }
    }
  }
)

const handleCheckAvailability = () => {
  router.push({
    path: '/booking',
    query: {
      checkIn: searchForm.checkIn,
      checkOut: searchForm.checkOut,
      guests: searchForm.guests,
      ...(selectedAddOns.value.length ? { addons: selectedAddOns.value.join(',') } : {})
    }
  })
}

const getRoomBookingLink = (room: Room) => ({
  path: '/booking',
  query: {
    room: room.name,
    checkIn: searchForm.checkIn,
    checkOut: searchForm.checkOut,
    guests: searchForm.guests,
    ...(selectedAddOns.value.length ? { addons: selectedAddOns.value.join(',') } : {})
  }
})

const formatRoomMeta = (room: Room) => {
  const parts: string[] = []
  if (room.bed_type) parts.push(room.bed_type)
  const totalGuests = (room.max_adults || 0) + (room.max_children || 0)
  if (totalGuests > 0) parts.push(`${totalGuests} Guests`)
  if (room.size_sqm) parts.push(`${room.size_sqm} m²`)
  return parts.join(' • ')
}
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-white via-[#EFF3EE] to-[#DCE4DC] pt-28 md:pt-32 pb-16 md:pb-24 font-['Inter',sans-serif] text-neutral-900">
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Loading Skeleton -->
      <div v-if="pending" class="grid gap-6 md:grid-cols-3">
        <div
          v-for="n in 3"
          :key="n"
          class="h-[340px] animate-pulse rounded-3xl bg-white/70 shadow-sm"
        />
      </div>

      <!-- 3-Column Accommodations Grid -->
      <div v-else-if="rooms.length" class="grid gap-6 md:grid-cols-3">
        <div
          v-for="room in rooms"
          :key="room.id"
          class="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_12px_32px_-12px_rgba(23,54,45,0.16)] transition duration-300 hover:-translate-y-1 hover:shadow-[0_18px_40px_-12px_rgba(23,54,45,0.22)]"
        >
          <NuxtLink
            :to="room.slug ? `/rooms/${room.slug}` : getRoomBookingLink(room)"
            class="relative block aspect-[4/3] w-full overflow-hidden bg-neutral-100"
          >
            <img
              :src="room.cover_image || '/picture/cam2.jpg'"
              :alt="room.name"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          </NuxtLink>

          <div class="flex flex-1 flex-col justify-between p-6">
            <div>
              <NuxtLink
                :to="room.slug ? `/rooms/${room.slug}` : getRoomBookingLink(room)"
                class="block font-['Cinzel'] text-2xl font-medium leading-snug text-neutral-900 transition hover:text-[#17362D]"
              >
                {{ room.name }} — ${{ Number(room.price_per_night) }}/night
              </NuxtLink>

              <p
                v-if="formatRoomMeta(room)"
                class="mt-2 text-xs text-neutral-500"
              >
                {{ formatRoomMeta(room) }}
              </p>
            </div>

            <div class="mt-5 flex items-center justify-between border-t border-neutral-100 pt-4">
              <NuxtLink
                v-if="room.slug"
                :to="`/rooms/${room.slug}`"
                class="text-xs font-medium text-neutral-600 transition hover:text-[#17362D]"
              >
                View Details →
              </NuxtLink>
              <span v-else class="text-xs text-neutral-400">Available</span>

              <NuxtLink
                :to="getRoomBookingLink(room)"
                class="rounded-full bg-[#17362D] px-4 py-1.5 text-xs font-medium text-white transition hover:bg-[#1f473b]"
              >
                Book Now
              </NuxtLink>
            </div>
          </div>
        </div>
      </div>

      <p v-else class="py-16 text-center text-neutral-500">
        No rooms available at the moment.
      </p>

      <!-- Farm-to-Table & Golden Milk Fruit Add-ons -->
      <div class="mt-12 md:mt-14">
        <h2 class="mb-5 font-['Cinzel'] text-2xl sm:text-3xl font-medium text-neutral-900">
          Farm-to-Table &amp; Golden Milk Fruit Add-ons
        </h2>

        <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label
            v-for="addon in addOns"
            :key="addon.id"
            :class="[
              'flex cursor-pointer items-start gap-3.5 rounded-2xl bg-white p-5 shadow-[0_8px_24px_-10px_rgba(23,54,45,0.14)] transition border',
              selectedAddOns.includes(addon.id)
                ? 'border-[#17362D] ring-1 ring-[#17362D]/20'
                : 'border-transparent hover:border-neutral-200'
            ]"
          >
            <input
              type="checkbox"
              :checked="selectedAddOns.includes(addon.id)"
              class="mt-1 h-4 w-4 rounded border-neutral-300 accent-[#17362D] cursor-pointer"
              @change="toggleAddOn(addon.id)"
            />
            <div>
              <p class="text-sm font-medium leading-snug text-neutral-900">
                {{ addon.label }}
              </p>
              <p class="mt-1 text-sm font-semibold text-[#17362D]">
                +${{ addon.price }}
              </p>
            </div>
          </label>
        </div>
      </div>

      <!-- Connected Availability Search Bar -->
      <!-- <form
        @submit.prevent="handleCheckAvailability"
        class="relative z-20 mt-10 flex flex-col items-stretch gap-3 rounded-2xl bg-white p-4 shadow-[0_12px_32px_-12px_rgba(23,54,45,0.14)] md:flex-row md:items-center md:gap-2 md:rounded-full md:p-2"
      >
        <div class="grid flex-1 grid-cols-2 gap-4 border-b border-neutral-200 px-4 py-2 sm:grid-cols-3 md:border-b-0 md:border-r">
          <div>
            <ResortDatePicker
              v-model="searchForm.checkIn"
              label="Check In"
              placeholder="Add date"
              :min-date="today"
              variant="pill"
            />
          </div>
          <div>
            <ResortDatePicker
              v-model="searchForm.checkOut"
              label="Check Out"
              placeholder="Add date"
              :min-date="searchForm.checkIn || tomorrow"
              variant="pill"
              align="right"
            />
          </div>
          <div class="col-span-2 sm:col-span-1">
            <label class="mb-1 block text-[10px] font-bold uppercase tracking-wider text-neutral-500">
              Guests
            </label>
            <select
              v-model="searchForm.guests"
              class="w-full bg-transparent text-xs font-semibold text-neutral-900 focus:outline-none cursor-pointer"
            >
              <option>2 Adults</option>
              <option>1 Adult</option>
              <option>Family (2A + 2C)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          class="cursor-pointer self-stretch whitespace-nowrap rounded-xl bg-[#17362D] px-7 py-3.5 text-sm font-medium text-white transition duration-300 hover:bg-[#1f473b] md:self-auto md:rounded-full"
        >
          {{ hero?.cta_text || 'Check Availability & Meals' }}
        </button>
      </form> -->

      <!-- 100% All-Weather Comfort Guarantee Banner -->
      <div class="mt-8 rounded-2xl bg-[#10373F] px-6 py-4 text-center text-white shadow-lg">
        <div class="flex flex-wrap items-center justify-center gap-3">
          <span class="flex h-7 w-7 items-center justify-center rounded-full bg-[#C8A45D]/20 text-[#D4AF37]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="h-4 w-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 3l7 4v5c0 5-3.5 8.5-7 9-3.5-.5-7-4-7-9V7l7-4z" />
              <path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4" />
            </svg>
          </span>
          <p class="font-['Cinzel'] text-sm sm:text-base md:text-lg tracking-wide text-white/95">
            100% All-Weather Comfort Guarantee — The Mountain Sanctuary Lodge
          </p>
        </div>
      </div>
    </section>
  </div>
</template>