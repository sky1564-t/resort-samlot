<!-- app/pages/experiences/index.vue -->
<script setup lang="ts">
import { ref, computed } from 'vue'
import type { Experience } from '~/types/experience'

useHead({
  title: 'Experiences | Samlot Diamond Resort'
})

const { getExperiences, getHeroByPage } = useApi()

const defaultExperiences = [
  {
    title: 'Nature Retreat',
    image: '/picture/31.jpg',
    description:
      'Disconnect from busy city life and reconnect with nature.'
  },
  {
    title: 'Swimming Pool',
    image: '/picture/p1.jpg',
    description:
      'Relax beside the pool while enjoying mountain views.'
  },
  {
    title: 'Restaurant Dining',
    image: '/picture/f1.jpg',
    description:
      'Enjoy local and international cuisine prepared fresh daily.'
  },
  {
    title: 'Family Activities',
    image: '/picture/22.jpg',
    description:
      'Fun activities designed for families and groups.'
  },
  {
    title: 'Photography Tours',
    image: '/picture/18.jpg',
    description:
      'Capture beautiful landscapes, sunsets and natural scenery.'
  },
  {
    title: 'Mountain Exploration',
    image: '/picture/19.jpg',
    description:
      'Explore trails and discover the beauty of Samlot.'
  }
]

const { data: hero } = await useAsyncData('hero-experiences', async () => {
  try {
    return await getHeroByPage('experiences')
  } catch {
    return null
  }
})

const { data: apiExperiences, pending } = await useAsyncData<Experience[]>(
  'public-experiences',
  async () => {
    try {
      const list = await getExperiences()
      return list.filter((item) => item.is_active !== false)
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const experiences = computed(() => {
  if (apiExperiences.value && apiExperiences.value.length > 0) {
    return [...apiExperiences.value].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
  }
  return defaultExperiences
})

const activeSlide = ref<number>(0)

const activeHeroImage = computed(() => {
  return hero.value?.background_image || experiences.value[activeSlide.value]?.image || '/picture/h2.jpg'
})

const spotlightItems = computed(() => experiences.value.slice(0, 3))

const getOrdinalLabel = (index: number): string => {
  const n = index + 1
  if (n === 1) return '1st experience'
  if (n === 2) return '2nd experience'
  if (n === 3) return '3rd experience'
  return `${n}th experience`
}
</script>

<template>
  <div class="bg-[#0B0B0C] text-white min-h-screen">
    <!-- Full-Bleed Dark Editorial Hero -->
    <section class="relative min-h-[88vh] flex flex-col justify-between overflow-hidden">
      <img
        :src="activeHeroImage"
        alt="Experiences"
        class="absolute inset-0 h-full w-full object-cover transition-all duration-700"
      >
      <div class="absolute inset-0 bg-gradient-to-b from-black/65 via-black/45 to-[#0B0B0C]" />

      <!-- Top Category Strip -->
      <div class="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6 pt-28 sm:pt-32">
        <div class="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[3px] text-white">
          <span class="h-2.5 w-2.5 rounded-full bg-[#E04F3E]" />
          <span>{{ hero?.eyebrow || 'Discover Samlot' }}</span>
        </div>

        <div class="hidden sm:flex items-center gap-6 text-[11px] uppercase tracking-[2.5px] text-white/75">
          <span>Highlands</span>
          <span>Waterfalls</span>
          <span>Retreat</span>
        </div>
      </div>

      <!-- Centerpiece Title + Right Number Rail -->
      <div class="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-6 py-12 md:grid-cols-12">
        <div class="md:col-span-10">
          <p class="mb-3 text-xs uppercase tracking-[5px] text-[#D4AF37]">
            Samlot Diamond Resort
          </p>
          <h1 class="font-['Cinzel'] text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-bold uppercase tracking-wide text-white leading-[1.05]">
            {{ hero?.title || 'Visit Samlot Experiences' }}
          </h1>
        </div>

        <!-- Numbered Index Rail (01, 02, 03...) -->
        <div class="flex md:flex-col items-center md:items-end justify-start gap-3 md:col-span-2">
          <button
            v-for="(item, idx) in experiences.slice(0, 6)"
            :key="item.title"
            type="button"
            @click="activeSlide = idx"
            :class="[
              'flex items-center gap-2 transition-all cursor-pointer',
              activeSlide === idx
                ? 'text-2xl sm:text-3xl font-bold text-white'
                : 'text-xs text-white/45 hover:text-white/80',
            ]"
          >
            <span>{{ String(idx + 1).padStart(2, '0') }}</span>
            <span v-if="activeSlide === idx" class="hidden md:inline-block h-[1px] w-6 bg-white" />
          </button>
        </div>
      </div>

      <!-- Bottom 3-Column Feature Strip + Swipe Indicator -->
      <div class="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10">
        <div class="grid gap-6 border-t border-white/15 pt-6 sm:grid-cols-3">
          <div
            v-for="(spot, idx) in spotlightItems"
            :key="spot.title"
            @click="activeSlide = idx"
            class="cursor-pointer group"
          >
            <p class="text-[11px] font-semibold uppercase tracking-[2px] text-[#D4AF37] group-hover:text-white transition-colors">
              {{ spot.title }}
            </p>
            <p class="mt-1.5 text-xs leading-relaxed text-white/70 line-clamp-2">
              {{ spot.description }}
            </p>
          </div>
        </div>

        <div class="mt-6 flex items-center justify-between gap-4">
          <a
            href="#experience-recommendations"
            class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[3px] text-white hover:text-[#D4AF37] transition-colors"
          >
            <span>Explore</span>
            <span>&gt;&gt;</span>
          </a>
          <div class="h-[2px] flex-1 max-w-xs bg-white/15 overflow-hidden">
            <div
              class="h-full bg-[#E04F3E] transition-all duration-500"
              :style="{ width: `${((activeSlide + 1) / Math.max(experiences.length, 1)) * 100}%` }"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- Ranked Portrait Recommendations Section -->
    <section id="experience-recommendations" class="bg-[#0B0B0C] py-20 sm:py-28">
      <div class="mx-auto max-w-7xl px-6">
        <div class="mb-14 text-center">
          <p class="text-xs uppercase tracking-[3px] text-neutral-400">
            {{ hero?.description || 'Every experience is designed to help guests relax, explore and create unforgettable memories.' }}
          </p>
          <h2 class="mt-2 font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-semibold text-white">
            More Than A Stay
          </h2>
        </div>

        <div v-if="pending" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="n in 6" :key="n" class="h-[420px] animate-pulse bg-neutral-900 border border-white/10" />
        </div>

        <div v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="(item, index) in experiences"
            :key="item.title"
            class="group relative h-[430px] overflow-hidden border border-white/10 bg-[#121214]"
          >
            <img
              :src="item.image"
              :alt="item.title"
              class="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            >
            <div class="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />

            <div class="absolute inset-x-0 bottom-0 p-6 text-center">
              <p class="text-xs font-semibold uppercase tracking-[2.5px] text-[#D4AF37]">
                {{ getOrdinalLabel(index) }}
              </p>
              <h3 class="mt-1 font-['Cinzel'] text-2xl font-semibold text-white">
                {{ item.title }}
              </h3>
              <p class="mt-2.5 text-xs sm:text-sm leading-relaxed text-neutral-300 line-clamp-2">
                {{ item.description }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Editorial Split CTA Section -->
    <section class="relative overflow-hidden border-t border-white/10 bg-[#121214] py-20 sm:py-28">
      <img
        src="/picture/31.jpg"
        alt="Samlot Adventure"
        class="absolute inset-0 h-full w-full object-cover opacity-25"
      >
      <div class="absolute inset-0 bg-gradient-to-r from-[#0B0B0C] via-[#0B0B0C]/85 to-transparent" />

      <div class="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-12">
        <div class="lg:col-span-6 space-y-5">
          <p class="text-xs font-semibold uppercase tracking-[3.5px] text-[#E04F3E]">
            Plan Your Escape
          </p>
          <h2 class="font-['Cinzel'] text-3xl sm:text-5xl font-bold uppercase leading-tight text-white">
            Ready For Your Adventure?
          </h2>
          <p class="max-w-xl text-sm sm:text-base leading-relaxed text-neutral-300">
            Plan your escape to Samlot and enjoy nature, food, relaxation and unforgettable experiences.
          </p>

          <div class="pt-3">
            <NuxtLink
              to="/booking"
              class="inline-flex items-center gap-3 border border-[#D4AF37] bg-[#1D3527] px-8 py-4 text-xs font-semibold uppercase tracking-[2.5px] text-[#D4AF37] transition hover:bg-[#D4AF37] hover:text-[#0B0B0C]"
            >
              <span>Book Your Stay</span>
              <span>→</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Secondary Thumbnail Preview Cards -->
        <div class="grid grid-cols-2 gap-4 lg:col-span-6">
          <div
            v-for="thumb in experiences.slice(0, 2)"
            :key="thumb.title"
            class="relative aspect-[4/3] overflow-hidden border border-white/15 bg-neutral-900"
          >
            <img
              :src="thumb.image"
              :alt="thumb.title"
              class="h-full w-full object-cover"
            >
            <div class="absolute inset-0 bg-black/30 flex items-end p-4">
              <span class="font-['Cinzel'] text-sm font-semibold text-white">
                {{ thumb.title }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>