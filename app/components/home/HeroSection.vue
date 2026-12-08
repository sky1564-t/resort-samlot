<!-- app/components/HeroSection.vue -->
<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { HeroSection } from '~/types/hero'

const { getHeroByPage } = useApi()
const router = useRouter()

const { data: hero } = await useAsyncData<HeroSection | null>(
  'home-hero-section',
  async () => {
    try {
      return await getHeroByPage('home')
    } catch {
      return null
    }
  },
  { default: () => null }
)

const fallbackImage = '/picture/h1.jpeg'
const fallbackWidth = 1024
const heroImage = computed(() => hero.value?.background_image || fallbackImage)

// cover can size the 4:3 photo by height on narrow screens
const heroSizes = [
  '(min-width: 1024px) max(100vw, 133.34vh, 747px)',
  '(min-width: 768px) max(100vw, 122.67vh, 747px)',
  'max(100vw, 113.34vh, 747px)',
].join(', ')

const toIso = (date: Date) => {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

const parseIso = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y!, m! - 1, d!)
}

const formatDisplayDate = (iso: string) => {
  if (!iso) return ''
  return parseIso(iso).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

const todayDate = new Date()
todayDate.setHours(0, 0, 0, 0)
const todayIso = toIso(todayDate)

const checkIn = ref('')
const checkOut = ref('')
const guests = ref(2)

const activePopover = ref<'checkIn' | 'checkOut' | 'guests' | null>(null)
const bookingBarRef = ref<HTMLElement | null>(null)

const viewYear = ref(todayDate.getFullYear())
const viewMonth = ref(todayDate.getMonth())

const weekDays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

const monthLabel = computed(() =>
  new Date(viewYear.value, viewMonth.value, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
)

const canGoPrevMonth = computed(() => {
  return (
    viewYear.value > todayDate.getFullYear() ||
    (viewYear.value === todayDate.getFullYear() &&
      viewMonth.value > todayDate.getMonth())
  )
})

const prevMonth = () => {
  if (!canGoPrevMonth.value) return
  if (viewMonth.value === 0) {
    viewMonth.value = 11
    viewYear.value -= 1
  } else {
    viewMonth.value -= 1
  }
}

const nextMonth = () => {
  if (viewMonth.value === 11) {
    viewMonth.value = 0
    viewYear.value += 1
  } else {
    viewMonth.value += 1
  }
}

const calendarDays = computed(() => {
  const firstDay = new Date(viewYear.value, viewMonth.value, 1).getDay()
  const daysInMonth = new Date(viewYear.value, viewMonth.value + 1, 0).getDate()
  const cells: Array<{ iso: string | null; day: number | null; disabled: boolean }> = []

  for (let i = 0; i < firstDay; i++) {
    cells.push({ iso: null, day: null, disabled: true })
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const iso = toIso(new Date(viewYear.value, viewMonth.value, day))
    const isPast = iso < todayIso
    const isBeforeCheckIn =
      activePopover.value === 'checkOut' && Boolean(checkIn.value) && iso <= checkIn.value
    cells.push({
      iso,
      day,
      disabled: isPast || isBeforeCheckIn,
    })
  }

  return cells
})

const nightsCount = computed(() => {
  if (!checkIn.value || !checkOut.value) return 0
  const diff = parseIso(checkOut.value).getTime() - parseIso(checkIn.value).getTime()
  return Math.max(0, Math.round(diff / 86400000))
})

const openPopover = (type: 'checkIn' | 'checkOut' | 'guests') => {
  if (activePopover.value === type) {
    activePopover.value = null
    return
  }
  activePopover.value = type
  if (type === 'checkIn' && checkIn.value) {
    const d = parseIso(checkIn.value)
    viewYear.value = d.getFullYear()
    viewMonth.value = d.getMonth()
  } else if (type === 'checkOut' && (checkOut.value || checkIn.value)) {
    const d = parseIso(checkOut.value || checkIn.value)
    viewYear.value = d.getFullYear()
    viewMonth.value = d.getMonth()
  }
}

const selectDate = (iso: string) => {
  if (activePopover.value === 'checkIn') {
    checkIn.value = iso
    if (checkOut.value && checkOut.value <= iso) {
      checkOut.value = ''
    }
    activePopover.value = 'checkOut'
  } else if (activePopover.value === 'checkOut') {
    if (!checkIn.value || iso <= checkIn.value) {
      checkIn.value = iso
      checkOut.value = ''
      return
    }
    checkOut.value = iso
    activePopover.value = null
  }
}

const isSelected = (iso: string | null) =>
  Boolean(iso && (iso === checkIn.value || iso === checkOut.value))

const isInRange = (iso: string | null) =>
  Boolean(iso && checkIn.value && checkOut.value && iso > checkIn.value && iso < checkOut.value)

const handleCheckAvailability = () => {
  activePopover.value = null
  router.push({
    path: '/booking',
    query: {
      ...(checkIn.value ? { checkIn: checkIn.value } : {}),
      ...(checkOut.value ? { checkOut: checkOut.value } : {}),
      guests: String(guests.value),
    },
  })
}

const handleClickOutside = (event: MouseEvent) => {
  if (!bookingBarRef.value) return
  if (!bookingBarRef.value.contains(event.target as Node)) {
    activePopover.value = null
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') activePopover.value = null
}

onMounted(() => {
  if (!import.meta.client) return
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  if (!import.meta.client) return
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<template>
  <section
    class="relative min-h-[560px] h-[85vh] md:h-[92vh] lg:h-screen w-full bg-[#0F1E22] font-['Inter',sans-serif]"
  >
    <!-- Background Image Wrapper -->
    <div class="absolute inset-0 overflow-hidden bg-black">
      <ResponsiveImage
        :src="heroImage"
        :alt="hero?.title || 'Samlot Diamond Resort'"
        :sizes="heroSizes"
        :source-width="heroImage === fallbackImage ? fallbackWidth : undefined"
        :fallback="fallbackImage"
        :fallback-width="fallbackWidth"
        :quality="92"
        loading="eager"
        fetchpriority="high"
        class="block h-full w-full object-cover animate-[imageFadeIn_1.5s_ease-out_forwards]"
      />
      <div
        class="absolute inset-0 bg-gradient-to-b from-[#0C1D24]/55 via-black/25 to-black/60"
      />
    </div>

    <!-- Centerpiece Title & Subtitle -->
    <div class="relative z-10 flex h-full items-center justify-center pb-36 sm:pb-28">
      <div class="text-fade-up mx-auto max-w-5xl px-4 sm:px-6 text-center text-white">
        <p
          v-if="hero?.eyebrow"
          class="mb-3 sm:mb-4 font-['Cinzel'] text-xs uppercase tracking-[5px] sm:tracking-[6px] text-[#D4AF37] md:text-sm"
        >
          {{ hero.eyebrow }}
        </p>

        <h1
          class="mb-3 sm:mb-4 font-['Cinzel'] text-[36px] font-medium tracking-tight text-white drop-shadow-sm sm:text-[56px] md:text-[72px] lg:text-[84px] leading-[1.08]"
        >
          {{ hero?.title || 'Samlot Diamond Resort' }}
        </h1>

        <p
          class="mx-auto max-w-2xl font-['Inter'] text-sm tracking-wide text-white/90 sm:text-base md:text-lg"
        >
          {{ hero?.subtitle || 'More Than a Stay, It’s an Experience' }}
        </p>
      </div>
    </div>

    <!-- Bottom Frosted Glass Pill Booking Bar -->
    <div
      ref="bookingBarRef"
      class="text-fade-up absolute inset-x-0 bottom-5 sm:bottom-8 md:bottom-10 z-30 px-4 sm:px-6"
    >
      <div class="relative mx-auto max-w-4xl">
        <!-- Calendar Popover -->
        <transition name="popover">
          <div
            v-if="activePopover === 'checkIn' || activePopover === 'checkOut'"
            class="absolute bottom-full left-0 mb-3 w-full sm:w-[340px] rounded-3xl border border-white/15 bg-[#0B1B20]/95 p-4 sm:p-5 text-white shadow-2xl backdrop-blur-xl"
          >
            <div class="mb-3.5 flex items-center justify-between border-b border-white/10 pb-3">
              <div>
                <p class="font-['Cinzel'] text-xs uppercase tracking-[2px] text-[#D4AF37]">
                  {{ activePopover === 'checkIn' ? 'Select Check-In' : 'Select Check-Out' }}
                </p>
                <p v-if="nightsCount > 0" class="mt-0.5 text-[11px] text-white/65">
                  {{ nightsCount }} {{ nightsCount === 1 ? 'Night' : 'Nights' }} Selected
                </p>
              </div>
              <button
                v-if="checkIn || checkOut"
                type="button"
                class="cursor-pointer text-[11px] text-white/60 underline underline-offset-2 hover:text-[#D4AF37]"
                @click="checkIn = ''; checkOut = ''; activePopover = 'checkIn'"
              >
                Clear
              </button>
            </div>

            <div class="mb-3 flex items-center justify-between">
              <button
                type="button"
                :disabled="!canGoPrevMonth"
                class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/80 transition hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-30"
                @click="prevMonth"
              >
                ‹
              </button>
              <span class="font-['Cinzel'] text-sm font-medium tracking-wide text-white">
                {{ monthLabel }}
              </span>
              <button
                type="button"
                class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/80 transition hover:border-[#D4AF37] hover:text-[#D4AF37]"
                @click="nextMonth"
              >
                ›
              </button>
            </div>

            <div class="mb-2 grid grid-cols-7 text-center text-[11px] font-medium text-white/45">
              <span v-for="day in weekDays" :key="day">{{ day }}</span>
            </div>

            <div class="grid grid-cols-7 gap-y-1 text-center text-xs">
              <template v-for="(cell, idx) in calendarDays" :key="idx">
                <div v-if="!cell.iso" class="h-9" />
                <button
                  v-else
                  type="button"
                  :disabled="cell.disabled"
                  :class="[
                    'mx-auto flex h-9 w-9 items-center justify-center rounded-full transition-all duration-200',
                    cell.disabled
                      ? 'cursor-not-allowed text-white/20'
                      : isSelected(cell.iso)
                        ? 'cursor-pointer bg-[#D4AF37] font-semibold text-[#0B1B20] shadow-md'
                        : isInRange(cell.iso)
                          ? 'cursor-pointer bg-[#D4AF37]/25 text-white'
                          : 'cursor-pointer text-white/90 hover:bg-white/10 hover:text-[#D4AF37]'
                  ]"
                  @click="selectDate(cell.iso)"
                >
                  {{ cell.day }}
                </button>
              </template>
            </div>
          </div>
        </transition>

        <!-- Guests Popover -->
        <transition name="popover">
          <div
            v-if="activePopover === 'guests'"
            class="absolute bottom-full right-0 sm:right-60 mb-3 w-full sm:w-64 rounded-3xl border border-white/15 bg-[#0B1B20]/95 p-4 sm:p-5 text-white shadow-2xl backdrop-blur-xl"
          >
            <p class="mb-3.5 font-['Cinzel'] text-xs uppercase tracking-[2px] text-[#D4AF37]">
              Guests
            </p>
            <div class="flex items-center justify-between gap-3">
              <div>
                <p class="text-sm font-medium text-white">Total Guests</p>
                <p class="text-[11px] text-white/55">Up to 8 guests</p>
              </div>
              <div class="flex items-center gap-2.5">
                <button
                  type="button"
                  :disabled="guests <= 1"
                  class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white transition hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-30"
                  @click="guests = Math.max(1, guests - 1)"
                >
                  −
                </button>
                <span class="w-5 text-center text-sm font-semibold">{{ guests }}</span>
                <button
                  type="button"
                  :disabled="guests >= 8"
                  class="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white transition hover:border-[#D4AF37] hover:text-[#D4AF37] disabled:cursor-not-allowed disabled:opacity-30"
                  @click="guests = Math.min(8, guests + 1)"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </transition>

        <!-- Pill Bar Form -->
        <form
          @submit.prevent="handleCheckAvailability"
          class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-0 rounded-2xl sm:rounded-full border border-white/35 bg-white/20 p-2 shadow-2xl backdrop-blur-md"
        >
          <button
            type="button"
            :class="[
              'flex flex-1 items-center justify-between rounded-xl sm:rounded-l-full sm:rounded-r-none px-4 sm:px-5 py-2.5 text-left text-white transition cursor-pointer sm:border-r sm:border-white/25',
              activePopover === 'checkIn' ? 'bg-white/20' : 'hover:bg-white/10'
            ]"
            @click="openPopover('checkIn')"
          >
            <div class="flex flex-col min-w-0">
              <span class="text-[10px] uppercase tracking-wider text-white/70">
                Check In
              </span>
              <span class="truncate text-xs sm:text-sm font-medium text-white">
                {{ checkIn ? formatDisplayDate(checkIn) : 'Select date' }}
              </span>
            </div>
            <span
              :class="[
                'ml-2 shrink-0 text-xs text-white/80 transition-transform duration-200',
                activePopover === 'checkIn' ? 'rotate-180 text-[#D4AF37]' : ''
              ]"
            >
              ⌄
            </span>
          </button>

          <button
            type="button"
            :class="[
              'flex flex-1 items-center justify-between rounded-xl sm:rounded-none px-4 sm:px-5 py-2.5 text-left text-white transition cursor-pointer sm:border-r sm:border-white/25',
              activePopover === 'checkOut' ? 'bg-white/20' : 'hover:bg-white/10'
            ]"
            @click="openPopover('checkOut')"
          >
            <div class="flex flex-col min-w-0">
              <span class="text-[10px] uppercase tracking-wider text-white/70">
                Check Out
              </span>
              <span class="truncate text-xs sm:text-sm font-medium text-white">
                {{ checkOut ? formatDisplayDate(checkOut) : 'Select date' }}
              </span>
            </div>
            <span
              :class="[
                'ml-2 shrink-0 text-xs text-white/80 transition-transform duration-200',
                activePopover === 'checkOut' ? 'rotate-180 text-[#D4AF37]' : ''
              ]"
            >
              ⌄
            </span>
          </button>

          <button
            type="button"
            :class="[
              'flex flex-1 items-center justify-between rounded-xl sm:rounded-none px-4 sm:px-5 py-2.5 text-left text-white transition cursor-pointer',
              activePopover === 'guests' ? 'bg-white/20' : 'hover:bg-white/10'
            ]"
            @click="openPopover('guests')"
          >
            <div class="flex flex-col min-w-0">
              <span class="text-[10px] uppercase tracking-wider text-white/70">
                Guests
              </span>
              <span class="truncate text-xs sm:text-sm font-medium text-white">
                {{ guests }} {{ guests === 1 ? 'Guest' : 'Guests' }}
              </span>
            </div>
            <span
              :class="[
                'ml-2 shrink-0 text-xs text-white/80 transition-transform duration-200',
                activePopover === 'guests' ? 'rotate-180 text-[#D4AF37]' : ''
              ]"
            >
              ⌄
            </span>
          </button>

          <button
            type="submit"
            class="shrink-0 cursor-pointer rounded-xl sm:rounded-full bg-[#17362D] px-5 sm:px-6 py-3 font-['Inter'] text-xs sm:text-sm font-medium tracking-wide text-white shadow-md transition hover:bg-[#1f473b] sm:ml-2"
          >
            Check Availability &amp; Meals
          </button>
        </form>
      </div>
    </div>
  </section>
</template>

<style scoped>
@keyframes imageFadeIn {
  0% {
    opacity: 0;
    transform: scale(1.05);
  }

  100% {
    opacity: 1;
    transform: scale(1);
  }
}

@keyframes fadeInUp {
  0% {
    opacity: 0;
    transform: translateY(32px);
  }

  100% {
    opacity: 1;
    transform: translateY(0);
  }
}

.text-fade-up {
  opacity: 0;
  animation: fadeInUp 1.1s cubic-bezier(0.2, 1, 0.3, 1) forwards;
  animation-delay: 0.25s;
}

.popover-enter-active,
.popover-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.popover-enter-from,
.popover-leave-to {
  opacity: 0;
  transform: translateY(8px);
}
</style>
