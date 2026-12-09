<!-- app/components/RoomTest.vue -->
<script setup lang="ts">
import type { Room } from '~/types/room'

useHead({
  title: 'Rooms & Suites | Samlot Diamond Resort',
})

const router = useRouter()
const route = useRoute()
const { getRooms, getHeroByPage } = useApi()
const cart = useCart()
const { items: cartItems, addItem, initCart } = cart

const addedRoomId = ref<number | string | null>(null)
const datePickerRoomId = ref<number | string | null>(null)
const cardDateError = ref('')
const activeFilter = ref<string>('all')
let addedTimer: ReturnType<typeof setTimeout> | null = null

const { data: rooms, pending } = await useAsyncData<Room[]>(
  'public-rooms',
  async () => {
    try {
      const res: any = await getRooms()
      return Array.isArray(res) ? res : (res?.results || [])
    } catch {
      return []
    }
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
  guests: (route.query.guests as string) || '2 Adults',
})

const addOns = [
  { id: 'bbq', label: 'Mountain Sunset BBQ', price: 18 },
  { id: 'breakfast', label: 'Morning Cloud Breakfast', price: 8 },
  { id: 'fruit', label: 'Golden Milk Fruit Basket', price: 12 },
  { id: 'romantic', label: 'Romantic Event Setup', price: 25 },
]

const selectedAddOns = ref<string[]>([])

const toggleAddOn = (id: string) => {
  if (selectedAddOns.value.includes(id)) {
    selectedAddOns.value = selectedAddOns.value.filter((item) => item !== id)
  } else {
    selectedAddOns.value.push(id)
  }
}

const filterTabs = computed(() => {
  const tabs: Array<{ key: string; label: string }> = [{ key: 'all', label: 'All Rooms' }]
  const seen = new Set<string>()
  for (const room of rooms.value) {
    const raw = String((room as any).category || room.bed_type || '').trim()
    if (!raw) continue
    const key = raw.toLowerCase()
    if (!seen.has(key)) {
      seen.add(key)
      tabs.push({ key, label: raw })
    }
  }
  if (tabs.length === 1) {
    tabs.push(
      { key: 'camping', label: 'Camping' },
      { key: 'suite', label: 'Suites & Villas' }
    )
  }
  return tabs
})

const filteredRooms = computed(() => {
  if (activeFilter.value === 'all') return rooms.value
  return rooms.value.filter((room) => {
    const hay = `${room.name || ''} ${room.bed_type || ''} ${(room as any).category || ''}`.toLowerCase()
    return hay.includes(activeFilter.value)
  })
})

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

const getStayCartId = (room: Room) => `stay-${room.id}`

const getMaxRoomUnits = (room: Room) =>
  Math.max(1, Number(room.total_rooms) || 20)

const findRoomCartEntry = (room: Room) => {
  const stayId = getStayCartId(room)
  return (
    cartItems.value.find(
      (i: any) =>
        i.id === stayId &&
        i.checkIn === searchForm.checkIn &&
        i.checkOut === searchForm.checkOut
    ) || cartItems.value.find((i: any) => i.id === stayId)
  )
}

const getRoomCartQty = (room: Room) =>
  cartItems.value
    .filter((i: any) => i.id === getStayCartId(room))
    .reduce((sum: number, i: any) => sum + (Number(i.quantity) || 0), 0)

const flashRoomAdded = (roomId: number | string) => {
  addedRoomId.value = roomId
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    addedRoomId.value = null
  }, 900)
}

const openCartDateCheck = (room: Room) => {
  cardDateError.value = ''
  if (!searchForm.checkIn) searchForm.checkIn = today
  if (!searchForm.checkOut || searchForm.checkOut <= searchForm.checkIn) {
    searchForm.checkOut = addDaysIso(searchForm.checkIn, 1)
  }
  datePickerRoomId.value = room.id
}

const closeDatePopup = () => {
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

  const maxUnits = getMaxRoomUnits(room)
  if (getRoomCartQty(room) >= maxUnits) {
    cardDateError.value = `Only ${maxUnits} unit(s) available for ${room.name}.`
    return
  }

  addItem({
    id: getStayCartId(room),
    name: room.name,
    price: Number(room.price_per_night),
    image: room.cover_image || '/picture/cam2.jpg',
    itemType: 'stay',
    unitLabel: '/ night',
    checkIn: searchForm.checkIn,
    checkOut: searchForm.checkOut,
    nights,
  })

  datePickerRoomId.value = null
  flashRoomAdded(room.id)
}

const setRoomCartQty = (room: Room, nextQty: number) => {
  const cartApi = cart as Record<string, any>
  const maxUnits = getMaxRoomUnits(room)
  const safeQty = Math.min(maxUnits, Math.floor(Number(nextQty) || 0))
  const stayId = getStayCartId(room)
  const existing: any = findRoomCartEntry(room)

  if (safeQty <= 0) {
    if (!existing) return
    if (typeof cartApi.removeItem === 'function') {
      cartApi.removeItem(existing.id, 'stay')
    } else if (typeof cartApi.updateQuantity === 'function') {
      cartApi.updateQuantity(existing.id, 0, 'stay')
    } else {
      cartItems.value = cartItems.value.filter((i: any) => i.id !== stayId)
    }
    return
  }

  if (!existing) {
    openCartDateCheck(room)
    return
  }

  if (typeof cartApi.updateQuantity === 'function') {
    cartApi.updateQuantity(existing.id, safeQty, 'stay')
  } else if (typeof cartApi.setQuantity === 'function') {
    cartApi.setQuantity(existing.id, safeQty, 'stay')
  } else {
    existing.quantity = safeQty
  }
}

const incrementRoomQty = (room: Room) => {
  const current = getRoomCartQty(room)
  if (current === 0) {
    openCartDateCheck(room)
    return
  }
  setRoomCartQty(room, current + 1)
}

const decrementRoomQty = (room: Room) => {
  const current = getRoomCartQty(room)
  setRoomCartQty(room, current - 1)
}

const handleRoomQtyInput = (room: Room, event: Event) => {
  const input = event.target as HTMLInputElement
  const parsed = Number.parseInt(input.value, 10)

  if (Number.isNaN(parsed) || parsed <= 0) {
    setRoomCartQty(room, 0)
    return
  }

  const clamped = Math.min(getMaxRoomUnits(room), parsed)
  input.value = String(clamped)
  setRoomCartQty(room, clamped)
}

const handleCheckAvailability = () => {
  router.push({
    path: '/booking',
    query: {
      checkIn: searchForm.checkIn,
      checkOut: searchForm.checkOut,
      guests: searchForm.guests,
      ...(selectedAddOns.value.length ? { addons: selectedAddOns.value.join(',') } : {}),
    },
  })
}

const getRoomBookingLink = (room: Room) => ({
  path: '/booking',
  query: {
    room: room.name,
    checkIn: searchForm.checkIn,
    checkOut: searchForm.checkOut,
    guests: searchForm.guests,
    ...(selectedAddOns.value.length ? { addons: selectedAddOns.value.join(',') } : {}),
  },
})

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
  <div class="min-h-screen bg-white font-['Inter',sans-serif] text-neutral-900">
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <!-- Our Rooms Section Header -->
      <div class="mb-10 text-center">
        <p class="mb-2 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
          {{ hero?.eyebrow || 'Mountain Sanctuary' }}
        </p>
        <h2 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium text-[#17362D]">
          {{ hero?.title || 'Our Rooms' }}
        </h2>

        <!-- Category Pill Filter Bar -->
        <!-- <div class="mt-8 flex flex-wrap justify-center gap-2.5">
          <button
            v-for="tab in filterTabs"
            :key="tab.key"
            type="button"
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
        </div> -->
      </div>

      <!-- Loading Skeleton -->
      <div v-if="pending" class="grid gap-6 md:grid-cols-3">
        <div
          v-for="n in 3"
          :key="n"
          class="h-[340px] animate-pulse rounded-3xl bg-white/70 shadow-sm"
        />
      </div>

      <!-- 3-Column Accommodations Grid -->
      <div v-else-if="filteredRooms.length" class="grid gap-6 md:grid-cols-3">
        <div
          v-for="room in filteredRooms"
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

            <div class="mt-5 flex items-center justify-between gap-2 border-t border-neutral-100 pt-4">
              <NuxtLink
                v-if="room.slug"
                :to="`/rooms/${room.slug}`"
                class="text-xs font-medium text-neutral-600 transition hover:text-[#17362D]"
              >
                View Details →
              </NuxtLink>
              <span v-else class="text-xs text-neutral-400">Available</span>

              <div class="flex items-center gap-2 shrink-0">
                <!-- Room Quantity Number Stepper (shows once room is in cart) -->
                <div
                  v-if="getRoomCartQty(room) > 0"
                  class="flex items-center rounded-full border border-[#17362D]/20 bg-[#FAF9F6] p-0.5"
                >
                  <button
                    type="button"
                    :aria-label="`Decrease rooms for ${room.name}`"
                    @click="decrementRoomQty(room)"
                    class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-[#17362D] transition hover:bg-[#17362D]/10"
                  >
                    −
                  </button>

                  <input
                    type="number"
                    min="0"
                    :max="getMaxRoomUnits(room)"
                    inputmode="numeric"
                    :value="getRoomCartQty(room)"
                    :aria-label="`Number of rooms for ${room.name}`"
                    @change="handleRoomQtyInput(room, $event)"
                    class="w-10 bg-transparent text-center text-xs font-bold text-[#17362D] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                  >

                  <button
                    type="button"
                    :aria-label="`Increase rooms for ${room.name}`"
                    :disabled="getRoomCartQty(room) >= getMaxRoomUnits(room)"
                    @click="incrementRoomQty(room)"
                    class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-[#17362D] transition hover:bg-[#17362D]/10 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    +
                  </button>
                </div>

                <!-- Add to Cart Button (opens date check when qty is 0) -->
                <button
                  v-else
                  type="button"
                  @click="openCartDateCheck(room)"
                  :class="[
                    'cursor-pointer rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                    addedRoomId === room.id
                      ? 'border-[#D4AF37] bg-[#D4AF37] text-[#17362D]'
                      : 'border-[#17362D]/25 bg-[#FAF9F6] text-[#17362D] hover:border-[#17362D] hover:bg-white',
                  ]"
                >
                  {{ addedRoomId === room.id ? '✓ Added' : '+ Add to Cart' }}
                </button>

                <!-- Book Now Button -->
                <NuxtLink
                  :to="getRoomBookingLink(room)"
                  class="rounded-full bg-[#17362D] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-xs transition hover:bg-[#1f473b]"
                >
                  Book Now
                </NuxtLink>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p v-else class="py-16 text-center text-neutral-500">
        No rooms available in this category right now.
      </p>


    </section>

    <!-- Check Date Popup Modal (Using ResortDatePicker Calendar) -->
    <transition name="modal-fade">
      <div
        v-if="activeDateRoom"
        class="fixed inset-0 z-[1100] flex items-center justify-center bg-[#0B1518]/60 p-4 backdrop-blur-sm"
        @click.self="closeDatePopup"
      >
        <div class="w-full max-w-lg rounded-3xl border border-neutral-200/80 bg-[#FAF9F6] p-6 shadow-2xl sm:p-7">
          <!-- Modal Header -->
          <div class="flex items-start justify-between gap-4 border-b border-neutral-200/80 pb-4">
            <div class="flex items-center gap-3.5">
              <img
                :src="activeDateRoom.cover_image || '/picture/cam2.jpg'"
                :alt="activeDateRoom.name"
                class="h-14 w-16 rounded-xl object-cover bg-neutral-200"
              />
              <div>
                <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.22em] text-[#C8A45D]">
                  Select Stay Dates
                </p>
                <h3 class="font-['Cinzel'] text-lg font-semibold text-[#17362D]">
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

          <p v-if="cardDateError" class="mt-3 text-xs font-medium text-red-600">
            {{ cardDateError }}
          </p>

          <!-- Footer Summary & Confirm Button -->
          <div class="mt-6 flex items-center justify-between gap-4 border-t border-neutral-200/80 pt-5">
            <div>
              <p class="text-xs text-neutral-500">
                {{ selectedNights }} night{{ selectedNights !== 1 ? 's' : '' }}
              </p>
              <p class="font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
                ${{ (selectedNights * Number(activeDateRoom.price_per_night)).toFixed(0) }}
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
      </div>
    </transition>
  </div>
</template>

<style scoped>
.modal-fade-enter-active,
.modal-fade-leave-active {
  transition: opacity 0.2s ease;
}
.modal-fade-enter-from,
.modal-fade-leave-to {
  opacity: 0;
}
</style>