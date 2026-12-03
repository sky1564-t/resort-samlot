<script setup lang="ts">
useHead({
  title: 'Special Offers | Samlot Diamond Resort'
})

interface SpecialOffer {
  id: number
  title: string
  badge: string
  description: string
  discount_text: string
  valid_until: string | null
  image: string
  is_active: boolean
}

const { getOffers, getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-offers', async () => {
  try {
    return await getHeroByPage('offers')
  } catch {
    return null
  }
})

const { data: offers, pending } = await useAsyncData<SpecialOffer[]>(
  'public-offers',
  async () => {
    const res: any = await getOffers()
    return Array.isArray(res) ? res : (res?.results || [])
  },
  { default: () => [] }
)

const featuredOffer = computed(() => offers.value[0] ?? null)

const scrollToOffers = () => {
  document.getElementById('offers-list')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <div class="min-h-screen bg-[#FAF9F6] pt-28 md:pt-32 pb-20 font-['Inter',sans-serif] text-neutral-900">
    <!-- Split Editorial Hero -->
    <section class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-4 pb-12 md:pb-16">
      <div class="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <!-- Left Visual Card with Floating Discount Ticket -->
        <div class="relative mx-auto w-full max-w-md lg:max-w-none">
          <div class="relative overflow-hidden rounded-[2rem] bg-white p-3 shadow-[0_24px_60px_-20px_rgba(23,54,45,0.2)] border border-neutral-200/70">
            <div class="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-neutral-100">
              <img
                :src="hero?.background_image || featuredOffer?.image || '/picture/38.jpg'"
                :alt="hero?.title || 'Special Offers'"
                class="h-full w-full object-cover"
              >
              <div class="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
            </div>
          </div>

          <!-- Floating Gold Discount Badge -->
          <div class="absolute -top-4 -right-2 sm:-right-4 rotate-6 rounded-2xl bg-[#D4AF37] px-5 py-3 text-center text-[#17362D] shadow-xl border-2 border-white">
            <p class="text-[10px] font-bold uppercase tracking-widest opacity-80">
              Direct Privilege
            </p>
            <p class="font-['Cinzel'] text-xl sm:text-2xl font-bold leading-tight">
              {{ featuredOffer?.discount_text || 'Up to 25% OFF' }}
            </p>
          </div>
        </div>

        <!-- Right Copy & CTA -->
        <div>
          <p class="mb-3 font-['Cinzel'] text-xs sm:text-sm uppercase tracking-[0.28em] text-[#C8A45D]">
            {{ hero?.eyebrow || 'Exclusive Packages' }}
          </p>

          <h1 class="font-['Cinzel'] text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.1] text-neutral-900">
            {{ hero?.title || 'Elevate Your Mountain Stay' }}
          </h1>

          <p class="mt-5 max-w-lg text-sm sm:text-base leading-relaxed text-neutral-600">
            {{ hero?.description || 'Enjoy curated seasonal packages, complimentary farm-to-table privileges, and exclusive direct-booking savings at Samlot Diamond Resort.' }}
          </p>

          <div class="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              @click="scrollToOffers"
              class="inline-flex items-center gap-2 rounded-xl bg-[#17362D] px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#1f473b] cursor-pointer"
            >
              <span>Explore Offers</span>
              <span>→</span>
            </button>

            <NuxtLink
              to="/booking"
              class="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-7 py-3.5 text-sm font-semibold text-neutral-800 transition hover:border-[#17362D] hover:text-[#17362D]"
            >
              Book Direct
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- 3-Card Trust & Stats Row -->
      <div class="mt-14 grid gap-5 md:grid-cols-3">
        <!-- Card 1: Rating -->
        <div class="rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-[0_10px_30px_-12px_rgba(23,54,45,0.08)]">
          <div class="flex items-center gap-2">
            <div class="flex text-[#D4AF37] text-base tracking-tight">
              <span>★★★★★</span>
            </div>
            <span class="text-sm font-bold text-neutral-900">4.9</span>
          </div>
          <p class="mt-3 text-sm leading-relaxed text-neutral-600">
            “Amazing mountain sanctuary and exclusive direct-booking packages!”
          </p>
        </div>

        <!-- Card 2: Special Offers Highlight -->
        <div class="flex items-center gap-4 rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-[0_10px_30px_-12px_rgba(23,54,45,0.08)]">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#17362D] text-[#D4AF37]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-6 w-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 12v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8m16 0H4m16 0V8a2 2 0 00-2-2h-3.5M4 12V8a2 2 0 012-2h3.5m0 0a2.5 2.5 0 115 0m-5 0h5" />
            </svg>
          </div>
          <div>
            <h2 class="font-['Cinzel'] text-base font-semibold text-neutral-900">
              Special Offers
            </h2>
            <p class="mt-1 text-xs leading-relaxed text-neutral-500">
              Direct access to seasonal resort &amp; dining promotions
            </p>
          </div>
        </div>

        <!-- Card 3: Split Metrics -->
        <div class="grid grid-cols-2 divide-x divide-neutral-200/80 rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-[0_10px_30px_-12px_rgba(23,54,45,0.08)]">
          <div class="pr-4">
            <p class="font-['Cinzel'] text-2xl sm:text-3xl font-bold text-[#17362D]">
              {{ offers.length || '4+' }}
            </p>
            <p class="mt-1 text-xs text-neutral-500">Active Packages</p>
          </div>
          <div class="pl-5">
            <p class="font-['Cinzel'] text-2xl sm:text-3xl font-bold text-[#C8A45D]">
              25%
            </p>
            <p class="mt-1 text-xs text-neutral-500">Direct Savings</p>
          </div>
        </div>
      </div>
    </section>

    <!-- Offers List -->
    <section id="offers-list" class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pt-6 md:pt-10 scroll-mt-24">
      <div class="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="mb-1.5 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
            Seasonal Privileges
          </p>
          <h2 class="font-['Cinzel'] text-3xl sm:text-4xl font-medium text-neutral-900">
            Current Packages
          </h2>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="pending" class="grid gap-8 md:grid-cols-2">
        <div v-for="n in 4" :key="n" class="h-96 animate-pulse rounded-3xl bg-neutral-200" />
      </div>

      <!-- Offers Grid -->
      <div v-else-if="offers.length" class="grid gap-8 md:grid-cols-2">
        <article
          v-for="offer in offers"
          :key="offer.id"
          class="group flex flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-[0_12px_35px_-12px_rgba(23,54,45,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div class="relative h-64 w-full overflow-hidden bg-neutral-100">
            <img
              :src="offer.image"
              :alt="offer.title"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            >
            <span
              v-if="offer.badge"
              class="absolute left-5 top-5 rounded-full bg-[#17362D] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]"
            >
              {{ offer.badge }}
            </span>
            <span
              v-if="offer.discount_text"
              class="absolute bottom-4 right-4 rounded-xl bg-[#D4AF37] px-4 py-2 text-sm font-bold text-[#17362D] shadow-md"
            >
              {{ offer.discount_text }}
            </span>
          </div>

          <div class="flex flex-1 flex-col p-7 sm:p-8">
            <h3 class="font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
              {{ offer.title }}
            </h3>

            <p class="mt-3 flex-1 text-sm leading-relaxed text-neutral-600">
              {{ offer.description }}
            </p>

            <div class="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-neutral-100 pt-5">
              <p v-if="offer.valid_until" class="text-xs font-medium text-neutral-500">
                Valid until: <span class="font-semibold text-neutral-800">{{ offer.valid_until }}</span>
              </p>
              <NuxtLink
                to="/booking"
                class="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-[#1f473b]"
              >
                <span>Claim Offer</span>
                <span>→</span>
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="rounded-3xl border border-neutral-200/80 bg-white py-16 text-center text-sm text-neutral-500">
        New seasonal offers will be announced soon.
      </div>
    </section>
  </div>
</template>