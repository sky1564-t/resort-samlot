<script setup lang="ts">
useHead({
  title: 'Ankhusa Restaurant | Samlot Diamond Resort'
})

interface RestaurantItem {
  id: number
  name: string
  category: 'breakfast' | 'khmer' | 'western' | 'drinks' | 'dessert'
  description: string
  price: number | string
  image: string | null
  is_featured: boolean
  is_active: boolean
}

const { getRestaurantItems, getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-restaurant', async () => {
  try {
    return await getHeroByPage('restaurant')
  } catch {
    return null
  }
})

const { data: items, pending } = await useAsyncData<RestaurantItem[]>(
  'public-restaurant-items',
  async () => {
    const res: any = await getRestaurantItems()
    return Array.isArray(res) ? res : (res?.results || [])
  },
  { default: () => [] }
)

const activeCategory = ref('all')

const categories = [
  { key: 'all', label: 'All Menu' },
  { key: 'breakfast', label: 'Breakfast' },
  { key: 'khmer', label: 'Khmer Cuisine' },
  { key: 'western', label: 'Western' },
  { key: 'drinks', label: 'Drinks & Coffee' },
  { key: 'dessert', label: 'Dessert' }
]

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter(item => item.category === activeCategory.value)
})

const chefSpecials = computed(() => {
  const featured = items.value.filter(item => item.is_featured)
  return (featured.length ? featured : items.value).slice(0, 4)
})

const highlights = [
  {
    title: 'Fresh Ingredients',
    desc: 'Harvested daily from our Samlot mountain farm and orchards.'
  },
  {
    title: 'Expert Chefs',
    desc: 'Authentic Khmer recipes paired with international comfort.'
  },
  {
    title: 'Mountain Ambience',
    desc: 'Open-air dining overlooking mist-covered valleys and gardens.'
  },
  {
    title: 'Warm Hospitality',
    desc: 'Attentive, heartfelt service for every meal and celebration.'
  }
]

const scrollToMenu = () => {
  document.getElementById('full-menu')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <div class="min-h-screen bg-[#FAF9F6] pt-28 md:pt-32 pb-20 font-['Inter',sans-serif] text-neutral-900">
    <!-- Split Editorial Hero -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-4 pb-12 md:pb-16">
      <div class="grid items-center gap-10 lg:grid-cols-2 lg:gap-14">
        <!-- Left Copy -->
        <div>
          <p class="mb-3 font-['Cinzel'] text-xs sm:text-sm uppercase tracking-[0.25em] text-[#C8A45D]">
            {{ hero?.eyebrow || 'Welcome to Ankhusa Restaurant' }}
          </p>

          <h1 class="font-['Cinzel'] text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.12] text-neutral-900">
            {{ hero?.title || 'Food that delights,' }}
            <span class="block text-[#17362D]">Moments that stay.</span>
          </h1>

          <p class="mt-5 max-w-lg text-sm sm:text-base leading-relaxed text-neutral-600">
            {{ hero?.description || 'Fresh organic ingredients harvested daily from our Samlot mountain farm, crafted into authentic Khmer and international dishes.' }}
          </p>

          <div class="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              @click="scrollToMenu"
              class="rounded-full bg-[#17362D] px-7 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white shadow-md transition hover:bg-[#1f473b] cursor-pointer"
            >
              Explore Menu
            </button>

            <NuxtLink
              to="/contact"
              class="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-7 py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-neutral-800 transition hover:border-[#17362D] hover:text-[#17362D]"
            >
              <span>Book a Table</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Right Hero Dish Visual -->
        <div class="relative">
          <div class="overflow-hidden rounded-[2rem] bg-neutral-200 shadow-[0_24px_60px_-20px_rgba(23,54,45,0.28)] aspect-[4/3]">
            <img
              :src="hero?.background_image || '/picture/f1.jpg'"
              :alt="hero?.title || 'Ankhusa Restaurant Signature Dish'"
              class="h-full w-full object-cover"
            >
          </div>
        </div>
      </div>
    </section>

    <!-- Forest Green Feature Strip -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid gap-6 rounded-3xl bg-[#17362D] px-6 py-7 text-white shadow-lg sm:grid-cols-2 lg:grid-cols-4 lg:px-10 lg:py-8">
        <div
          v-for="item in highlights"
          :key="item.title"
          class="flex items-start gap-3.5"
        >
          <span class="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#D4AF37]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <div>
            <h2 class="font-['Cinzel'] text-sm font-medium tracking-wide text-white">
              {{ item.title }}
            </h2>
            <p class="mt-1 text-xs leading-relaxed text-white/75">
              {{ item.desc }}
            </p>
          </div>
        </div>
      </div>
    </section>

    <!-- About Ankhusa Section -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div class="grid items-center gap-12 lg:grid-cols-2 lg:gap-16">
        <!-- Overlapping Dual Photos -->
        <div class="relative pb-10 sm:pb-12">
          <div class="overflow-hidden rounded-3xl bg-neutral-200 shadow-lg w-[88%] aspect-[4/3]">
            <img
              src="/picture/f8.jpg"
              alt="Ankhusa Restaurant Dining Area"
              class="h-full w-full object-cover"
            >
          </div>

          <div class="absolute bottom-0 right-0 w-[48%] overflow-hidden rounded-2xl border-4 border-[#FAF9F6] bg-neutral-200 shadow-xl aspect-[4/3]">
            <img
              src="/picture/f1.jpg"
              alt="Fresh Mountain Cuisine"
              class="h-full w-full object-cover"
            >
          </div>
        </div>

        <!-- Story & Stats -->
        <div>
          <p class="mb-2.5 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
            About Ankhusa
          </p>
          <h2 class="font-['Cinzel'] text-3xl sm:text-4xl font-medium leading-tight text-neutral-900">
            Farm-to-Table Stories<br>in the Heart of Samlot
          </h2>
          <p class="mt-4 text-sm sm:text-base leading-relaxed text-neutral-600">
            At Ankhusa Restaurant, great food brings people together. Every morning our kitchen gathers seasonal herbs, golden milk fruit, and fresh produce from Samlot to create memorable mountain dining experiences.
          </p>

          <!-- Stats Row -->
          <div class="mt-8 grid grid-cols-3 gap-4 border-y border-neutral-200/80 py-5">
            <div>
              <p class="font-['Cinzel'] text-2xl sm:text-3xl font-semibold text-[#17362D]">100%</p>
              <p class="mt-1 text-xs text-neutral-500">Fresh Local Farm</p>
            </div>
            <div>
              <p class="font-['Cinzel'] text-2xl sm:text-3xl font-semibold text-[#17362D]">40+</p>
              <p class="mt-1 text-xs text-neutral-500">Signature Dishes</p>
            </div>
            <div>
              <p class="font-['Cinzel'] text-2xl sm:text-3xl font-semibold text-[#17362D]">4.9</p>
              <p class="mt-1 text-xs text-neutral-500">Guest Rating</p>
            </div>
          </div>

          <NuxtLink
            to="/contact"
            class="mt-8 inline-flex rounded-full bg-[#17362D] px-7 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-white transition hover:bg-[#1f473b]"
          >
            Reserve Your Table
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Chef's Specials Row -->
    <section v-if="chefSpecials.length" class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-16 md:pb-20">
      <div class="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="mb-1.5 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
            Our Menu Highlights
          </p>
          <h2 class="font-['Cinzel'] text-3xl sm:text-4xl font-medium text-neutral-900">
            Chef's Specials
          </h2>
        </div>

        <button
          type="button"
          @click="scrollToMenu"
          class="text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:text-[#C8A45D] cursor-pointer"
        >
          View Full Menu →
        </button>
      </div>

      <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="item in chefSpecials"
          :key="`special-${item.id}`"
          class="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-12px_rgba(23,54,45,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-lg"
        >
          <div class="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
            <img
              :src="item.image || '/picture/f1.jpg'"
              :alt="item.name"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            >
          </div>

          <div class="flex flex-1 flex-col justify-between p-5">
            <div>
              <h3 class="font-['Cinzel'] text-base font-semibold text-neutral-900">
                {{ item.name }}
              </h3>
              <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                {{ item.description || 'Prepared fresh daily at Ankhusa Restaurant.' }}
              </p>
            </div>

            <div class="mt-4 flex items-center justify-between pt-2">
              <span class="text-base font-bold text-[#C8A45D]">
                ${{ Number(item.price).toFixed(2) }}
              </span>
              <NuxtLink
                to="/contact"
                aria-label="Reserve dish"
                class="flex h-8 w-8 items-center justify-center rounded-full bg-[#17362D] text-sm font-semibold text-white transition hover:bg-[#1f473b]"
              >
                +
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- Full Interactive Menu -->
    <section id="full-menu" class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 scroll-mt-24">
      <div class="mb-10 text-center">
        <p class="mb-2 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
          Seasonal Selection
        </p>
        <h2 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium text-[#17362D]">
          Our Menu
        </h2>
        <p class="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
          Prepared fresh daily with mountain herbs, seasonal produce, and authentic local flavors.
        </p>

        <!-- Category Tabs -->
        <div class="mt-8 flex flex-wrap justify-center gap-2.5">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            @click="activeCategory = cat.key"
            :class="[
              'rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition cursor-pointer',
              activeCategory === cat.key
                ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                : 'border border-neutral-300 bg-white text-neutral-700 hover:border-[#17362D] hover:text-[#17362D]'
            ]"
          >
            {{ cat.label }}
          </button>
        </div>
      </div>

      <!-- Loading Skeleton -->
      <div v-if="pending" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 6" :key="n" class="h-80 animate-pulse rounded-2xl bg-neutral-200" />
      </div>

      <!-- Filtered Menu Grid -->
      <div v-else-if="filteredItems.length" class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="item in filteredItems"
          :key="item.id"
          class="group flex flex-col overflow-hidden rounded-2xl bg-white shadow-[0_10px_30px_-12px_rgba(23,54,45,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-lg"
        >
          <div class="relative h-56 w-full overflow-hidden bg-neutral-100">
            <img
              :src="item.image || '/picture/f1.jpg'"
              :alt="item.name"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            >
            <span
              v-if="item.is_featured"
              class="absolute left-4 top-4 rounded-full bg-[#D4AF37] px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-[#17362D]"
            >
              Chef's Special
            </span>
          </div>

          <div class="flex flex-1 flex-col p-6">
            <div class="mb-2 flex items-start justify-between gap-3">
              <h3 class="font-['Cinzel'] text-lg font-semibold text-neutral-900">
                {{ item.name }}
              </h3>
              <span class="shrink-0 text-base font-bold text-[#17362D]">
                ${{ Number(item.price).toFixed(2) }}
              </span>
            </div>

            <p class="flex-1 text-sm leading-relaxed text-neutral-600">
              {{ item.description || 'Prepared fresh daily at Ankhusa Restaurant.' }}
            </p>
          </div>
        </article>
      </div>

      <p v-else class="py-12 text-center text-sm text-neutral-500">
        No menu items available in this category yet.
      </p>
    </section>

    <!-- Reserve a Table Banner -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-6">
      <div class="rounded-3xl bg-[#17362D] px-6 py-14 text-center text-white shadow-xl sm:px-12">
        <p class="font-['Cinzel'] text-xs uppercase tracking-[0.3em] text-[#D4AF37]">
          Private &amp; Group Dining
        </p>
        <h2 class="mt-2 font-['Cinzel'] text-3xl sm:text-4xl font-medium">
          Reserve a Table
        </h2>
        <p class="mx-auto mt-3 max-w-xl text-sm text-white/75 sm:text-base">
          Planning a sunset mountain dinner or family gathering? Contact our team to reserve your table at Ankhusa.
        </p>
        <NuxtLink
          to="/contact"
          class="mt-7 inline-flex rounded-full bg-[#D4AF37] px-8 py-3.5 text-sm font-semibold text-[#17362D] transition hover:bg-[#c89c2b]"
        >
          Book a Table
        </NuxtLink>
      </div>
    </section>
  </div>
</template>