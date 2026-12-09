<!-- app/pages/rooms/[slug].vue -->
<script setup lang="ts">
import type { Room } from '~/types/room'

const api = useApi()
const route = useRoute()
const config = useRuntimeConfig()
const cart = useCart()
const { items: cartItems, addItem, initCart } = cart

const slug = computed(() => String(route.params.slug || '').trim())

const r2BaseUrl = String(
  config.public.r2Url || 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
).replace(/\/+$/, '')

const normalizeImageUrl = (raw?: string | null): string => {
  if (!raw) return ''
  let url = String(raw).trim()
  while (url.startsWith('https://https://')) {
    url = url.replace('https://https://', 'https://')
  }
  while (url.startsWith('http://https://')) {
    url = url.replace('http://https://', 'https://')
  }
  if (url.startsWith('https//')) {
    url = url.replace('https//', 'https://')
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) {
    return url
  }
  return `${r2BaseUrl}/${url.replace(/^\/+/, '')}`
}

const { data: room, pending, error } = await useAsyncData<Room | null>(
  () => `room-${slug.value}`,
  async () => {
    if (!slug.value) return null
    try {
      return await api.getRoom(slug.value)
    } catch {
      // Fallback: match by slug or ID from the accommodations list
      try {
        const list = await api.getRooms()
        const target = slug.value.toLowerCase()
        return (
          list.find(
            (r: any) =>
              String(r.slug || '').toLowerCase() === target ||
              String(r.id) === slug.value
          ) ?? null
        )
      } catch {
        return null
      }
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
    : 'Room Details | Samlot Diamond Resort',
}))

const galleryImages = computed(() => {
  const raw = room.value?.images
  if (!Array.isArray(raw)) return []
  return raw
    .map((img: any, idx: number) => {
      const src = normalizeImageUrl(
        typeof img === 'string' ? img : img?.image || img?.url || img?.media_url
      )
      if (!src) return null
      return {
        id: img?.id ?? `img-${idx}`,
        src,
        caption: img?.caption || room.value?.name || `Room photo ${idx + 1}`,
      }
    })
    .filter((item): item is { id: string | number; src: string; caption: string } => item !== null)
})

const heroImage = computed(() => {
  const cover = normalizeImageUrl(room.value?.cover_image)
  return cover || galleryImages.value[0]?.src || '/picture/34.jpg'
})

const amenityList = computed(() => {
  const raw = room.value?.amenities
  if (!Array.isArray(raw)) return []
  return raw
    .map((item: any, idx: number) => {
      if (typeof item === 'string') {
        return { key: `${item}-${idx}`, label: item.trim() }
      }
      return {
        key: item?.id ?? `${item?.name || 'amenity'}-${idx}`,
        label: String(item?.name || item || '').trim(),
      }
    })
    .filter((a) => Boolean(a.label))
})

const totalGuestCapacity = computed(() => {
  if (!room.value) return 0
  return (Number(room.value.max_adults) || 0) + (Number(room.value.max_children) || 0)
})

/* Dates & Cart Quantity Stepper */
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

const stayDates = reactive({
  checkIn: (route.query.checkIn as string) || today,
  checkOut: (route.query.checkOut as string) || tomorrow,
})

const dateError = ref('')
const justAdded = ref(false)
let addedTimer: ReturnType<typeof setTimeout> | null = null

watch(
  () => stayDates.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!stayDates.checkOut || stayDates.checkOut <= newIn) {
      stayDates.checkOut = addDaysIso(newIn, 1)
    }
  }
)

const calcNights = (checkIn: string, checkOut: string): number => {
  if (!checkIn || !checkOut) return 0
  const start = new Date(`${checkIn}T00:00:00`)
  const end = new Date(`${checkOut}T00:00:00`)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
  const diff = Math.round((end.getTime() - start.getTime()) / 86400000)
  return diff > 0 ? diff : 0
}

const nightsCount = computed(() => calcNights(stayDates.checkIn, stayDates.checkOut))

const stayCartId = computed(() => (room.value ? `stay-${room.value.id}` : ''))
const maxRoomUnits = computed(() => Math.max(1, Number(room.value?.total_rooms) || 20))

const currentCartEntry = computed(() =>
  cartItems.value.find((i: any) => i.id === stayCartId.value)
)

const roomCartQty = computed(() =>
  cartItems.value
    .filter((i: any) => i.id === stayCartId.value)
    .reduce((sum: number, i: any) => sum + (Number(i.quantity) || 0), 0)
)

const flashAdded = () => {
  justAdded.value = true
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    justAdded.value = false
  }, 900)
}

const validateDates = (): boolean => {
  dateError.value = ''
  if (!stayDates.checkIn) {
    dateError.value = 'Please select a Check-In date.'
    return false
  }
  if (stayDates.checkIn < today) {
    dateError.value = 'Check-In date cannot be earlier than today.'
    return false
  }
  if (!stayDates.checkOut || nightsCount.value < 1) {
    dateError.value = 'Check-Out date must be after Check-In.'
    return false
  }
  return true
}

const setRoomCartQty = (nextQty: number) => {
  if (!room.value) return
  const cartApi = cart as Record<string, any>
  const safeQty = Math.min(maxRoomUnits.value, Math.floor(Number(nextQty) || 0))
  const existing: any = currentCartEntry.value

  if (safeQty <= 0) {
    if (!existing) return
    if (typeof cartApi.removeItem === 'function') {
      cartApi.removeItem(existing.id, 'stay')
    } else if (typeof cartApi.updateQuantity === 'function') {
      cartApi.updateQuantity(existing.id, 0, 'stay')
    } else {
      cartItems.value = cartItems.value.filter((i: any) => i.id !== stayCartId.value)
    }
    return
  }

  if (!existing) {
    if (!validateDates()) return
    addItem({
      id: stayCartId.value,
      name: room.value.name,
      price: Number(room.value.price_per_night) || 0,
      image: heroImage.value,
      itemType: 'stay',
      unitLabel: '/ night',
      checkIn: stayDates.checkIn,
      checkOut: stayDates.checkOut,
      nights: nightsCount.value,
    })
    flashAdded()
    if (safeQty === 1) return
  }

  if (typeof cartApi.updateQuantity === 'function') {
    cartApi.updateQuantity(stayCartId.value, safeQty, 'stay')
  } else if (typeof cartApi.setQuantity === 'function') {
    cartApi.setQuantity(stayCartId.value, safeQty, 'stay')
  } else {
    const entry: any = cartItems.value.find((i: any) => i.id === stayCartId.value)
    if (entry) entry.quantity = safeQty
  }
}

const handleAddToCart = () => {
  setRoomCartQty(roomCartQty.value + 1)
}

const decrementRoomQty = () => {
  setRoomCartQty(roomCartQty.value - 1)
}

const handleRoomQtyInput = (event: Event) => {
  const input = event.target as HTMLInputElement
  const parsed = Number.parseInt(input.value, 10)
  if (Number.isNaN(parsed) || parsed <= 0) {
    setRoomCartQty(0)
    return
  }
  const clamped = Math.min(maxRoomUnits.value, parsed)
  input.value = String(clamped)
  setRoomCartQty(clamped)
}

const bookingLink = computed(() => ({
  path: '/booking',
  query: {
    room: room.value?.name || '',
    checkIn: stayDates.checkIn,
    checkOut: stayDates.checkOut,
  },
}))

/* Lightbox Preview */
const previewImage = ref<{ src: string; caption: string } | null>(null)

onMounted(() => {
  initCart()
})

onBeforeUnmount(() => {
  if (addedTimer) clearTimeout(addedTimer)
})

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-3.5 py-2 text-xs font-medium text-neutral-900 outline-none transition focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <!-- Loading State -->
    <div
      v-if="pending"
      class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8"
    >
      <div class="h-[55vh] animate-pulse rounded-[2rem] bg-white/80" />
      <div class="grid gap-8 lg:grid-cols-[2fr_380px]">
        <div class="h-80 animate-pulse rounded-[2rem] bg-white" />
        <div class="h-80 animate-pulse rounded-[2rem] bg-white" />
      </div>
    </div>

    <!-- Error / Not Found State -->
    <div
      v-else-if="error || !room"
      class="flex min-h-[65vh] items-center justify-center px-4 py-16"
    >
      <div class="w-full max-w-md rounded-[2rem] border border-[#17362D]/10 bg-white p-8 text-center shadow-xs">
        <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-[#9E7C38]">
          Accommodation
        </p>
        <h1 class="mt-2 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
          Room Not Found
        </h1>
        <p class="mt-2 text-sm text-neutral-500">
          We couldn't load this accommodation. It may have been moved or is currently unavailable.
        </p>
        <NuxtLink
          to="/rooms"
          class="mt-6 inline-block rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#1f473b]"
        >
          ← Back to Rooms &amp; Suites
        </NuxtLink>
      </div>
    </div>

    <template v-else>
      <!-- Hero -->
      <section class="relative h-[68vh] min-h-[440px] overflow-hidden">
        <img
          :src="heroImage"
          :alt="room.name"
          class="absolute inset-0 h-full w-full object-cover"
        >

        <div class="absolute inset-0 bg-gradient-to-t from-[#17362D]/85 via-black/40 to-black/30" />

        <!-- Back Navigation -->
        <div class="relative z-10 mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <NuxtLink
            to="/rooms"
            class="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-xs transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
          >
            <span>←</span>
            <span>All Accommodations</span>
          </NuxtLink>
        </div>

        <div class="relative z-10 flex h-[calc(100%-64px)] items-center justify-center px-6 text-center text-white">
          <div class="max-w-3xl">
            <div class="mb-4 flex items-center justify-center gap-3">
              <span class="h-px w-8 bg-[#D4AF37]" />
              <p class="font-['Cinzel'] text-xs uppercase tracking-[0.35em] text-[#D4AF37]">
                Samlot Diamond Resort
              </p>
              <span class="h-px w-8 bg-[#D4AF37]" />
            </div>

            <h1 class="font-['Cinzel'] text-4xl font-medium tracking-wide sm:text-5xl md:text-6xl">
              {{ room.name }}
            </h1>

            <p class="mt-4 font-['Cinzel'] text-lg text-[#D4AF37]">
              ${{ Number(room.price_per_night || 0).toLocaleString() }}
              <span class="font-['Inter'] text-xs font-normal uppercase tracking-widest text-white/80">
                / night
              </span>
            </p>
          </div>
        </div>
      </section>

      <!-- Main Content -->
      <section class="py-12 sm:py-16">
        <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <!-- Key Specs Strip -->
          <div class="mb-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">Bed Type</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                {{ room.bed_type || 'King Bed' }}
              </p>
            </div>
            <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">Capacity</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                {{ totalGuestCapacity > 0 ? `${totalGuestCapacity} Guests` : '2 Guests' }}
              </p>
            </div>
            <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">Room Size</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                {{ room.size_sqm ? `${room.size_sqm} m²` : 'Spacious' }}
              </p>
            </div>
            <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">Availability</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-[#C8A45D]">
                {{ maxRoomUnits }} {{ maxRoomUnits === 1 ? 'Unit' : 'Units' }}
              </p>
            </div>
          </div>

          <div class="grid gap-10 lg:grid-cols-[2fr_380px] lg:items-start">
            <!-- Left Column -->
            <div class="space-y-8">
              <!-- About Card -->
              <div class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
                <div class="mb-2 flex items-center gap-2.5">
                  <span class="h-px w-6 bg-[#C8A45D]" />
                  <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.25em] text-[#9E7C38]">
                    Overview
                  </p>
                </div>
                <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
                  About This Accommodation
                </h2>

                <p class="mt-5 whitespace-pre-line text-sm leading-8 text-neutral-600 sm:text-base">
                  {{ room.description || 'Relax surrounded by the peaceful mountains and orchards of Samlot Diamond Resort.' }}
                </p>
              </div>

              <!-- Gallery Card -->
              <div
                v-if="galleryImages.length"
                class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]"
              >
                <div class="mb-6">
                  <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.25em] text-[#9E7C38]">
                    Photo Tour
                  </p>
                  <h3 class="mt-1 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
                    Room Gallery
                  </h3>
                </div>

                <div class="grid gap-4 sm:grid-cols-2">
                  <button
                    v-for="image in galleryImages"
                    :key="image.id"
                    type="button"
                    @click="previewImage = image"
                    class="group relative overflow-hidden rounded-2xl border border-[#17362D]/10 bg-neutral-100 text-left cursor-pointer"
                  >
                    <img
                      :src="image.src"
                      :alt="image.caption"
                      loading="lazy"
                      decoding="async"
                      class="h-[240px] w-full object-cover transition duration-500 group-hover:scale-105"
                    >
                  </button>
                </div>
              </div>

              <!-- Amenities Card -->
              <div
                v-if="amenityList.length"
                class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]"
              >
                <div class="mb-6">
                  <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.25em] text-[#9E7C38]">
                    Included Comforts
                  </p>
                  <h3 class="mt-1 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
                    Amenities
                  </h3>
                </div>

                <div class="grid gap-3 sm:grid-cols-2">
                  <div
                    v-for="amenity in amenityList"
                    :key="amenity.key"
                    class="flex items-center gap-3 rounded-2xl border border-[#17362D]/10 bg-[#FAF9F6] px-4 py-3 text-sm font-medium text-[#17362D]"
                  >
                    <span class="h-2 w-2 shrink-0 rounded-full bg-[#C8A45D]" />
                    <span>{{ amenity.label }}</span>
                  </div>
                </div>
              </div>
            </div>

            <!-- Right Column: Quick Stay Cart + Existing Sidebar -->
            <div class="space-y-6 lg:sticky lg:top-24">
              <!-- Quick Cart & Quantity Stepper Card -->
              <div class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)] space-y-4">
                <div class="flex items-baseline justify-between border-b border-neutral-100 pb-3">
                  <div>
                    <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.24em] text-[#9E7C38]">
                      Quick Reserve
                    </p>
                    <p class="mt-0.5 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
                      ${{ Number(room.price_per_night || 0).toLocaleString() }}
                      <span class="font-['Inter'] text-xs font-normal text-neutral-500">/ night</span>
                    </p>
                  </div>
                  <span v-if="nightsCount > 0" class="rounded-full bg-[#FAF9F6] px-3 py-1 text-xs font-semibold text-[#17362D] ring-1 ring-[#17362D]/15">
                    {{ nightsCount }} {{ nightsCount === 1 ? 'Night' : 'Nights' }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-3">
                  <div>
                    <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      Check In
                    </label>
                    <input
                      v-model="stayDates.checkIn"
                      type="date"
                      :min="today"
                      :class="inputClass"
                    >
                  </div>
                  <div>
                    <label class="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-neutral-500">
                      Check Out
                    </label>
                    <input
                      v-model="stayDates.checkOut"
                      type="date"
                      :min="stayDates.checkIn || today"
                      :class="inputClass"
                    >
                  </div>
                </div>

                <p v-if="dateError" class="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {{ dateError }}
                </p>

                <div class="flex items-center justify-between gap-2 pt-1">
                  <!-- Number Stepper (when in cart) -->
                  <div
                    v-if="roomCartQty > 0"
                    class="flex items-center rounded-full border border-[#17362D]/20 bg-[#FAF9F6] p-0.5"
                  >
                    <button
                      type="button"
                      :aria-label="`Decrease rooms for ${room.name}`"
                      @click="decrementRoomQty"
                      class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-[#17362D] transition hover:bg-[#17362D]/10"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="0"
                      :max="maxRoomUnits"
                      inputmode="numeric"
                      :value="roomCartQty"
                      :aria-label="`Quantity for ${room.name}`"
                      @change="handleRoomQtyInput"
                      class="w-10 bg-transparent text-center text-xs font-bold text-[#17362D] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                    >
                    <button
                      type="button"
                      :aria-label="`Increase rooms for ${room.name}`"
                      :disabled="roomCartQty >= maxRoomUnits"
                      @click="handleAddToCart"
                      class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-[#17362D] transition hover:bg-[#17362D]/10 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      +
                    </button>
                  </div>

                  <!-- Add to Cart Button -->
                  <button
                    v-else
                    type="button"
                    @click="handleAddToCart"
                    :class="[
                      'flex-1 cursor-pointer rounded-full border px-4 py-2.5 text-xs font-semibold uppercase tracking-wider transition',
                      justAdded
                        ? 'border-[#D4AF37] bg-[#D4AF37] text-[#17362D]'
                        : 'border-[#17362D]/25 bg-[#FAF9F6] text-[#17362D] hover:border-[#17362D] hover:bg-white',
                    ]"
                  >
                    {{ justAdded ? '✓ Added' : '+ Add to Cart' }}
                  </button>

                  <NuxtLink
                    :to="bookingLink"
                    class="flex-1 rounded-full bg-[#17362D] px-4 py-2.5 text-center text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-xs transition hover:bg-[#1f473b]"
                  >
                    Book Now
                  </NuxtLink>
                </div>
              </div>

              <!-- Existing Sidebar Component -->
              <RoomsRoomSidebar :room="room" />
            </div>
          </div>
        </div>
      </section>
    </template>

    <!-- Gallery Lightbox Modal -->
    <div
      v-if="previewImage"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
      @click.self="previewImage = null"
    >
      <div class="w-full max-w-4xl overflow-hidden rounded-[2rem] border border-white/10 bg-white shadow-2xl">
        <div class="flex items-center justify-between border-b border-neutral-100 px-5 py-3.5">
          <p class="truncate font-['Cinzel'] text-sm font-semibold text-[#17362D]">
            {{ previewImage.caption }}
          </p>
          <button
            type="button"
            @click="previewImage = null"
            class="cursor-pointer rounded-full bg-[#FAF9F6] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#17362D] hover:bg-neutral-200"
          >
            Close
          </button>
        </div>
        <div class="flex max-h-[78vh] items-center justify-center bg-neutral-950">
          <img
            :src="previewImage.src"
            :alt="previewImage.caption"
            class="max-h-[78vh] w-full object-contain"
          >
        </div>
      </div>
    </div>
  </div>
</template>