<!-- app/pages/restaurant.vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'

useHead({
  title: 'Dining & Orchard | Samlot Diamond Resort',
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
  min_order?: number | string | null
  lead_time?: string
  order_info?: string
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
const cart = useCart()
const {
  items: cartItems,
  itemCount: cartCount,
  subtotal: cartSubtotal,
  initCart,
  addItem,
} = cart

const getItemQty = (id: number | string) =>
  cartItems.value.find((i) => String(i.id) === String(id))?.quantity || 0

const getMinOrder = (item: RestaurantItem) =>
  Math.max(1, Number(item.min_order) || 1)

const addedId = ref<number | null>(null)
let addedTimer: ReturnType<typeof setTimeout> | null = null

const flashAdded = (id: number) => {
  addedId.value = id
  if (addedTimer) clearTimeout(addedTimer)
  addedTimer = setTimeout(() => {
    addedId.value = null
  }, 900)
}

const buildCartPayload = (item: RestaurantItem) => {
  const numericPrice = Number(item.price)
  return {
    id: item.id,
    name: item.name,
    price: Number.isFinite(numericPrice) ? numericPrice : 0,
    image: item.image || '/picture/f1.jpg',
    lead_time: item.lead_time,
    itemType: 'food' as const,
  }
}

const setItemQuantity = (item: RestaurantItem, nextQty: number) => {
  const cartApi = cart as Record<string, any>
  const safeQty = Math.min(999, Math.floor(Number(nextQty) || 0))
  const currentQty = getItemQty(item.id)

  if (safeQty <= 0) {
    if (typeof cartApi.removeItem === 'function') {
      cartApi.removeItem(item.id, 'food')
    } else if (typeof cartApi.updateQuantity === 'function') {
      cartApi.updateQuantity(item.id, 0, 'food')
    } else {
      cartItems.value = cartItems.value.filter((i) => String(i.id) !== String(item.id))
    }
    return
  }

  if (currentQty === 0) {
    addItem(buildCartPayload(item))
    if (safeQty === 1) return
  }

  if (typeof cartApi.updateQuantity === 'function') {
    cartApi.updateQuantity(item.id, safeQty, 'food')
  } else if (typeof cartApi.setQuantity === 'function') {
    cartApi.setQuantity(item.id, safeQty, 'food')
  } else {
    const existing = cartItems.value.find((i) => String(i.id) === String(item.id))
    if (existing) {
      existing.quantity = safeQty
    }
  }
}

const handleAddToCart = (item: RestaurantItem) => {
  const current = getItemQty(item.id)
  const next = current === 0 ? getMinOrder(item) : current + 1
  setItemQuantity(item, next)
  flashAdded(item.id)
}

const incrementItem = (item: RestaurantItem) => {
  const current = getItemQty(item.id)
  const next = current === 0 ? getMinOrder(item) : current + 1
  setItemQuantity(item, next)
}

const decrementItem = (item: RestaurantItem) => {
  const current = getItemQty(item.id)
  const minOrder = getMinOrder(item)
  const next = current <= minOrder ? 0 : current - 1
  setItemQuantity(item, next)
}

const handleQtyInput = (item: RestaurantItem, event: Event) => {
  const input = event.target as HTMLInputElement
  const parsed = Number.parseInt(input.value, 10)

  if (Number.isNaN(parsed) || parsed <= 0) {
    setItemQuantity(item, 0)
    return
  }

  const clamped = Math.min(999, Math.max(getMinOrder(item), parsed))
  input.value = String(clamped)
  setItemQuantity(item, clamped)
}

const handleFastOrder = async (item: RestaurantItem) => {
  if (getItemQty(item.id) === 0) {
    setItemQuantity(item, getMinOrder(item))
  }
  await navigateTo('/cart')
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
          min_order: Math.max(1, Number(item.min_order) || 1),
          lead_time: item.lead_time || item.leadTime || '',
          order_info: item.order_info || '',
          availability: item.availability || item.status || 'Available',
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
  { key: 'beverage', label: 'Beverage' },
]

const filteredItems = computed(() => {
  if (activeCategory.value === 'all') return items.value
  return items.value.filter((item) => item.category === activeCategory.value)
})

const highlights = [
  { title: 'Fresh Ingredients' },
  { title: 'Expert Chefs' },
  { title: 'Mountain Ambience' },
  { title: 'Warm Hospitality' },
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
  <div class="min-h-screen bg-white pt-28 md:pt-32  font-['Inter',sans-serif] text-[#17362D]">
    <!-- Split Editorial Hero -->
    <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-2 ">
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
    <!-- <section class="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-8 sm:pt-10">
      <div class="grid gap-5 sm:gap-6 rounded-3xl bg-[#17362D] px-5 py-6 sm:px-6 sm:py-7 text-white shadow-lg sm:grid-cols-2 lg:grid-cols-4 lg:px-10 lg:py-8">
        <div
          v-for="item in highlights"
          :key="item.title"
          class="flex items-start gap-3.5 min-w-0 items-center justify-center "
        >
          <span class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-[#D4AF37]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4">
              <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </span>
          <div class="min-w-0 ">
            <h2 class="font-['Cinzel'] text-sm font-medium tracking-wide text-white">
              {{ item.title }}
            </h2>

          </div>
        </div>
      </div>
    </section> -->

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
  <!-- Quantity Number Stepper (shows once added to cart) -->
  <div
    v-if="getItemQty(item.id) > 0"
    class="flex items-center rounded-full border border-[#17362D]/20 bg-[#FAF9F6] p-0.5"
  >
    <button
      type="button"
      :aria-label="`Decrease quantity of ${item.name}`"
      @click="decrementItem(item)"
      class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-[#17362D] transition hover:bg-[#17362D]/10"
    >
      −
    </button>

    <input
      type="number"
      min="0"
      max="999"
      inputmode="numeric"
      :value="getItemQty(item.id)"
      :aria-label="`Quantity for ${item.name}`"
      @change="handleQtyInput(item, $event)"
      class="w-10 bg-transparent text-center text-xs font-bold text-[#17362D] outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
    >

    <button
      type="button"
      :aria-label="`Increase quantity of ${item.name}`"
      @click="incrementItem(item)"
      class="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-sm font-bold text-[#17362D] transition hover:bg-[#17362D]/10"
    >
      +
    </button>
  </div>

              <!-- Quick Add Button (when qty is 0) -->
              <button
                v-else
                type="button"
                :aria-label="`Add ${item.name} to cart`"
                @click="handleAddToCart(item)"
                :class="[
                  'flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-sm font-semibold transition',
                  addedId === item.id
                    ? 'bg-[#D4AF37] text-[#17362D]'
                    : 'bg-[#17362D] text-white hover:bg-[#1f473b]',
                ]"
              >
                {{ addedId === item.id ? '✓' : '+' }}
              </button>

              <!-- Fast Order Button -->
              <button
                type="button"
                :aria-label="`Fast order ${item.name}`"
                @click="handleFastOrder(item)"
                class="h-8 cursor-pointer rounded-full bg-[#D4AF37] px-3 text-[11px] font-semibold uppercase tracking-wider text-[#17362D] transition hover:bg-[#c89c2b]"
              >
                Order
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
