<!-- app/pages/rooms/[slug].vue -->
<script setup lang="ts">
import StayDiningCart from '~/components/StayDiningCart.vue'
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

const { stayItems, addItem, initCart } = useCart()
const cartRoom = computed(() => stayItems.value.find(item => item.id === `stay-${room.value?.id}`))
const cartStay = computed(() => stayItems.value[0])
const datesMatch = computed(() => !cartStay.value
  || (cartStay.value.checkIn === checkIn.value && cartStay.value.checkOut === checkOut.value))
const adults = computed(() => cartStay.value?.adults ?? Math.min(2, room.value?.max_adults ?? 1))
const children = computed(() => cartStay.value?.children ?? 0)
const guestsFit = computed(() => !!room.value && adults.value <= room.value.max_adults && children.value <= room.value.max_children)
const canAdd = computed(() => datesMatch.value && guestsFit.value && availabilityStatus.value === 'available'
  && (cartRoom.value?.quantity ?? 0) < Math.min(availability.value?.remaining_units ?? 0, 20))

onMounted(() => {
  initCart()
  if (!checkIn.value) checkIn.value = cartStay.value?.checkIn || ''
  if (!checkOut.value) checkOut.value = cartStay.value?.checkOut || ''
})

// add the available room to the existing stay dates and keep the detail page open.
function addRoom() {
  if (!canAdd.value || !room.value) return
  addItem({
    id: `stay-${room.value.id}`,
    name: room.value.name,
    itemType: 'stay',
    price: Number(room.value.price_per_night),
    adults: adults.value,
    children: children.value,
    checkIn: checkIn.value,
    checkOut: checkOut.value,
    nights: (Date.parse(checkOut.value) - Date.parse(checkIn.value)) / 86_400_000,
  })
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
        <ResponsiveImage
          :src="heroImage || '/picture/34.jpg'"
          :variants="room.cover_image ? room.image_variants : room.images?.[0]?.image_variants"
          sizes="100vw"
          loading="eager"
          :alt="room.name"
          class="absolute inset-0 h-full w-full object-cover"
        />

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
                {{ room.max_adults }} adults ? {{ room.max_children }} children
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
                {{ availability ? `${availability.remaining_units} available` : 'Select dates' }}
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

              <div class="overflow-hidden rounded-3xl">
                <RoomPhotoGallery :room="room" sizes="(min-width: 1024px) 55vw, 94vw" />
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
              <p v-if="!datesMatch || !guestsFit" class="mt-3 text-sm">
                {{ !datesMatch ? 'Use the dates already in your cart or edit your stay.' : 'This room cannot fit your current guest count.' }}
              </p>
              <button type="button" :disabled="!canAdd" class="mt-4 w-full rounded-full bg-[#17362D] px-4 py-3 text-sm text-white disabled:opacity-50" @click="addRoom">
                Add room to cart
              </button>
              <p v-if="cartRoom" role="status" class="mt-2 text-sm">{{ cartRoom.quantity }} in your cart</p>
              <NuxtLink to="/rooms#full-menu" class="mt-3 inline-block text-sm underline">Browse dining</NuxtLink>
            </aside>
          </div>
        </div>
      </section>
    </template>
    <StayDiningCart />
  </div>
</template>
