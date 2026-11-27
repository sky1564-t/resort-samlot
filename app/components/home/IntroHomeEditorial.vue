<script setup lang="ts">
import { ref, computed } from 'vue'

interface FeaturedSlide {
  title: string
  description: string
  image: string
  roomQuery: string
}

const slides: [FeaturedSlide, ...FeaturedSlide[]] = [
  {
    title: 'Suite twin forest view with public infinity pool',
    description:
      'Suite twin forest view with public infinity pool is featured with twin bedroom, daybed, bathroom with bathtub and balcony flow to the forest.',
    image: '/picture/2.jpg',
    roomQuery: 'Suite Twin Forest View',
  },
  {
    title: 'Mountain sanctuary suite overlooking Samlot hills',
    description:
      'Designed with natural textures and wide forest views, offering a calm retreat surrounded by fresh mountain air and quiet mornings.',
    image: '/picture/5.jpg',
    roomQuery: 'Mountain Sanctuary Suite',
  },
]

const activeSlideIndex = ref(0)
const currentSlide = computed(() => slides[activeSlideIndex.value] ?? slides[0])

const prevSlide = () => {
  activeSlideIndex.value = (activeSlideIndex.value - 1 + slides.length) % slides.length
}

const nextSlide = () => {
  activeSlideIndex.value = (activeSlideIndex.value + 1) % slides.length
}

const benefits = [
  'Stay at suite pool view or suite forest view in Samlot',
  'Floral welcome arrangement on the bed upon arrival',
  'Evening candle light and flower setting in the room',
  'Relaxing flower bath preparation in the bathtub',
  '1x 60 minutes massage for 2 persons',
  '1x dinner for 2 persons at Ankhusa Restaurant',
  '1x floating breakfast by the infinity pool',
  'Complimentary high-speed Wi-Fi throughout your stay',
  'Complimentary daily bottled mineral water',
]

const terms = [
  'Minimum 2 nights stay is required',
  'Rate is valid for 2 guests per room',
  'Advance reservation is required',
  'Nonrefundable with full payment in advance',
  'Cannot be combined with other existing packages or promotions',
]
</script>

<template>
  <section class="relative w-full bg-[#fcfcfc] overflow-hidden py-12 md:py-20 font-sans">
    <div class="absolute inset-0 z-0 opacity-[0.03] pointer-events-none flex items-center justify-center overflow-hidden">
      <svg viewBox="0 0 800 800" class="w-[150%] md:w-[80%] h-auto rotate-12">
        <path
          fill="currentColor"
          d="M399.5,123.3c-66.2-7.8-135.5,16.5-181.7,64.2c-56,57.7-65.5,148-35.3,222.1c29.1,71.7,95.5,126.8,171.1,146.4 c83.9,21.8,177.3,1.3,243.6-53.5c60.3-49.8,87.7-133,70.9-209.6c-17.7-80.4-86.2-143.6-165.7-160.7C468.9,124.9,433.8,127.3,399.5,123.3z M495.2,467.5c-48.4,41.9-122.9,51.8-181.3,21.6c-54.3-28.1-92.4-84.6-96-146.1c-3.2-56.1,25-110.1,70.3-142.1 c46.8-33,110.6-42.5,165.6-21.2c56.8,22.1,102.7,73.5,114.8,133.5C581.4,377.2,546.9,422.7,495.2,467.5z"
        />
      </svg>
    </div>

    <div class="relative z-10 w-full max-w-7xl mx-auto px-4 md:px-8">
      <div class="relative w-full h-[50vh] md:h-[70vh] min-h-[400px] mb-24 rounded-sm overflow-hidden group">
        <img
          :src="currentSlide.image"
          :alt="currentSlide.title"
          loading="lazy"
          decoding="async"
          class="absolute inset-0 w-full h-full object-cover"
        />

        <div class="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />

        <button
          type="button"
          aria-label="Previous featured suite"
          @click="prevSlide"
          class="absolute left-4 top-1/2 -translate-y-1/2 bg-white/20 backdrop-blur-sm p-3 rounded-full text-white hover:bg-white/40 transition opacity-0 group-hover:opacity-100 cursor-pointer"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        <button
          type="button"
          aria-label="Next featured suite"
          @click="nextSlide"
          class="absolute right-4 top-1/2 -translate-y-1/2 bg-white/20 backdrop-blur-sm p-3 rounded-full text-white hover:bg-white/40 transition opacity-0 group-hover:opacity-100 cursor-pointer"
        >
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5l7 7-7 7" />
          </svg>
        </button>

        <div class="absolute bottom-8 left-8 md:bottom-12 md:left-12 max-w-xl pr-4">
          <h2 class="text-2xl md:text-3xl font-medium text-white mb-2 drop-shadow-md">
            {{ currentSlide.title }}
          </h2>
          <p class="text-gray-200 text-xs md:text-sm mb-5 line-clamp-2 drop-shadow leading-relaxed">
            {{ currentSlide.description }}
          </p>
          <NuxtLink
            :to="{ path: '/booking', query: { room: currentSlide.roomQuery } }"
            class="inline-block px-6 py-2 border border-white/60 text-white text-sm rounded-full hover:bg-white hover:text-black transition duration-300"
          >
            Book now
          </NuxtLink>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-20 items-center mb-32">
        <div class="h-[400px] md:h-[600px] rounded-sm overflow-hidden shadow-xl">
          <img
            src="/picture/5.jpg"
            alt="Samlot Diamond Resort Suite Interior"
            loading="lazy"
            decoding="async"
            class="w-full h-full object-cover hover:scale-105 transition duration-700"
          />
        </div>

        <div class="flex flex-col justify-center px-4 md:px-0">
          <h4 class="text-xs font-bold tracking-widest uppercase text-gray-400 mb-5">
            Benefit Stay:
          </h4>
          <ul class="text-sm text-gray-600 space-y-2 mb-10 list-disc list-inside leading-relaxed">
            <li v-for="benefit in benefits" :key="benefit">
              {{ benefit }}
            </li>
          </ul>

          <h4 class="text-xs font-bold tracking-widest uppercase text-gray-400 mb-5">
            Term and Conditions:
          </h4>
          <ul class="text-sm text-gray-600 space-y-2 list-disc list-inside leading-relaxed">
            <li v-for="term in terms" :key="term">
              {{ term }}
            </li>
          </ul>
        </div>
      </div>

      <div class="w-full max-w-5xl mx-auto">
        <div class="text-center mb-16 md:mb-24">
          <h3 class="text-2xl md:text-3xl text-gray-800 font-medium tracking-wide">
            Special offers
          </h3>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center mb-20 md:mb-32">
          <div class="text-center md:text-right order-2 md:order-1 flex flex-col items-center md:items-end px-4 md:px-0">
            <h4 class="text-lg md:text-xl font-medium text-gray-800 mb-4">
              Romantic decoration
            </h4>
            <p class="text-xs md:text-sm text-gray-500 leading-relaxed mb-6 max-w-sm">
              Surprise your partner at Samlot Diamond Resort with thoughtful room and poolside floral styling for a memorable mountain escape and intimate celebration.
            </p>
            <NuxtLink
              to="/offers"
              class="px-8 py-2 border border-gray-300 rounded-full text-xs text-gray-600 hover:bg-gray-100 transition duration-300"
            >
              Detail
            </NuxtLink>
          </div>
          <div class="h-[250px] md:h-[350px] rounded-sm overflow-hidden shadow-lg order-1 md:order-2">
            <img
              src="/picture/4.jpg"
              alt="Romantic Decoration at Samlot Diamond Resort"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover"
            />
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-16 items-center">
          <div class="h-[250px] md:h-[350px] rounded-sm overflow-hidden shadow-lg">
            <img
              src="/picture/3.jpg"
              alt="Royal Villa at Samlot Diamond Resort"
              loading="lazy"
              decoding="async"
              class="w-full h-full object-cover"
            />
          </div>
          <div class="text-center md:text-left flex flex-col items-center md:items-start px-4 md:px-0">
            <h4 class="text-lg md:text-xl font-medium text-gray-800 mb-4">
              Royal one bedroom villa with private infinity pool
            </h4>
            <p class="text-xs md:text-sm text-gray-500 leading-relaxed mb-6 max-w-sm">
              Royal one bedroom villa with private infinity pool is complemented with spacious living comfort, ensuite bath, and peaceful mountain views ideal for couples seeking privacy.
            </p>
            <NuxtLink
              to="/offers"
              class="px-8 py-2 border border-gray-300 rounded-full text-xs text-gray-600 hover:bg-gray-100 transition duration-300"
            >
              Detail
            </NuxtLink>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>