<!-- app/components/home/ResortView.vue -->
<script setup lang="ts">
import { ref } from 'vue'

const isNight = ref(false)

const images = {
  day: {
    collage1: '/picture/31.jpg',
    collage2: '/picture/18.jpg',
    collage3: '/picture/19.jpg',
    bottom1: '/picture/21.jpg',
    bottom2: '/picture/22.jpg',
  },
  night: {
    collage1: '/picture/11.jpg',
    collage2: '/picture/12.jpg',
    collage3: '/picture/13.jpg',
    bottom1: '/picture/14.jpg',
    bottom2: '/picture/35.jpg',
  },
}
</script>

<template>
  <section
    :class="isNight ? 'bg-[#121413] text-gray-100' : 'bg-[#f9f8f6] text-gray-900'"
    class="relative w-full pb-24 md:pb-32 transition-colors duration-1000 font-['Inter',sans-serif]"
  >
    <!-- Day / Night Toggle -->
    <div
      class="flex justify-end px-4 sm:px-6 lg:px-8 pt-6 md:pt-8"
    >
      <div
        class="z-30 flex items-center gap-3 rounded-full border border-gray-500/30 bg-white/10 px-4 py-2 backdrop-blur-md"
      >
        <span
          class="text-xs font-semibold uppercase tracking-widest"
          :class="isNight ? 'text-gray-400' : 'text-gray-900'"
        >
          Day
        </span>

        <button
          type="button"
          aria-label="Toggle Day and Night view"
          class="relative h-6 w-12 cursor-pointer rounded-full transition-colors duration-500"
          :class="isNight ? 'bg-[#17362D]' : 'bg-gray-300'"
          @click="isNight = !isNight"
        >
          <span
            class="absolute top-1 h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-500"
            :class="isNight ? 'left-7' : 'left-1'"
          />
        </button>

        <span
          class="text-xs font-semibold uppercase tracking-widest"
          :class="isNight ? 'text-white' : 'text-gray-500'"
        >
          Night
        </span>
      </div>
    </div>

    <!-- Top Editorial & Collage -->
    <div class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 md:pt-16">
      <div class="max-w-2xl md:pr-12">
        <h2 class="mb-5 md:mb-6 font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl leading-tight">
          We understood slow living, before it became a trend.
        </h2>

        <p class="text-sm sm:text-base leading-relaxed opacity-75">
          Everything tastes better, smells distinctly, and draws more
          attention here. In the mountains, we live slowly and don't
          look back.
        </p>
      </div>

      <div class="relative ml-auto mt-10 md:-mt-8 md:w-3/4">
        <div class="grid grid-cols-3 items-end gap-2 sm:gap-3 md:gap-4">
          <div class="relative aspect-[3/4] overflow-hidden rounded-xl">
            <img
              :src="images.day.collage1"
              alt="Samlot day view 1"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-0' : 'opacity-100'"
            >
            <img
              :src="images.night.collage1"
              alt="Samlot night view 1"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-100' : 'opacity-0'"
            >
          </div>

          <div class="relative mb-6 sm:mb-8 aspect-[3/4] overflow-hidden rounded-xl">
            <img
              :src="images.day.collage2"
              alt="Samlot day view 2"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-0' : 'opacity-100'"
            >
            <img
              :src="images.night.collage2"
              alt="Samlot night view 2"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-100' : 'opacity-0'"
            >
          </div>

          <div class="relative aspect-[4/3] overflow-hidden rounded-xl">
            <img
              :src="images.day.collage3"
              alt="Samlot day view 3"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-0' : 'opacity-100'"
            >
            <img
              :src="images.night.collage3"
              alt="Samlot night view 3"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-100' : 'opacity-0'"
            >
          </div>
        </div>
      </div>
    </div>

    <!-- Bottom Sanctuary Story -->
    <div class="mx-auto mt-24 sm:mt-32 md:mt-44 max-w-7xl px-4 sm:px-6 lg:px-8">
      <h2 class="mx-auto mb-14 md:mb-20 max-w-4xl text-center font-['Cinzel'] text-2xl sm:text-3xl md:text-4xl leading-tight">
        One day we wanted to create a place in the mountains where
        you can feel this climate on your own skin.
      </h2>

      <div class="grid items-center gap-10 md:grid-cols-2 lg:gap-20">
        <div class="grid grid-cols-2 gap-3 sm:gap-4">
          <div class="relative aspect-[3/5] overflow-hidden rounded-xl">
            <img
              :src="images.day.bottom1"
              alt="Mountain stay day"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-0' : 'opacity-100'"
            >
            <img
              :src="images.night.bottom1"
              alt="Mountain stay night"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-100' : 'opacity-0'"
            >
          </div>

          <div class="relative mt-10 sm:mt-12 aspect-[4/5] overflow-hidden rounded-xl">
            <img
              :src="images.day.bottom2"
              alt="Cabin detail day"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-0' : 'opacity-100'"
            >
            <img
              :src="images.night.bottom2"
              alt="Cabin detail night"
              class="absolute inset-0 h-full w-full object-cover transition-opacity duration-1000"
              :class="isNight ? 'opacity-100' : 'opacity-0'"
            >
          </div>
        </div>

        <div class="max-w-lg">
          <p class="mb-8 md:mb-10 text-sm sm:text-base leading-relaxed opacity-75">
            We invite you to our secluded resort. Every moment is designed
            to connect you deeply with nature.
          </p>

          <NuxtLink
            to="/rooms"
            class="inline-block rounded-full border px-7 sm:px-8 py-3 text-xs font-bold uppercase tracking-widest transition"
            :class="
              isNight
                ? 'border-gray-500 text-gray-200 hover:bg-white hover:text-black'
                : 'border-gray-800 text-gray-900 hover:bg-gray-900 hover:text-white'
            "
          >
            See Cabin Details
          </NuxtLink>
        </div>
      </div>
    </div>
  </section>
</template>