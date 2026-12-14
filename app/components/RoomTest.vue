<script setup lang="ts">
import RoomPhotoGallery from '~/components/rooms/RoomPhotoGallery.vue'
import type { Room } from '~/types/room'
import { roomImageSizes } from '~/utils/roomImageSizes'

const route = useRoute()
const draft = useStayDraft()
const { stayItems, initCart, replaceStays } = useCart()
const { getRooms, checkAvailability, getHeroByPage } = useApi()
const { data: rooms, pending, error, refresh } = await useAsyncData('public-rooms', getRooms, { default: () => [] })

const { data: hero } = await useAsyncData('hero-rooms', () => getHeroByPage('rooms').catch(() => null))

const localDate = (date: Date) => [
  date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0'),
].join('-')
const today = localDate(new Date())
const tomorrow = new Date()
tomorrow.setDate(tomorrow.getDate() + 1)
const search = reactive({
  start: draft.value?.check_in || (typeof route.query.checkIn === 'string' ? route.query.checkIn : today),
  end: draft.value?.check_out || (typeof route.query.checkOut === 'string' ? route.query.checkOut : localDate(tomorrow)),
  adults: draft.value?.lines[0]?.adults || 2,
  children: draft.value?.lines[0]?.children ?? 0,
  rooms: draft.value?.lines.reduce((total, line) => total + line.quantity, 0) || 1,
})
const applied = ref({ ...search })
const quantities = ref<Record<number, number>>({})
const inventory = ref<Record<number, number | null>>({})
const searching = ref(false)
const searchError = ref('')
const hasResults = ref(false)
let searchVersion = 0
const changed = computed(() => JSON.stringify(search) !== JSON.stringify(applied.value))
const selectedCount = computed(() => Object.values(quantities.value).reduce((sum, value) => sum + value, 0))
const capacityFits = (room: Room) => room.max_adults >= applied.value.adults && room.max_children >= applied.value.children
const selection = computed(() => ({
  check_in: applied.value.start,
  check_out: applied.value.end,
  lines: rooms.value.filter(room => quantities.value[room.id]).map(room => ({
    accommodation_type: room.id, quantity: quantities.value[room.id]!,
    adults: applied.value.adults, children: applied.value.children,
  })),
  extras: [] as string[],
}))
const { quote, quoteError, refreshQuote } = useLiveStayQuote(selection)
const money = (amount: string | number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))

// check all accommodation types for the same date range and preserve editable selections.
async function searchStays() {
  const current = ++searchVersion
  searchError.value = ''
  if (!search.start || search.start < today || search.end <= search.start) {
    searchError.value = 'Choose a check-in date and a later check-out date.'
    return
  }
  applied.value = { ...search }
  searching.value = true
  inventory.value = {}
  const results = await Promise.all(rooms.value.map(async room => {
    try {
      const result = await checkAvailability(room.id, applied.value.start, applied.value.end)
      return [room.id, result.remaining_units] as const
    } catch {
      return [room.id, null] as const
    }
  }))
  if (current !== searchVersion) return
  inventory.value = Object.fromEntries(results)
  searching.value = false
  hasResults.value = true
}

// save the updated room selection and keep the guest on this page.
function adjust(room: Room, change: number) {
  const next = (quantities.value[room.id] ?? 0) + change
  if (next < 0 || (change > 0 && (next > (inventory.value[room.id] ?? 0) || selectedCount.value >= applied.value.rooms))) return
  quantities.value[room.id] = next
  if (!changed.value && !searching.value) saveSelection()
}

// save dates and guest counts with the rooms for the cart and checkout.
function saveSelection() {
  const { check_in, check_out, lines } = selection.value
  const nights = (Date.parse(check_out) - Date.parse(check_in)) / 86_400_000
  replaceStays(lines.map(line => {
    const selectedRoom = rooms.value.find(candidate => candidate.id === line.accommodation_type)!
    return {
      id: `stay-${selectedRoom.id}`,
      name: selectedRoom.name,
      itemType: 'stay',
      price: Number(selectedRoom.price_per_night),
      quantity: line.quantity,
      adults: line.adults,
      children: line.children,
      checkIn: check_in,
      checkOut: check_out,
      nights,
    }
  }))
  draft.value = { ...selection.value, lines: lines.map(line => ({ ...line })) }
}

const hasUnsavedStay = computed(() => {
  const { check_in, check_out, lines } = selection.value
  return stayItems.value.length !== lines.length || lines.some(line =>
    !stayItems.value.some(item => String(item.id) === `stay-${line.accommodation_type}`
      && item.quantity === line.quantity && item.checkIn === check_in && item.checkOut === check_out
      && item.adults === line.adults && item.children === line.children))
})

function restoreQuantities() {
  quantities.value = Object.fromEntries(
    stayItems.value.map(item => [Number(String(item.id).replace(/^stay-/, '')), item.quantity]),
  )
  search.rooms = Math.max(search.rooms, selectedCount.value)
  applied.value.rooms = Math.max(applied.value.rooms, selectedCount.value)
}

watch(() => JSON.stringify(stayItems.value.map(item => [item.id, item.quantity])), restoreQuantities)

// restore saved rooms after hydration, then check their availability.
onMounted(() => {
  initCart()
  const savedStay = stayItems.value[0]
  if (savedStay) {
    search.start = savedStay.checkIn || search.start
    search.end = savedStay.checkOut || search.end
    search.adults = savedStay.adults ?? search.adults
    search.children = savedStay.children ?? search.children
    search.rooms = stayItems.value.reduce((total, item) => total + item.quantity, 0)
    restoreQuantities()
  }
  void searchStays()
  if (selectedCount.value) void refreshQuote()
})
watch(rooms, () => { if (import.meta.client && rooms.value.length) void searchStays() })
</script>

<template>
  <section id="accommodations" class="bg-white px-4 pb-24 pt-12 font-['Inter',sans-serif] text-neutral-900 sm:px-6 lg:px-8">
    <div class="mx-auto max-w-7xl">
      <!-- Our Rooms Section Header -->
      <div class="mb-10 text-center">
        <p class="mb-2 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
          {{ hero?.eyebrow || 'Mountain Sanctuary' }}
        </p>
        <h2 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium text-[#17362D]">
          {{ hero?.title || 'Our Rooms' }}
        </h2>

      </div>
      <form aria-label="Search accommodations" class="mb-8 grid items-end gap-4 rounded-3xl border border-[#17362D]/15 bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1.25fr_.55fr_auto]" @submit.prevent="searchStays">
        <div>
          <p class="mb-1 text-sm font-medium">Check-in</p>
          <ResortDatePicker v-model="search.start" label="Check-in" :min-date="today" />
        </div>
        <div>
          <p class="mb-1 text-sm font-medium">Check-out</p>
          <ResortDatePicker v-model="search.end" label="Check-out" :min-date="search.start" />
        </div>
        <fieldset class="grid grid-cols-2 gap-2">
          <legend class="mb-1 text-sm font-medium">Guests per room</legend>
          <label class="text-xs">Adults<input v-model.number="search.adults" required type="number" min="1" max="50" class="mt-1 w-full rounded-xl border border-neutral-300 p-2"></label>
          <label class="text-xs">Children<input v-model.number="search.children" required type="number" min="0" max="50" class="mt-1 w-full rounded-xl border border-neutral-300 p-2"></label>
        </fieldset>
        <label class="text-sm font-medium">Rooms<input v-model.number="search.rooms" required type="number" min="1" max="20" class="mt-1 w-full rounded-xl border border-neutral-300 p-2"></label>
        <button type="submit" :disabled="searching" class="rounded-full bg-[#17362D] px-6 py-3 text-sm font-semibold text-white disabled:opacity-50">
          {{ searching ? 'Searching…' : 'Search stays' }}
        </button>
        <p v-if="searchError" role="alert" class="text-sm text-red-800 sm:col-span-2">{{ searchError }}</p>
      </form>

      <div class="grid gap-8">
        <div aria-live="polite" :aria-busy="searching || pending">
          <p v-if="changed" role="status" class="mb-4 rounded-xl bg-[#F5EBD4] p-3 text-sm">Search again to apply your changes.</p>
          <p v-if="hasResults && !searching && rooms.length && rooms.every(room => !capacityFits(room) || !inventory[room.id])" class="mb-4 rounded-xl bg-white p-4 text-sm">No rooms could be confirmed for this search. Try different dates or fewer guests per room.</p>
          <div v-if="error" role="alert" class="rounded-2xl bg-white p-5">
            Rooms could not be loaded. <button type="button" class="underline" @click="refresh()">Try again</button>
          </div>
          <p v-else-if="pending" class="rounded-2xl bg-white p-5">Loading accommodations…</p>
          <p v-else-if="!rooms.length" class="rounded-2xl bg-white p-5">No accommodations are currently listed.</p>
          <div v-else class="grid gap-6 md:grid-cols-3">
            <article v-for="room in rooms" :key="room.slug" class="flex min-w-0 flex-col overflow-hidden rounded-3xl bg-white shadow-[0_12px_32px_-12px_rgba(23,54,45,0.16)] motion-safe:transition-shadow hover:shadow-[0_18px_40px_-12px_rgba(23,54,45,0.22)]">
              <RoomPhotoGallery :room="room" :sizes="roomImageSizes" />
              <div class="flex flex-1 flex-col p-6">
                <div class="flex flex-wrap items-baseline justify-between gap-2">
                  <h2 class="font-['Cinzel'] text-2xl font-medium leading-snug"><NuxtLink :to="{ path: '/rooms/' + room.slug, query: { checkIn: applied.start, checkOut: applied.end } }" class="hover:underline">{{ room.name }}</NuxtLink></h2>
                  <p class="text-sm"><strong>{{ money(room.price_per_night) }}</strong> / night</p>
                </div>
                <p class="mt-2 text-sm text-neutral-700">{{ room.max_adults }} adults · {{ room.max_children }} children<span v-if="room.bed_type"> · {{ room.bed_type }}</span></p>
                <details v-if="room.amenities?.length" class="mt-3 text-sm">
                  <summary class="cursor-pointer font-medium">Amenities</summary>
                  <ul class="mt-2 list-disc space-y-1 pl-5 text-neutral-700"><li v-for="amenity in room.amenities" :key="amenity">{{ amenity }}</li></ul>
                </details>
                <div class="mt-auto pt-4">
                  <p class="text-sm" :class="inventory[room.id] === 0 ? 'text-amber-900' : ''">{{ searching ? 'Checking availability…' : !capacityFits(room) ? 'Guest count exceeds room capacity' : inventory[room.id] == null ? 'Availability unconfirmed' : inventory[room.id] === 0 ? 'Unavailable for these dates' : `${inventory[room.id]} available for these dates` }}</p>
                  <div class="mt-3 flex items-center justify-between gap-3 border-t border-[#17362D]/10 pt-3">
                    <span class="text-sm font-medium">{{ quantities[room.id] ? 'In your cart' : 'Add room' }}</span>
                    <div class="flex items-center gap-3">
                      <button type="button" :aria-label="`Remove one ${room.name} room`" :disabled="!quantities[room.id]" class="size-10 rounded-full border border-[#17362D]/30 disabled:opacity-40" @click="adjust(room, -1)">−</button>
                      <output class="min-w-4 text-center">{{ quantities[room.id] ?? 0 }}</output>
                      <button type="button" :aria-label="`Add one ${room.name} room`" :disabled="changed || searching || !capacityFits(room) || (quantities[room.id] ?? 0) >= (inventory[room.id] ?? 0) || selectedCount >= applied.rooms" class="size-10 rounded-full bg-[#17362D] text-white disabled:opacity-40" @click="adjust(room, 1)">+</button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
        <div v-if="selectedCount && changed && !searching" class="text-sm">Search again to check your revised dates and guests.</div>
        <div v-if="selectedCount && !changed">
          <p v-if="quoteError" role="status" class="text-sm">{{ quoteError }}</p>
          <button v-if="quoteError" type="button" class="underline" @click="refreshQuote()">Retry quote</button>
          <button v-if="hasUnsavedStay" type="button" :disabled="!quote || searching" class="rounded-full bg-[#17362D] px-5 py-3 text-white disabled:opacity-50" @click="saveSelection">Update rooms in cart</button>
        </div>
      </div>
    </div>
  </section>
</template>
