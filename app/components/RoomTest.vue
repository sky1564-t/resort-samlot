<!-- app/components/RoomTest.vue -->
<script setup lang="ts">
import RoomPhotoGallery from '~/components/rooms/RoomPhotoGallery.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { Room } from '~/types/room'
import { roomImageSizes } from '~/utils/roomImageSizes'

useHead({
  title: 'Rooms & Suites | Samlot Diamond Resort'
})

const route = useRoute()
const { getRooms, getHeroByPage, checkAvailability } = useApi()
const { items: cartItems, addItem, initCart } = useCart()

const addedRoomId = ref<number | string | null>(null)
const dateDialog = ref<HTMLDialogElement>()
const datePickerRoomId = ref<number | string | null>(null)
const cardDateError = ref('')
const activeFilter = ref<string>('all')
const maxPrice = ref<number | ''>('')
const adultCount = ref(1)
const childCount = ref(0)
const availableOnly = ref(false)
const quantity = ref(1)
const availability = ref<Record<number, { remaining_units: number; message: string } | null>>({})
const checking = ref(false)
let requestVersion = 0
let addedTimer: ReturnType<typeof setTimeout> | null = null

const { data: rooms, pending, error, refresh } = await useAsyncData<Room[]>(
  'public-rooms',
  async () => {
    const res = await getRooms()
    return Array.isArray(res) ? res : []
  },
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

const addDaysIso = (isoDate: string, days: number) => {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return ''
  return toLocalIso(new Date(y, m - 1, d + days))
}

const today = toLocalIso(new Date())
const tomorrow = addDaysIso(today, 1)

const searchForm = reactive({
  checkIn: (route.query.checkIn as string) || today,
  checkOut: (route.query.checkOut as string) || tomorrow,
})

const filterTabs = computed(() => {
  const tabs: Array<{ key: string; label: string }> = [{ key: 'all', label: 'All Rooms' }]
  const seen = new Set<string>()
  for (const room of rooms.value) {
    const raw = (room.bed_type || room.name).trim()
    if (!raw) continue
    const key = raw.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      tabs.push({ key, label: raw })
    }
  }
  return tabs
})

const matchingRooms = computed(() => rooms.value.filter(room => {
  const search = (room.bed_type || room.name).trim().toLowerCase()
  return (activeFilter.value === 'all' || search === activeFilter.value)
    && room.max_adults >= adultCount.value && room.max_children >= childCount.value
    && (maxPrice.value === '' || Number(room.price_per_night) <= maxPrice.value)
}))
const filteredRooms = computed(() => matchingRooms.value.filter(
  room => !availableOnly.value || checking.value || (availability.value[room.id]?.remaining_units ?? 0) > 0,
))

// ignore results from a date range the guest has already changed.
watch([rooms, () => searchForm.checkIn, () => searchForm.checkOut], async ([matches, start, end]) => {
  const version = ++requestVersion
  availability.value = {}
  checking.value = !!start && !!end && start < end
  if (!checking.value || import.meta.server) return
  const results = await Promise.all(matches.map(async room => {
    try {
      return [room.id, await checkAvailability(room.id, start, end)] as const
    } catch {
      return [room.id, null] as const
    }
  }))
  if (version !== requestVersion) return
  availability.value = Object.fromEntries(results)
  checking.value = false
}, { immediate: import.meta.client })

const activeDateRoom = computed(
  () => rooms.value.find((r) => r.id === datePickerRoomId.value) ?? null
)

const calcNights = (checkIn: string, checkOut: string): number => {
  if (!checkIn || !checkOut) return 0
  const start = new Date(`${checkIn}T00:00:00`)
  const end = new Date(`${checkOut}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000)
  return diff > 0 ? diff : 0
}

const selectedNights = computed(() =>
  calcNights(searchForm.checkIn, searchForm.checkOut)
)

watch(
  () => searchForm.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!searchForm.checkOut || searchForm.checkOut <= newIn) {
      searchForm.checkOut = addDaysIso(newIn, 1)
    }
  }
)

const openCartDateCheck = async (room: Room) => {
  cardDateError.value = ''
  if (!searchForm.checkIn) searchForm.checkIn = today
  if (!searchForm.checkOut || searchForm.checkOut <= searchForm.checkIn) {
    searchForm.checkOut = addDaysIso(searchForm.checkIn, 1)
  }
  quantity.value = 1
  datePickerRoomId.value = room.id
  await nextTick()
  dateDialog.value?.showModal()
}

const closeDatePopup = () => {
  dateDialog.value?.close()
  datePickerRoomId.value = null
  cardDateError.value = ''
}

const confirmAddRoomToCart = (room: Room) => {
  cardDateError.value = ''

  if (!searchForm.checkIn) {
    cardDateError.value = 'Please select a Check-In date.'
    return
  }
  if (searchForm.checkIn < today) {
    cardDateError.value = 'Check-In date cannot be earlier than today.'
    return
  }
  const nights = calcNights(searchForm.checkIn, searchForm.checkOut)
  if (!searchForm.checkOut || nights < 1) {
    cardDateError.value = 'Check-Out date must be after Check-In.'
    return
  }

  const inventory = availability.value[room.id]
  const alreadySelected = cartItems.value.filter(item => item.id === `stay-${room.id}`
    && item.checkIn === searchForm.checkIn && item.checkOut === searchForm.checkOut)
    .reduce((total, item) => total + item.quantity, 0)
  if (!inventory || !Number.isInteger(quantity.value) || quantity.value < 1 || quantity.value + alreadySelected > inventory.remaining_units) {
    cardDateError.value = 'This quantity is unavailable for your selected dates.'
    return
  }

  addItem({
    quantity: quantity.value,
    id: `stay-${room.id}`,
    name: room.name,
    price: Number(room.price_per_night),
    image: room.cover_image || '/picture/cam2.jpg',
    itemType: 'stay',
    unitLabel: '/ night',
    checkIn: searchForm.checkIn,
    checkOut: searchForm.checkOut,
    nights,
  })

  closeDatePopup()
  addedRoomId.value = room.id
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    addedRoomId.value = null
  }, 900)
}

const getRoomBookingLink = (room: Room) => ({
  path: '/booking',
  query: {
    room: room.name,
    checkIn: searchForm.checkIn,
    checkOut: searchForm.checkOut,
    guests: String(adultCount.value),
    children: String(childCount.value),

  }
})

const getRoomCartQty = (room: Room) =>
  cartItems.value
    .filter((i) => i.id === `stay-${room.id}`)
    .reduce((sum, i) => sum + i.quantity, 0)

const formatRoomMeta = (room: Room) => {
  const parts: string[] = []
  if (room.bed_type) parts.push(room.bed_type)
  const totalGuests = (room.max_adults || 0) + (room.max_children || 0)
  if (totalGuests > 0) parts.push(`${totalGuests} Guests`)
  if (room.size_sqm) parts.push(`${room.size_sqm} m²`)
  return parts.join(' • ')
}

onMounted(() => {
  initCart()
})

onBeforeUnmount(() => {
  if (addedTimer) clearTimeout(addedTimer)
})
</script>

<template>
  <div class="min-h-screen bg-gradient-to-b from-white via-[#EFF3EE] to-[#DCE4DC] pt-28 md:pt-32 pb-16 md:pb-24 font-['Inter',sans-serif] text-neutral-900">
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Our Rooms Section Header -->
      <div class="mb-10 text-center">
        <p class="mb-2 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
          {{ hero?.eyebrow || 'Mountain Sanctuary' }}
        </p>
        <h2 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium text-[#17362D]">
          {{ hero?.title || 'Our Rooms' }}
        </h2>
        <p class="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
          {{ hero?.description || 'Surrounded by Samlot hills, mist, and organic orchards for a peaceful stay.' }}
        </p>

        <!-- Category Pill Filter Bar -->
        <div class="mt-8 flex flex-wrap justify-center gap-2.5">
          <button
            v-for="tab in filterTabs"
            :key="tab.key"
            type="button"
            :aria-pressed="activeFilter === tab.key"
            @click="activeFilter = tab.key"
            :class="[
              'rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition cursor-pointer',
              activeFilter === tab.key
                ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                : 'border border-neutral-300 bg-white text-neutral-700 hover:border-[#17362D] hover:text-[#17362D]'
            ]"
          >
            {{ tab.label }}
          </button>
        </div>
      </div>

      <section aria-label="Find an accommodation" class="mb-8 grid gap-4 rounded-3xl border border-[#17362D]/10 bg-[#FAF9F6] p-4 sm:grid-cols-2 lg:grid-cols-5">
        <ResortDatePicker v-model="searchForm.checkIn" label="Check-in" :min-date="today" />
        <ResortDatePicker v-model="searchForm.checkOut" label="Check-out" :min-date="addDaysIso(searchForm.checkIn, 1)" />
        <div class="grid grid-cols-2 gap-2">
          <label class="text-sm">Adults<input v-model.number="adultCount" type="number" min="1" class="mt-1 w-full rounded-xl border px-3 py-2"></label>
          <label class="text-sm">Children<input v-model.number="childCount" type="number" min="0" class="mt-1 w-full rounded-xl border px-3 py-2"></label>
        </div>
        <label class="text-sm">Max. nightly rate ($)<input v-model.number="maxPrice" type="number" min="0" class="mt-1 w-full rounded-xl border px-3 py-2" placeholder="Any price"></label>
        <label class="flex items-center gap-2 text-sm"><input v-model="availableOnly" type="checkbox" class="accent-[#17362D]"> Available only</label>
      </section>

      <div v-if="error" role="alert" class="rounded-2xl bg-white p-6 text-center">
        <p>Rooms could not be loaded.</p>
        <button type="button" class="mt-3 underline" @click="refresh()">Try again</button>
      </div>
      <!-- Loading Skeleton -->
      <div v-else-if="pending" class="grid gap-6 md:grid-cols-3">
        <div
          v-for="n in 3"
          :key="n"
          class="h-[340px] motion-safe:animate-pulse rounded-3xl bg-white/70 shadow-sm"
        />
      </div>

      <!-- 3-Column Accommodations Grid -->
      <div v-else-if="filteredRooms.length" class="grid gap-6 md:grid-cols-3">
        <div
          v-for="room in filteredRooms"
          :key="room.id"
          class="group flex flex-col overflow-hidden rounded-3xl bg-white shadow-[0_12px_32px_-12px_rgba(23,54,45,0.16)] motion-safe:transition motion-safe:duration-300 motion-safe:hover:-translate-y-1 hover:shadow-[0_18px_40px_-12px_rgba(23,54,45,0.22)]"
        >
          <RoomPhotoGallery :room="room" :sizes="roomImageSizes" />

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
              <p role="status" class="mt-3 text-sm font-medium text-[#17362D]">
                {{ checking ? 'Checking your dates?' : availability[room.id]
                  ? (availability[room.id]!.remaining_units
                    ? `${availability[room.id]!.remaining_units} available for your stay`
                    : (availability[room.id]!.message || 'Unavailable for your dates'))
                  : 'Availability could not be confirmed' }}
              </p>
              <details v-if="room.amenities?.length" class="mt-3 text-sm text-neutral-600">
                <summary class="cursor-pointer font-medium text-[#17362D]">Amenities</summary>
                <ul class="mt-2 list-disc space-y-1 pl-5"><li v-for="amenity in room.amenities" :key="amenity">{{ amenity }}</li></ul>
              </details>
            </div>

            <div class="mt-5 flex items-center justify-between gap-2 border-t border-neutral-100 pt-4">
              <NuxtLink
                v-if="room.slug"
                :to="`/rooms/${room.slug}`"
                class="text-xs font-medium text-neutral-600 transition hover:text-[#17362D]"
              >
                View Details →
              </NuxtLink>

              <div class="flex items-center gap-2">
                <button
                  type="button"
                  @click="openCartDateCheck(room)"
                  class="cursor-pointer rounded-full border border-[#17362D]/25 bg-neutral-50 px-3.5 py-1.5 text-xs font-medium text-[#17362D] transition hover:border-[#17362D] hover:bg-neutral-100"
                >
                  {{
                    addedRoomId === room.id
                      ? '✓ Added'
                      : getRoomCartQty(room) > 0
                        ? `Add Cart (${getRoomCartQty(room)})`
                        : 'Add to Cart'
                  }}
                </button>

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
      </div>

      <p v-else class="py-16 text-center text-neutral-500">
        No rooms match your filters. Try different dates, guest counts, or price limits.
      </p>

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

    <dialog ref="dateDialog" aria-labelledby="cart-stay-title"
      class="fixed inset-0 m-auto w-[min(94vw,32rem)] max-w-none rounded-3xl bg-[#FAF9F6] backdrop:bg-[#0B1518]/60"
      @close="datePickerRoomId = null">
        <div v-if="activeDateRoom" class="w-full max-w-lg rounded-3xl border border-neutral-200/80 bg-[#FAF9F6] p-6 shadow-2xl sm:p-7">
          <!-- Modal Header -->
          <label class="mt-4 block text-sm text-[#17362D]">
            Rooms
            <input v-model.number="quantity" type="number" min="1" :max="availability[activeDateRoom.id]?.remaining_units || 1" class="ml-2 w-20 rounded-xl border px-3 py-2">
          </label>
          <div class="flex items-start justify-between gap-4 border-b border-neutral-200/80 pb-4">
            <div class="flex items-center gap-3.5">
              <ResponsiveImage
                :src="activeDateRoom.cover_image || '/picture/cam2.jpg'"
                :variants="activeDateRoom.image_variants"
                sizes="64px"
                :alt="activeDateRoom.name"
                class="h-14 w-16 rounded-xl object-cover bg-neutral-200"
              />
              <div>
                <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.22em] text-[#C8A45D]">
                  Select Stay Dates
                </p>
                <h3 id="cart-stay-title" class="font-['Cinzel'] text-lg font-semibold text-[#17362D]">
                  {{ activeDateRoom.name }}
                </h3>
                <p class="text-xs text-neutral-500">
                  ${{ Number(activeDateRoom.price_per_night) }} / night
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-label="Close popup"
              @click="closeDatePopup"
              class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-neutral-400 transition hover:bg-neutral-200/70 hover:text-neutral-800"
            >
              ✕
            </button>
          </div>

          <!-- ResortDatePicker Calendar Inputs -->
          <div class="mt-5 grid gap-4 sm:grid-cols-2">
            <div class="relative z-20">
              <label class="mb-1.5 block text-xs font-medium tracking-wide text-neutral-700">
                Check In
              </label>
              <ResortDatePicker
                v-model="searchForm.checkIn"
                placeholder="Select check-in date"
                :min-date="today"
              />
            </div>

            <div class="relative z-10">
              <label class="mb-1.5 block text-xs font-medium tracking-wide text-neutral-700">
                Check Out
              </label>
              <ResortDatePicker
                v-model="searchForm.checkOut"
                placeholder="Select check-out date"
                :min-date="searchForm.checkIn || tomorrow"
                align="right"
              />
            </div>
          </div>

          <p v-if="cardDateError" role="alert" class="mt-3 text-xs font-medium text-red-600">
            {{ cardDateError }}
          </p>

          <!-- Footer Summary & Confirm Button -->
          <div class="mt-6 flex items-center justify-between gap-4 border-t border-neutral-200/80 pt-5">
            <div>
              <p class="text-xs text-neutral-500">
                {{ selectedNights }} night{{ selectedNights !== 1 ? 's' : '' }}
              </p>
              <p class="font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
                {{ checking ? 'Checking…' : availability[activeDateRoom.id]
                  ? `${availability[activeDateRoom.id]!.remaining_units} available`
                  : 'Availability unconfirmed' }}
              </p>
            </div>

            <div class="flex items-center gap-2.5">
              <button
                type="button"
                @click="closeDatePopup"
                class="cursor-pointer rounded-full border border-neutral-300 bg-white px-5 py-2.5 text-xs font-semibold text-neutral-700 transition hover:border-neutral-400"
              >
                Cancel
              </button>
              <button
                type="button"
                @click="confirmAddRoomToCart(activeDateRoom)"
                class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold text-[#D4AF37] shadow-md transition hover:bg-[#1f473b]"
              >
                Confirm &amp; Add
              </button>
            </div>
          </div>
        </div>
    </dialog>
  </div>
</template>
