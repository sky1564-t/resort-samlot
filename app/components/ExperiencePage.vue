<!-- app/pages/experiences/index.vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { ref, computed } from 'vue'
import type { Experience } from '~/types/experience'

useHead({
  title: 'Samlot Guide | Samlot Diamond Resort'
})

const { getExperiences, getHeroByPage } = useApi()

const defaultExperiences: Pick<Experience, 'title' | 'image' | 'description' | 'image_variants'>[] = [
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

const heroSlides = computed(() => experiences.value.slice(0, 6))

const activeHeroImage = computed(() => {
  const slideImage = heroSlides.value[activeSlide.value]?.image
  if (activeSlide.value === 0) {
    return hero.value?.background_image || slideImage || '/picture/h2.jpg'
  }
  return slideImage || hero.value?.background_image || '/picture/h2.jpg'
})

const activeHeroVariants = computed(() => {
  if (hero.value?.background_image === activeHeroImage.value) return hero.value?.image_variants
  return heroSlides.value[activeSlide.value]?.image_variants
})

const spotlightItems = computed(() => experiences.value.slice(0, 3))

const getOrdinalLabel = (index: number): string => {
  const n = index + 1
  if (n === 1) return '1st guide'
  if (n === 2) return '2nd guide'
  if (n === 3) return '3rd guide'
  return `${n}th guide`
}
</script>

<template>
  <div class="min-h-screen bg-[#0B1B20] font-['Inter',sans-serif] text-white">
    <!-- Full-Bleed Dark Editorial Hero -->
    <section class="relative flex min-h-[88vh] flex-col justify-between overflow-hidden">
      <ResponsiveImage
        :src="activeHeroImage"
        :variants="activeHeroVariants"
        sizes="100vw"
        alt="Samlot Guide"
        class="absolute inset-0 h-full w-full object-cover transition-all duration-700"
      />
      <div class="absolute inset-0 bg-gradient-to-b from-[#0B1B20]/70 via-black/45 to-[#0B1B20]" />

      <!-- Top Category Strip -->
      <div class="relative z-10 mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-4 px-6 pt-28 sm:pt-32">
        <div class="flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[3px] text-white">
          <span class="h-2.5 w-2.5 rounded-full bg-[#D4AF37]" />
          <span>{{ hero?.eyebrow || 'Samlot Guide' }}</span>
        </div>

        <div class="hidden sm:flex items-center gap-6 text-[11px] uppercase tracking-[2.5px] text-white/85">
          <span>Highlands</span>
          <span>Waterfalls</span>
          <span>Retreat</span>
        </div>
      </div>

      <!-- Centerpiece Title + Right Number Rail -->
      <div class="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-8 px-6 py-12 md:grid-cols-12">
        <div class="md:col-span-10">
          <p class="mb-3 font-['Cinzel'] text-xs uppercase tracking-[5px] text-[#D4AF37]">
            Samlot Diamond Resort
          </p>
          <h1 class="font-['Cinzel'] text-4xl font-bold uppercase leading-[1.05] tracking-wide text-white sm:text-6xl md:text-7xl lg:text-8xl">
            {{ hero?.title || 'Samlot Guide' }}
          </h1>
        </div>

        <!-- Numbered Index Rail (01, 02, 03...) -->
        <div class="flex items-center justify-start gap-3 md:col-span-2 md:flex-col md:items-end">
          <button
            v-for="(item, idx) in heroSlides"
            :key="item.title"
            type="button"
            @click="activeSlide = idx"
            :class="[
              'flex cursor-pointer items-center gap-2 transition-all',
              activeSlide === idx
                ? 'text-2xl font-bold text-white sm:text-3xl'
                : 'text-xs text-white/55 hover:text-white',
            ]"
          >
            <span>{{ String(idx + 1).padStart(2, '0') }}</span>
            <span v-if="activeSlide === idx" class="hidden h-[1px] w-6 bg-white md:inline-block" />
          </button>
        </div>
      </div>

      <!-- Bottom 3-Column Feature Strip + Progress Bar -->
      <div class="relative z-10 mx-auto w-full max-w-7xl px-6 pb-10">
        <div class="grid gap-6 border-t border-white/20 pt-6 sm:grid-cols-3">
          <div
            v-for="(spot, idx) in spotlightItems"
            :key="spot.title"
            @click="activeSlide = idx"
            class="group cursor-pointer"
          >
            <p class="text-[11px] font-semibold uppercase tracking-[2px] text-[#D4AF37] transition-colors group-hover:text-white">
              {{ spot.title }}
            </p>
            <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/85">
              {{ spot.description }}
            </p>
          </div>
        </div>

        <div class="mt-6 flex items-center justify-between gap-4">
          <a
            href="#samlot-guide"
            class="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[3px] text-white transition-colors hover:text-[#D4AF37]"
          >
            <span>Explore Guide</span>
            <span>&gt;&gt;</span>
          </a>
          <div class="h-[2px] max-w-xs flex-1 overflow-hidden bg-white/20">
            <div
              class="h-full bg-[#D4AF37] transition-all duration-500"
              :style="{ width: `${((activeSlide + 1) / Math.max(heroSlides.length, 1)) * 100}%` }"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- Ranked Portrait Recommendations Section -->
    <section id="samlot-guide" class="bg-[#0B1B20] py-20 sm:py-28">
      <div class="mx-auto max-w-7xl px-6">
        <div class="mb-14 text-center">
          <p class="text-xs uppercase tracking-[3px] text-white/80">
            {{ hero?.description || 'Your local guide to relaxing, exploring, and enjoying every moment in Samlot.' }}
          </p>
          <h2 class="mt-2 font-['Cinzel'] text-3xl font-semibold text-white sm:text-4xl md:text-5xl">
            Explore Samlot Guide
          </h2>
        </div>

        <div v-if="pending" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <div v-for="n in 6" :key="n" class="h-[420px] animate-pulse border border-white/15 bg-white/5" />
        </div>

        <div v-else class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          <article
            v-for="(item, index) in experiences"
            :key="item.title"
            class="group relative h-[430px] overflow-hidden border border-white/15 bg-[#10252B]"
          >
            <ResponsiveImage
              :src="item.image"
              :variants="item.image_variants"
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              :alt="item.title"
              class="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
            <div class="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-transparent" />

            <div class="absolute inset-x-0 bottom-0 p-6 text-center">
              <p class="text-xs font-semibold uppercase tracking-[2.5px] text-[#D4AF37]">
                {{ getOrdinalLabel(index) }}
              </p>
              <h3 class="mt-1 font-['Cinzel'] text-2xl font-semibold text-white">
                {{ item.title }}
              </h3>
              <p class="mt-2.5 line-clamp-2 text-xs leading-relaxed text-white/85 sm:text-sm">
                {{ item.description }}
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>

    <!-- Editorial Split CTA Section -->
    <section class="relative overflow-hidden border-t border-white/15 bg-[#10252B] py-20 sm:py-28">
      <img
        src="/picture/31.jpg"
        alt="Samlot Adventure"
        class="absolute inset-0 h-full w-full object-cover opacity-25"
      >
      <div class="absolute inset-0 bg-gradient-to-r from-[#0B1B20] via-[#0B1B20]/85 to-transparent" />

      <div class="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-6 lg:grid-cols-12">
        <div class="space-y-5 lg:col-span-6">
          <p class="text-xs font-semibold uppercase tracking-[3.5px] text-[#D4AF37]">
            Plan Your Escape
          </p>
          <h2 class="font-['Cinzel'] text-3xl font-bold uppercase leading-tight text-white sm:text-5xl">
            Ready For Your Samlot Escape?
          </h2>
          <p class="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
            Plan your escape to Samlot and enjoy nature, food, relaxation and unforgettable experiences.
          </p>

          <div class="pt-3">
            <NuxtLink
              to="/booking"
              class="inline-flex items-center gap-3 border border-[#D4AF37] bg-[#17362D] px-8 py-4 text-xs font-semibold uppercase tracking-[2.5px] text-white transition hover:bg-[#D4AF37] hover:text-[#0B1B20]"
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
            class="relative aspect-[4/3] overflow-hidden border border-white/15 bg-[#0B1B20]"
          >
            <ResponsiveImage
              :src="thumb.image"
              :variants="thumb.image_variants"
              sizes="160px"
              :alt="thumb.title"
              class="h-full w-full object-cover"
            />
            <div class="absolute inset-0 flex items-end bg-black/30 p-4">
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
