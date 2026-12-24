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
const { msg } = useResortLanguage()
</script>

<template>
  <div class="min-h-screen bg-resort-ivory font-['Inter',sans-serif] text-resort-ink selection:bg-resort-gold/30">
    <!-- Loading State -->
    <div
      v-if="pending"
      class="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 space-y-8"
    >
      <div class="h-[55vh] animate-pulse rounded-[2rem] bg-white/80" />
      <div class="grid gap-8 lg:grid-cols-[2fr_380px]">
        <div class="h-80 animate-pulse rounded-[2rem] bg-resort-surface" />
        <div class="h-80 animate-pulse rounded-[2rem] bg-resort-surface" />
      </div>
    </div>

    <!-- Error / Not Found State -->
    <div
      v-else-if="error || !room"
      class="flex min-h-[65vh] items-center justify-center px-4 py-16"
    >
      <div class="w-full max-w-md rounded-[2rem] border border-resort-line bg-resort-surface p-8 text-center shadow-xs">
        <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-resort-forest">
          {{ msg('Accommodation') }}
        </p>
        <h1 class="mt-2 font-['Cinzel'] text-2xl font-medium text-resort-forest">
          {{ msg('RoomNotFound') }}
        </h1>
        <p class="mt-2 text-sm text-resort-muted">
          We couldn't load this accommodation. It may have been moved or is currently unavailable.
        </p>
        <NuxtLink
          to="/rooms"
          class="mt-6 inline-block rounded-full bg-resort-forest px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-resort-gold transition hover:bg-resort-mountain"
        >
          {{ msg('BackToRoomsSuites') }}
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

        <div class="absolute inset-0 bg-gradient-to-t from-resort-forest/85 via-black/40 to-black/30" />

        <!-- Back Navigation -->
        <div class="relative z-10 mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
          <NuxtLink
            to="/rooms"
            class="inline-flex items-center gap-2 rounded-full border border-white/25 bg-black/25 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-white backdrop-blur-xs transition hover:border-resort-gold hover:text-resort-gold"
          >
            <span>←</span>
            <span>{{ msg('AllAccommodations') }}</span>
          </NuxtLink>
        </div>

        <div class="relative z-10 flex h-[calc(100%-64px)] items-center justify-center px-6 text-center text-white">
          <div class="max-w-3xl">
            <div class="mb-4 flex items-center justify-center gap-3">
              <span class="h-px w-8 bg-resort-gold" />
              <p class="font-['Cinzel'] text-xs uppercase tracking-[0.35em] text-resort-gold">
                Samlot Diamond Resort
              </p>
              <span class="h-px w-8 bg-resort-gold" />
            </div>

            <h1 :lang="contentLanguage(room.name)" class="font-['Cinzel'] text-4xl font-medium tracking-wide sm:text-5xl md:text-6xl">
              {{ room.name }}
            </h1>

            <p class="type-price mt-4 font-['Cinzel'] text-lg text-resort-gold">
              ${{ Number(room.price_per_night || 0).toLocaleString() }}
              <span class="font-['Inter'] text-xs font-normal uppercase tracking-widest text-white/80">
                {{ msg('night') }}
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
            <div class="rounded-2xl border border-resort-line bg-resort-surface p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{{ msg('BedType') }}</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-resort-forest">
                {{ room.bed_type || 'King Bed' }}
              </p>
            </div>
            <div class="rounded-2xl border border-resort-line bg-resort-surface p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{{ msg('CapacityLink') }}</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-resort-forest">
                {{ room.max_adults }} adults ? {{ room.max_children }} children
              </p>
            </div>
            <div class="rounded-2xl border border-resort-line bg-resort-surface p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{{ msg('RoomSize') }}</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-resort-forest">
                {{ room.size_sqm ? `${room.size_sqm} m²` : 'Spacious' }}
              </p>
            </div>
            <div class="rounded-2xl border border-resort-line bg-resort-surface p-4 shadow-xs">
              <p class="text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">{{ msg('Availability') }}</p>
              <p class="mt-1 font-['Cinzel'] text-sm font-semibold text-resort-forest">
                {{ availability ? `${availability.remaining_units} available` : 'Select dates' }}
              </p>
            </div>
          </div>

          <div class="grid gap-10 lg:grid-cols-[2fr_380px] lg:items-start">
            <!-- Left Column -->
            <div class="space-y-8">
              <!-- About Card -->
              <div class="rounded-[2rem] border border-resort-line bg-resort-surface p-6 sm:p-8 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
                <div class="mb-2 flex items-center gap-2.5">
                  <span class="h-px w-6 bg-resort-gold" />
                  <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.25em] text-resort-forest">
                    {{ msg('Overview') }}
                  </p>
                </div>
                <h2 class="font-['Cinzel'] text-2xl font-medium text-resort-forest sm:text-3xl">
                  {{ msg('AboutThisAccommodation') }}
                </h2>

                <p :lang="contentLanguage(room.description)" class="mt-5 whitespace-pre-line text-sm leading-8 text-resort-muted sm:text-base">
                  {{ room.description || 'Relax surrounded by the peaceful mountains and orchards of Samlot Diamond Resort.' }}
                </p>
              </div>

              <div class="overflow-hidden rounded-3xl">
                <RoomPhotoGallery :room="room" sizes="(min-width: 1024px) 55vw, 94vw" />
              </div>

              <!-- Amenities Card -->
              <div
                v-if="amenityList.length"
                class="rounded-[2rem] border border-resort-line bg-resort-surface p-6 sm:p-8 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]"
              >
                <div class="mb-6">
                  <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.25em] text-resort-forest">
                    {{ msg('IncludedComforts') }}
                  </p>
                  <h3 class="mt-1 font-['Cinzel'] text-2xl font-medium text-resort-forest">
                    {{ msg('Amenities') }}
                  </h3>
                </div>

                <div class="grid gap-3 sm:grid-cols-2">
                  <div
                    v-for="amenity in amenityList"
                    :key="amenity.key"
                    class="flex items-center gap-3 rounded-2xl border border-resort-line bg-resort-ivory px-4 py-3 text-sm font-medium text-resort-forest"
                  >
                    <span class="h-2 w-2 shrink-0 rounded-full bg-resort-gold" />
                    <span>{{ amenity.label }}</span>
                  </div>
                </div>
              </div>
            </div>

            <aside class="h-fit rounded-3xl border border-resort-line bg-resort-ivory p-6 lg:sticky lg:top-28">
              <h2 class="font-['Cinzel'] text-xl text-resort-forest">{{ msg('PlanYourStay') }}</h2>
              <p class="mb-5 mt-2 text-sm text-resort-ink">${{ room.price_per_night }} listed nightly rate</p>
              <div class="space-y-3">
                <ResortDatePicker v-model="checkIn" :label="msg('CheckIn')" />
                <ResortDatePicker v-model="checkOut" :label="msg('CheckOut')" :min-date="checkIn" />
              </div>
              <button type="button" :disabled="!checkIn || checkOut <= checkIn || availabilityStatus === 'checking'"
                class="mt-4 w-full rounded-full border border-resort-forest px-4 py-3 text-sm text-resort-forest disabled:opacity-50" @click="checkDates">
                {{ availabilityStatus === 'checking' ? msg('Checking') : msg('CheckAvailability') }}
              </button>
              <p role="status" class="mt-3 text-sm text-resort-ink">
                {{ availability?.available ? `${availability.remaining_units} available for your stay`
                  : availability?.message || (availabilityStatus === 'error' ? 'Availability could not be checked. Try again.' : '') }}
              </p>
              <NuxtLink v-if="availability?.message === inquiryMessage" to="/contact" class="inline-flex min-h-11 items-center underline">{{ msg('ContactTheResort') }}</NuxtLink>
              <p v-if="!datesMatch || !guestsFit" class="mt-3 text-sm">
                {{ !datesMatch ? 'Use the dates already in your cart or edit your stay.' : 'This room cannot fit your current guest count.' }}
              </p>
              <button type="button" :disabled="!canAdd" class="mt-4 w-full rounded-full bg-resort-forest px-4 py-3 text-sm text-white disabled:opacity-50" @click="addRoom">
                {{ msg('AddRoomToCart') }}
              </button>
              <p v-if="cartRoom" role="status" class="mt-2 text-sm">{{ cartRoom.quantity }} in your cart</p>
              <NuxtLink to="/rooms#full-menu" class="mt-3 inline-block text-sm underline">{{ msg('BrowseDining') }}</NuxtLink>
            </aside>
          </div>
        </div>
      </section>
    </template>
    <StayDiningCart />
  </div>
</template>
