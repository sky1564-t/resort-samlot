<!-- app/pages/restaurant.vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

useHead({
  title: 'Dining & Orchard | Samlot Diamond Resort'
})

type MenuCategory =
  | 'dining_set'
  | 'orchard_harvest'
  | 'orchard_retail'
  | 'celebration_addon'
  | 'beverage'

interface RestaurantItem {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  name: string
  category: MenuCategory | string
  description: string
  price: number | string
  image: string | null
  url?: string | null
  media_url?: string | null
  is_featured: boolean
  is_active: boolean
  lead_time?: string
  availability?: 'Available' | 'Seasonal' | string
}

const config = useRuntimeConfig()
const r2BaseUrl = String(
  config.public.r2Url || 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
).replace(/\/+$/, '')

const normalizeImageUrl = (raw?: string | null): string => {
  if (!raw) return ''
  let url = String(raw).trim()
  while (url.startsWith('https://https://')) {
    url = url.replace('https://https://', 'https://')
  }
  while (url.startsWith('http://https://')) {
    url = url.replace('http://https://', 'https://')
  }
  if (url.startsWith('https//')) {
    url = url.replace('https//', 'https://')
  }
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) {
    return url
  }
  return `${r2BaseUrl}/${url.replace(/^\/+/, '')}`
}

const formatPrice = (val: unknown): string => {
  const num = Number(val)
  return Number.isFinite(num) ? num.toFixed(2) : '0.00'
}

const { getRestaurantItems, getHeroByPage } = useApi()
const {
  items: cartItems,
  itemCount: cartCount,
  subtotal: cartSubtotal,
  initCart,
  addItem,
} = useCart()

const getItemQty = (id: number | string) =>
  cartItems.value.find((i) => String(i.id) === String(id))?.quantity || 0

const addedId = ref<number | null>(null)
let addedTimer: ReturnType<typeof setTimeout> | null = null

const handleAddToCart = (item: RestaurantItem) => {
  const numericPrice = Number(item.price)
  addItem({
    id: item.id,
    name: item.name,
    price: Number.isFinite(numericPrice) ? numericPrice : 0,
    image: item.image || '/picture/f1.jpg',
    lead_time: item.lead_time,
    itemType: 'food',
  })

  addedId.value = item.id
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    addedId.value = null
  }, 900)
}

const normalizeCategory = (rawCategory?: string): MenuCategory => {
  const val = String(rawCategory || '').toLowerCase().trim()
  if (val.includes('dining') || val === 'breakfast' || val === 'khmer' || val === 'western') {
    return 'dining_set'
  }
  if (val.includes('harvest')) return 'orchard_harvest'
  if (val.includes('retail')) return 'orchard_retail'
  if (val.includes('celebration') || val.includes('add-on') || val.includes('addon')) {
    return 'celebration_addon'
  }
  if (val.includes('beverage') || val === 'drinks' || val === 'dessert') {
    return 'beverage'
  }
  return 'dining_set'
}

const { data: hero } = await useAsyncData('hero-restaurant', async () => {
  try {
    return await getHeroByPage('restaurant')
  } catch {
    return null
  }
})

const heroImage = computed(() =>
  normalizeImageUrl(hero.value?.background_image) || '/picture/f1.jpg'
)

const { data: items, pending } = await useAsyncData<RestaurantItem[]>(
  'public-restaurant-items',
  async () => {
    try {
      const res: any = await getRestaurantItems()
      const list = Array.isArray(res) ? res : (res?.results || [])
      return list
        .filter((item: any) => item?.is_active !== false)
        .map((item: any) => ({
          ...item,
          image: normalizeImageUrl(item.url || item.media_url || item.image) || null,
          category: normalizeCategory(item.category),
          lead_time: item.lead_time || item.leadTime || '',
          availability: item.availability || item.status || 'Available'
        }))
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const activeCategory = ref<'all' | MenuCategory>('all')

const categories: Array<{ key: 'all' | MenuCategory; label: string }> = [
  { key: 'all', label: 'All Menu' },
  { key: 'dining_set', label: 'Dining Set' },
  { key: 'orchard_harvest', label: 'Orchard Harvest' },
  { key: 'orchard_retail', label: 'Orchard Retail' },
  { key: 'celebration_addon', label: 'Celebration Add-on' },
  { key: 'beverage', label: 'Beverage' }
]

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter(item => item.category === activeCategory.value)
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
  if (!import.meta.client) return
  document.getElementById('full-menu')?.scrollIntoView({ behavior: 'smooth' })
}

onMounted(() => {
  initCart()
})

onBeforeUnmount(() => {
  if (addedTimer) clearTimeout(addedTimer)
})
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] pt-28 md:pt-32 pb-24 font-['Inter',sans-serif] text-[#17362D]">
    <!-- Split Editorial Hero -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-2 pb-12 md:pb-16">
      <div class="grid items-center gap-8 sm:gap-10 lg:grid-cols-2 lg:gap-14">
        <!-- Left Copy -->
        <div class="min-w-0">
          <div class="mb-3 flex items-center gap-3">
            <span class="h-px w-8 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-xs sm:text-sm uppercase tracking-[0.25em] text-[#9E7C38]">
              {{ hero?.eyebrow || 'Samlot Diamond Dining & Orchard' }}
            </p>
          </div>

          <h1 class="font-['Cinzel'] text-4xl sm:text-5xl lg:text-6xl font-medium leading-[1.12] text-neutral-900">
            {{ hero?.title || 'Food that delights,' }}
            <span class="block text-[#17362D]">Moments that stay.</span>
          </h1>

          <p class="mt-4 sm:mt-5 max-w-lg text-sm sm:text-base leading-relaxed text-neutral-600">
            {{ hero?.description || 'Fresh organic ingredients harvested daily from our Samlot mountain farm and orchards, crafted into authentic Khmer and international dishes.' }}
          </p>

          <div class="mt-7 sm:mt-8 flex flex-wrap items-center gap-3 sm:gap-3.5">
            <button
              type="button"
              @click="scrollToMenu"
              class="cursor-pointer rounded-full bg-[#17362D] px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#D4AF37] shadow-md transition hover:bg-[#1f473b]"
            >
              Explore Menu
            </button>

            <NuxtLink
              to="/contact"
              class="inline-flex items-center gap-2 rounded-full border border-neutral-300 bg-white px-6 sm:px-7 py-3 sm:py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-neutral-800 transition hover:border-[#17362D] hover:text-[#17362D]"
            >
              <span>Book a Table</span>
            </NuxtLink>
          </div>
        </div>

        <!-- Right Hero Dish Visual -->
        <div class="relative min-w-0">
          <div class="aspect-[4/3] w-full overflow-hidden rounded-[2rem] bg-white p-2 shadow-[0_24px_60px_-20px_rgba(23,54,45,0.22)] ring-1 ring-[#17362D]/10">
            <ResponsiveImage
              :src="heroImage"
              :variants="hero?.image_variants"
              sizes="(min-width: 1024px) 50vw, 100vw"
              :alt="hero?.title || 'Samlot Diamond Resort Signature Dish'"
              class="h-full w-full rounded-[1.6rem] object-cover"
            />
          </div>
        </div>
      </div>
    </section>

    <!-- Forest Green Feature Strip -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
      <div class="grid gap-5 sm:gap-6 rounded-3xl bg-[#17362D] px-5 py-6 sm:px-6 sm:py-7 text-white shadow-lg sm:grid-cols-2 lg:grid-cols-4 lg:px-10 lg:py-8">
        <div
          v-for="item in highlights"
          :key="item.title"
          class="flex items-start gap-3.5 min-w-0"
        >
          <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#D4AF37]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <div class="min-w-0">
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

    <!-- About Our Kitchen & Orchard Section -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div class="grid items-center gap-10 sm:gap-12 lg:grid-cols-2 lg:gap-16">
        <!-- Overlapping Dual Photos -->
        <div class="relative pb-10 sm:pb-12">
          <div class="aspect-[4/3] w-[88%] overflow-hidden rounded-3xl bg-white p-1.5 shadow-lg ring-1 ring-[#17362D]/10">
            <img
              src="/picture/f8.jpg"
              alt="Samlot Diamond Resort Dining Area"
              class="h-full w-full rounded-[1.25rem] object-cover"
            >
          </div>

          <div class="absolute bottom-0 right-0 aspect-[4/3] w-[48%] overflow-hidden rounded-2xl border-4 border-[#F7F5F0] bg-white shadow-xl">
            <img
              src="/picture/f1.jpg"
              alt="Fresh Samlot Mountain Cuisine"
              class="h-full w-full object-cover"
            >
          </div>
        </div>

        <!-- Story & Stats -->
        <div class="min-w-0">
          <p class="mb-2.5 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#9E7C38]">
            About Our Kitchen &amp; Orchard
          </p>
          <h2 class="font-['Cinzel'] text-3xl sm:text-4xl font-medium leading-tight text-neutral-900">
            Farm-to-Table Stories<br>in the Heart of Samlot
          </h2>
          <p class="mt-4 text-sm sm:text-base leading-relaxed text-neutral-600">
            At Samlot Diamond Resort, great food brings people together. Every morning our kitchen gathers seasonal herbs, golden milk fruit, and fresh produce from Samlot to create memorable mountain dining experiences.
          </p>

          <!-- Stats Row -->
          <div class="mt-7 sm:mt-8 grid grid-cols-3 gap-3 sm:gap-4 border-y border-[#17362D]/12 py-5">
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
            class="mt-7 sm:mt-8 inline-flex rounded-full bg-[#17362D] px-7 py-3 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b]"
          >
            Reserve Your Table
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Unified Interactive Menu -->
    <section id="full-menu" class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-16 scroll-mt-24">
      <div class="mb-10 text-center">
        <p class="mb-2 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#9E7C38]">
          Seasonal Selection
        </p>
        <h2 class="font-['Cinzel'] text-3xl sm:text-4xl md:text-5xl font-medium text-[#17362D]">
          Our Menu
        </h2>
        <p class="mx-auto mt-3 max-w-xl text-sm text-neutral-600">
          Prepared fresh daily with mountain herbs, seasonal produce, and authentic local flavors.
        </p>

        <!-- Category Tabs -->
        <div class="mt-7 sm:mt-8 flex flex-wrap justify-center gap-2 sm:gap-2.5">
          <button
            v-for="cat in categories"
            :key="cat.key"
            type="button"
            @click="activeCategory = cat.key"
            :class="[
              'cursor-pointer rounded-full px-4 sm:px-5 py-2 text-xs font-semibold uppercase tracking-wider transition',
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
      <div v-if="pending" class="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <div v-for="n in 4" :key="n" class="h-80 animate-pulse rounded-2xl bg-white/80" />
      </div>

      <!-- Menu Cards Grid -->
      <div v-else-if="filteredItems.length" class="grid gap-5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="item in filteredItems"
          :key="item.id"
          class="group flex flex-col overflow-hidden rounded-2xl border border-[#17362D]/10 bg-white shadow-[0_10px_30px_-12px_rgba(23,54,45,0.10)] transition duration-300 hover:-translate-y-1 hover:shadow-lg"
        >
          <div class="relative aspect-[4/3] w-full overflow-hidden bg-neutral-100">
            <ResponsiveImage
              :src="item.image || '/picture/f1.jpg'"
              :variants="item.image_variants"
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              :alt="item.name"
              loading="lazy"
              decoding="async"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <span
              v-if="item.is_featured"
              class="absolute left-3 top-3 rounded-full bg-[#D4AF37] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#17362D]"
            >
              Chef's Special
            </span>
            <span
              v-if="item.availability === 'Seasonal'"
              class="absolute right-3 top-3 rounded-full bg-[#17362D]/90 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#D4AF37]"
            >
              Seasonal
            </span>
          </div>

          <div class="flex flex-1 flex-col justify-between p-4 sm:p-5">
            <div class="min-w-0">
              <h3 class="font-['Cinzel'] text-base font-semibold text-neutral-900">
                {{ item.name }}
              </h3>
              <p class="mt-1.5 line-clamp-2 text-xs leading-relaxed text-neutral-500">
                {{ item.description || 'Prepared fresh daily at Samlot Diamond Resort.' }}
              </p>
              <p v-if="item.lead_time" class="mt-2 text-[11px] font-medium text-[#17362D]/80">
                កុម្មង់មុន: {{ item.lead_time }}
              </p>
            </div>

            <div class="mt-4 flex items-center justify-between gap-2 border-t border-neutral-100 pt-3">
              <span class="shrink-0 text-base font-bold text-[#C8A45D]">
                ${{ formatPrice(item.price) }}
              </span>

              <div class="flex items-center gap-2 shrink-0">
                <span
                  v-if="getItemQty(item.id) > 0"
                  class="rounded-full bg-[#17362D]/10 px-2 py-0.5 text-[11px] font-semibold text-[#17362D]"
                >
                  {{ getItemQty(item.id) }} in cart
                </span>
                <button
                  type="button"
                  :aria-label="`Add ${item.name} to cart`"
                  @click="handleAddToCart(item)"
                  :class="[
                    'flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-sm font-semibold transition',
                    addedId === item.id
                      ? 'bg-[#D4AF37] text-[#17362D]'
                      : 'bg-[#17362D] text-white hover:bg-[#1f473b]'
                  ]"
                >
                  {{ addedId === item.id ? '✓' : '+' }}
                </button>
              </div>
            </div>
          </div>
        </article>
      </div>

      <p v-else class="py-12 text-center text-sm text-neutral-500">
        No menu items available in this category yet.
      </p>
    </section>

    <!-- Floating Cart Quick Bar -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-4 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-4 opacity-0"
    >
      <div
        v-if="cartCount > 0"
        class="fixed bottom-4 left-4 right-4 z-30 flex items-center justify-between gap-3 rounded-full border border-[#D4AF37]/40 bg-[#17362D] px-4 sm:px-5 py-3 text-white shadow-2xl sm:left-auto sm:bottom-6 sm:right-6 sm:justify-start sm:gap-4"
      >
        <div class="text-xs sm:text-sm">
          <span class="font-semibold text-[#D4AF37]">{{ cartCount }}</span>
          <span class="mx-1.5 text-white/75">items</span>
          <span class="font-bold text-white">${{ cartSubtotal.toFixed(2) }}</span>
        </div>
        <NuxtLink
          to="/cart"
          class="shrink-0 rounded-full bg-[#D4AF37] px-4 py-1.5 text-xs font-semibold text-[#17362D] transition hover:bg-[#c89c2b]"
        >
          View Cart →
        </NuxtLink>
      </div>
    </Transition>
  </div>
</template>
