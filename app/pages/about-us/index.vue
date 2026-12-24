<script setup lang="ts">
useHead({ title: 'About – Samlot Diamond Resort' })

// Replace these paths with your own photos in /public/picture
const gallery = [
  { src: '/picture/1.jpg', alt: 'Resort villa surrounded by forest' },
  { src: '/picture/3.jpg', alt: 'Mountain view from the terrace' },
  { src: '/picture/4.jpg', alt: 'Dining area at sunset' },
]

const highlights = [
  { title: 'Forest and mountain views', text: 'Every room faces the hills of Samlot, so you wake up to the view you came for.' },
  { title: 'Rooms built with local materials', text: 'Timber, stone and woven details made by craftspeople from Battambang.' },
  { title: 'Slow, quiet days', text: 'Walks, a long breakfast, an afternoon by the pool. We keep the schedule open.' },
  { title: 'Hosts who know the area', text: 'Our team can plan treks, village visits and trips to nearby landmarks for you.' },
]

const facts = [
  { value: '24', label: 'Private rooms and villas' },
  { value: '8 AM–8 PM', label: 'Reservation desk, every day' },
  { value: '45 min', label: 'Drive from Battambang city' },
]
const { msg, translated } = useResortLanguage()
</script>

<template>
  <div class="bg-resort-surface text-black  ">
    <!-- Hero -->
    <section class="relative h-[60vh] min-h-[420px] w-full overflow-hidden">
      <img
        src="/picture/43.jpg"
        alt="Samlot Diamond Resort among forest and mountains"
        class="hero-image fade absolute inset-0 h-full w-full object-cover"
      />
      <div class="absolute inset-0 bg-black/45" />
      <div class="relative flex h-full flex-col items-center justify-center px-4 text-center text-white">
        <h1 class="font-serif text-4xl md:text-6xl">{{ msg('AboutSamlotDiamondResort') }}</h1>
        <p class="mt-3 max-w-xl text-white/80">{{ msg('AQuietPlaceToStaySetBetweenTheForestAn') }}</p>
      </div>
    </section>

    <!-- Story -->
    <section class="mx-auto grid max-w-5xl gap-10 px-5 py-16 md:grid-cols-2 md:gap-16 md:py-24">
      <h2 class="font-serif text-3xl leading-tight md:text-4xl">
        {{ msg('WeBuiltTheResortTo') }}
        <em class="block">{{ msg('keepTheViewTheWayItIs') }}</em>
      </h2>
      <div class="space-y-4 text-resort-muted dark:text-neutral-400">
        <p>{{ msg('AboutLocation') }}</p>
        <p>{{ msg('AboutBuildings') }}</p>
        <p>{{ msg('AboutVisits') }}</p>
      </div>
    </section>

    <!-- Facts -->
    <section class="border-y border-resort-line dark:border-neutral-800">
      <dl class="mx-auto grid max-w-5xl gap-8 px-5 py-10 text-center sm:grid-cols-3">
        <div v-for="f in facts" :key="f.label">
          <dd class="font-serif text-4xl text-[#a8895b]">{{ f.value }}</dd>
          <dt class="mt-1 text-sm text-resort-muted">{{ translated(f.label) }}</dt>
        </div>
      </dl>
    </section>

    <!-- Highlights -->
    <section class="mx-auto max-w-5xl px-5 py-16 md:py-24">
      <h2 class="font-serif text-3xl md:text-4xl">{{ msg('WhatToExpectWhenYouStay') }}</h2>
      <div class="mt-10 grid gap-x-12 gap-y-10 sm:grid-cols-2">
        <div v-for="h in highlights" :key="h.title" class="border-l-2 border-[#a8895b] pl-5">
          <h3 class="text-lg font-medium">{{ translated(h.title) }}</h3>
          <p class="mt-1 text-resort-muted dark:text-neutral-400">{{ translated(h.text) }}</p>
        </div>
      </div>
    </section>

    <!-- Gallery -->
    <section class="mx-auto max-w-5xl px-5 pb-16 md:pb-24">
      <div class="grid gap-3 md:grid-cols-3">
        <img
          v-for="(g, i) in gallery"
          :key="g.src"
          :src="g.src"
          :alt="g.alt"
          loading="lazy"
          :class="['h-64 w-full rounded object-cover md:h-80', i === 1 ? 'md:mt-8' : '']"
        />
      </div>
    </section>

    <!-- CTA -->
    <section class="bg-slate-100 px-5 py-16 text-center text-black">
      <h2 class="font-serif text-3xl md:text-4xl">{{ msg('ReadyToPlanYourStay') }}</h2>
      <p class="mx-auto mt-3 max-w-md text-black">{{ msg('TellUsYourDatesAndWeWillReplyWithAvail') }}</p>
      <NuxtLink
        to="/contact"
        class="mt-8 inline-block rounded-full bg-resort-surface px-8 py-3.5 text-sm font-medium text-resort-ink transition-opacity hover:opacity-90"
      >
        {{ msg('ContactUs') }}
      </NuxtLink>
    </section>
  </div>
</template>