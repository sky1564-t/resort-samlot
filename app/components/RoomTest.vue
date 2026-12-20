<script setup lang="ts">
import RoomPhotoGallery from '~/components/rooms/RoomPhotoGallery.vue'
import StayPartyPicker from '~/components/rooms/StayPartyPicker.vue'
import type { Room } from '~/types/room'
import type { StayQuote } from '~/types/quote'
import { roomImageSizes } from '~/utils/roomImageSizes'
import { addStayDays, resortToday, stayNights } from '~/utils/stayDates'

const route = useRoute()
const draft = useStayDraft()
const { stayItems, initCart, replaceStays } = useCart()
const { getRooms, checkAvailability, getHeroByPage } = useApi()
const [{ data: rooms, pending, error, refresh }, { data: heroResult }] = await Promise.all([
  useAsyncData('public-rooms', getRooms, { default: () => [] }),
  useAsyncData('hero-rooms', async () => ({ hero: await getHeroByPage('rooms').catch(() => null) })),
])
const hero = computed(() => heroResult.value?.hero)

const today = ref(resortToday())
const requestedStart = typeof route.query.checkIn === 'string' ? route.query.checkIn : ''
const requestedEnd = typeof route.query.checkOut === 'string' ? route.query.checkOut : ''
const start = draft.value?.check_in || requestedStart || today.value
const search = reactive({
  start,
  end: draft.value?.check_out || requestedEnd || addStayDays(start, 1),
  adults: draft.value?.lines[0]?.adults || 2,
  children: draft.value?.lines[0]?.children ?? 0,
  rooms: draft.value?.lines.reduce((total, line) => total + line.quantity, 0) || 1,
})
type Availability = Awaited<ReturnType<typeof checkAvailability>>
const applied = ref<typeof search>()
const quantities = ref<Record<number, number>>({})
const inventory = ref<Record<number, Availability | null>>({})
const searching = ref(false)
const searchError = ref('')
let searchVersion = 0
const changed = computed(() => !applied.value || JSON.stringify(search) !== JSON.stringify(applied.value))
const nights = computed(() => stayNights(search.start, search.end))
const selectedCount = computed(() => Object.values(quantities.value).reduce((sum, value) => sum + value, 0))
const remaining = (id: number) => inventory.value[id]?.remaining_units ?? 0
const capacityFits = (room: Room) => room.max_adults >= search.adults && room.max_children >= search.children
const eligibleRooms = computed(() => rooms.value.filter(capacityFits))
const totalAvailable = computed(() => eligibleRooms.value.reduce((sum, room) => sum + remaining(room.id), 0))
const hasAvailabilityFailure = computed(() => eligibleRooms.value.some(room => inventory.value[room.id] === null))
const hasInventoryReview = computed(() => eligibleRooms.value.some(room => ['unreconciled', 'inventory_review'].includes(inventory.value[room.id]?.inventory_status || '')))
const selection = computed(() => ({
  check_in: search.start,
  check_out: search.end,
  lines: rooms.value.filter(room => quantities.value[room.id]).map(room => ({
    accommodation_type: room.id, quantity: quantities.value[room.id]!,
    adults: search.adults, children: search.children,
  })),
  extras: [] as string[],
}))
const { quote, quoting, quoteError, refreshQuote } = useLiveStayQuote(selection, {
  enabled: () => !changed.value && !searching.value
    && selectedCount.value <= search.rooms
    && selection.value.lines.every(line => line.quantity <= remaining(line.accommodation_type)),
})
const money = (amount: string | number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))

// check continuous availability for a snapshot of the dates and guest criteria.
async function searchStays() {
  const current = ++searchVersion
  today.value = resortToday()
  applied.value = undefined
  searchError.value = ''
  searching.value = false
  if (!(nights.value >= 1 && nights.value <= 90) || search.start < today.value) {
    searchError.value = 'Choose a check-in from today in Cambodia and a stay of 1 to 90 nights.'
    return
  }
  const criteria = { ...search }
  searching.value = true
  const results = await Promise.all(rooms.value.map(async room => {
    try {
      const result = await checkAvailability(room.id, criteria.start, criteria.end)
      return [room.id, result] as const
    } catch {
      return [room.id, null] as const
    }
  }))
  if (current !== searchVersion) return
  inventory.value = Object.fromEntries(results)
  applied.value = criteria
  searching.value = false
  if (selectedCount.value) void refreshQuote()
}

// discard outstanding results as soon as a guest edits a criterion.
watch(search, () => {
  searchVersion++
  searching.value = false
  applied.value = undefined
  searchError.value = ''
}, { flush: 'sync' })

// keep checkout after check-in and inside the supported stay length.
watch(() => search.start, (value) => {
  const length = stayNights(value, search.end)
  if (value && !(length >= 1 && length <= 90)) search.end = addStayDays(value, 1)
})

const canAdd = (room: Room) => !changed.value && !searching.value && capacityFits(room)
  && (quantities.value[room.id] ?? 0) < remaining(room.id) && selectedCount.value < search.rooms

// only replace the cart stay after the backend accepts every selected unit and guest count.
async function adjust(room: Room, change: number) {
  const next = (quantities.value[room.id] ?? 0) + change
  if (next < 0 || (change > 0 && !canAdd(room))) return
  quantities.value[room.id] = next
  if (!selectedCount.value) {
    replaceStays([])
    draft.value = null
    return
  }
  if (changed.value || searching.value) return
  const priced = await refreshQuote()
  if (priced && quote.value?.quote_token === priced.quote_token) saveSelection(priced)
}

// save the backend-priced room lines and leave the dining cart untouched.
function saveSelection(priced: StayQuote) {
  if (changed.value || searching.value || quote.value?.quote_token !== priced.quote_token) return
  const { check_in, check_out, lines } = selection.value
  replaceStays(priced.lines.map(line => ({
    id: `stay-${line.accommodation_type}`,
    name: line.name,
    itemType: 'stay',
    price: Number(line.nightly_rate),
    quantity: line.quantity,
    adults: line.adults,
    children: line.children,
    checkIn: check_in,
    checkOut: check_out,
    nights: priced.nights,
  })))
  draft.value = { ...selection.value, lines: lines.map(line => ({ ...line })) }
}

const hasUnsavedStay = computed(() => {
  const { check_in, check_out, lines } = selection.value
  return stayItems.value.length !== lines.length || lines.some(line =>
    !stayItems.value.some(item => String(item.id) === `stay-${line.accommodation_type}`
      && item.quantity === line.quantity && item.checkIn === check_in && item.checkOut === check_out
      && item.adults === line.adults && item.children === line.children))
})
const selectionTooLarge = computed(() => selectedCount.value > search.rooms || selection.value.lines.some(line =>
  line.quantity > remaining(line.accommodation_type)))

function restoreQuantities() {
  quantities.value = Object.fromEntries(
    stayItems.value.map(item => [Number(String(item.id).replace(/^stay-/, '')), item.quantity]),
  )
}

watch(() => JSON.stringify(stayItems.value.map(item => [item.id, item.quantity])), restoreQuantities)

// restore dates and guests from saved rooms, then check the resort's current inventory.
onMounted(() => {
  initCart()
  const savedStay = stayItems.value[0]
  const savedStart = savedStay?.checkIn || search.start
  search.start = savedStart >= today.value && addStayDays(savedStart, 1) ? savedStart : today.value
  const savedEnd = savedStay?.checkOut || search.end
  const length = stayNights(search.start, savedEnd)
  search.end = length >= 1 && length <= 90 ? savedEnd : addStayDays(search.start, 1)
  if (savedStay) {
    search.adults = savedStay.adults ?? search.adults
    search.children = savedStay.children ?? search.children
    search.rooms = Math.min(20, stayItems.value.reduce((total, item) => total + item.quantity, 0))
    restoreQuantities()
  }
  void searchStays()
})
onBeforeUnmount(() => { searchVersion++ })
watch(rooms, () => { if (import.meta.client && rooms.value.length) void searchStays() })

function roomStatus(room: Room) {
  if (!capacityFits(room)) return 'Exceeds the guest capacity per room'
  if (searching.value) return 'Checking the full stay...'
  if (changed.value) return 'Search to check availability'
  const result = inventory.value[room.id]
  if (!result) return 'Availability could not be checked'
  if (result.inventory_status === 'unreconciled' || result.inventory_status === 'inventory_review') return 'Inventory needs staff review'
  if (remaining(room.id) === 0) return 'No rooms free for the full stay'
  return `${remaining(room.id)} ${remaining(room.id) === 1 ? 'room' : 'rooms'} available for the full stay`
}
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
      <form aria-label="Search accommodations" class="mb-8 rounded-3xl border border-[#17362D]/15 bg-[#FAF9F6] p-4 shadow-sm sm:p-5" @submit.prevent="searchStays">
        <div class="grid items-end gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1.2fr_auto]">
          <div>
            <p class="mb-1 text-sm font-medium text-[#17362D]">Check-in</p>
            <ResortDatePicker v-model="search.start" label="Check-in" :min-date="today" :reference-date="today" :range-start="search.start" :range-end="search.end" />
          </div>
          <div>
            <p class="mb-1 text-sm font-medium text-[#17362D]">Check-out</p>
            <ResortDatePicker v-model="search.end" label="Check-out" :disabled="!addStayDays(search.start, 1)" :min-date="addStayDays(search.start, 1)" :max-date="addStayDays(search.start, 90)" :reference-date="today" :range-start="search.start" :range-end="search.end" />
          </div>
          <div>
            <p class="mb-1 text-sm font-medium text-[#17362D]">Guests and rooms</p>
            <StayPartyPicker v-model:adults="search.adults" v-model:children="search.children" v-model:rooms="search.rooms" />
          </div>
          <button type="submit" :disabled="searching || pending" class="inline-flex items-center justify-center gap-2 rounded-full bg-[#17362D] px-6 py-3 text-sm font-semibold text-white motion-safe:transition-colors hover:bg-[#244D40] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
            <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="6" /><path d="m15 15 5 5" /></svg>
            {{ searching ? 'Searching?' : 'Search stays' }}
          </button>
        </div>
        <p class="mt-3 text-sm text-[#17362D]/80" aria-live="polite">{{ nights >= 1 && nights <= 90 ? `${nights} ${nights === 1 ? 'night' : 'nights'}` : 'Select your stay dates' }} &middot; Cambodia time</p>
        <p v-if="searchError" role="alert" class="mt-2 text-sm text-red-800">{{ searchError }}</p>
      </form>

      <div class="grid gap-8">
        <div aria-live="polite" :aria-busy="searching || pending">
          <div v-if="!searching && !pending && !error && rooms.length" class="mb-5 text-sm text-[#17362D]">
            <p v-if="changed && !searchError">Search stays to check your updated dates and guests.</p>
            <template v-else-if="!changed">
              <p v-if="!eligibleRooms.length">No accommodation fits this guest count per room. Adjust guests per room or increase your room count and distribute your party.</p>
              <p v-else-if="totalAvailable">{{ totalAvailable }} {{ totalAvailable === 1 ? 'room' : 'rooms' }} confirmed free for the full stay<span v-if="totalAvailable < search.rooms">. You requested {{ search.rooms }}.</span><span v-else>.</span></p>
              <p v-else-if="!hasInventoryReview && !hasAvailabilityFailure">No rooms are free for the full stay. Try different dates.</p>
              <p v-if="hasInventoryReview" class="mt-1">Some accommodation inventory needs staff review before it can be booked.</p>
              <p v-if="hasAvailabilityFailure" class="mt-1">Some availability checks failed. <button type="button" class="underline" @click="searchStays">Try again</button></p>
            </template>
          </div>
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
                  <h2 class="font-['Cinzel'] text-2xl font-medium leading-snug"><NuxtLink :to="{ path: '/rooms/' + room.slug, query: { checkIn: search.start, checkOut: search.end } }" class="hover:underline">{{ room.name }}</NuxtLink></h2>
                  <p class="text-sm"><strong>{{ money((!changed && inventory[room.id]?.nightly_rate) || room.price_per_night) }}</strong> / night<span v-if="changed || !inventory[room.id]?.nightly_rate" class="block text-xs text-neutral-600">Listed rate</span></p>
                </div>
                <p class="mt-2 text-sm text-neutral-700">{{ room.max_adults }} adults · {{ room.max_children }} children<span v-if="room.bed_type"> · {{ room.bed_type }}</span></p>
                <details v-if="room.amenities?.length" class="mt-3 text-sm">
                  <summary class="cursor-pointer font-medium">Amenities</summary>
                  <ul class="mt-2 list-disc space-y-1 pl-5 text-neutral-700"><li v-for="amenity in room.amenities" :key="amenity">{{ amenity }}</li></ul>
                </details>
                <div class="mt-auto pt-4">
                  <p class="text-sm" :class="!changed && !remaining(room.id) ? 'text-amber-900' : 'text-[#17362D]'">{{ roomStatus(room) }}</p>
                  <div class="mt-3 flex items-center justify-between gap-3 border-t border-[#17362D]/10 pt-3">
                    <span class="text-sm font-medium">{{ quantities[room.id] ? 'Rooms selected' : 'Add room' }}</span>
                    <div class="flex items-center gap-3">
                      <button type="button" :aria-label="`Remove one ${room.name} room`" :disabled="!quantities[room.id]" class="size-10 rounded-full border border-[#17362D]/30 disabled:opacity-40" @click="adjust(room, -1)">−</button>
                      <output class="min-w-4 text-center">{{ quantities[room.id] ?? 0 }}</output>
                      <button type="button" :aria-label="`Add one ${room.name} room`" :disabled="!canAdd(room)" class="size-10 rounded-full bg-[#17362D] text-white disabled:opacity-40" @click="adjust(room, 1)">+</button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          </div>
        </div>
        <div v-if="selectedCount && !changed" class="border-t border-[#17362D]/15 py-3 text-sm text-[#17362D]">
          <div class="flex flex-wrap items-center justify-between gap-x-5 gap-y-2">
            <p><strong class="font-semibold">{{ selectedCount }} of {{ search.rooms }} rooms selected</strong>
              <span class="ml-1 text-[#17362D]/75">&middot; {{ selectedCount * (search.adults + search.children) }} {{ selectedCount * (search.adults + search.children) === 1 ? 'guest' : 'guests' }}</span>
            </p>
            <p v-if="quote && !selectionTooLarge && !quoting && !quoteError" class="flex flex-wrap items-baseline gap-x-2">
              <span class="text-[#17362D]/75">{{ quote.nights }} {{ quote.nights === 1 ? 'night' : 'nights' }}</span>
              <strong class="font-semibold tabular-nums">Total {{ money(quote.total) }}</strong>
            </p>
          </div>
          <p v-if="selectionTooLarge" role="status" class="mt-2">Reduce or remove unavailable room selections to update your cart.</p>
          <p v-else-if="quoting" role="status" class="mt-2">Checking prices and availability&hellip;</p>
          <p v-else-if="quoteError" role="alert" class="mt-2 text-red-800">{{ quoteError }} <button type="button" class="underline" @click="refreshQuote()">Retry quote</button></p>
          <button v-if="hasUnsavedStay && quote && !selectionTooLarge" type="button" class="mt-3 min-h-11 rounded-md bg-[#17362D] px-4 text-white" @click="saveSelection(quote)">Update rooms in cart</button>
        </div>
      </div>
    </div>
  </section>
</template>
