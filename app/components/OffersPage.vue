<!-- app/components/OffersPage.vue -->
<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { ref, computed } from 'vue'

useHead({
  title: 'Stays & Menu Offers | Samlot Diamond Resort'
})

type OfferScope = 'room' | 'menu' | 'combo'

interface SpecialOffer {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  title: string
  badge: string
  category?: OfferScope | string
  room_name?: string
  menu_price?: number
  description: string
  discount_text: string
  valid_until: string | null
  image: string
  is_active: boolean
}

const config = useRuntimeConfig()
const r2BaseUrl = String(
  config.public.r2Url || 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'
).replace(/\/+$/, '')

const normalizeImageUrl = (raw?: string | null): string => {
  if (!raw) return '/picture/38.jpg'
  let url = String(raw).trim()
  while (url.startsWith('https://https://')) url = url.replace('https://https://', 'https://')
  while (url.startsWith('http://https://')) url = url.replace('http://https://', 'https://')
  if (/^https?:\/\//i.test(url) || url.startsWith('/')) return url
  return `${r2BaseUrl}/${url.replace(/^\/+/, '')}`
}

const normalizeScope = (offer: Partial<SpecialOffer>): OfferScope => {
  const raw = `${offer.category || ''} ${offer.badge || ''} ${offer.title || ''}`.toLowerCase()
  if (raw.includes('combo') || (raw.includes('room') && raw.includes('menu'))) return 'combo'
  if (
    raw.includes('menu') ||
    raw.includes('dining') ||
    raw.includes('food') ||
    raw.includes('bbq') ||
    raw.includes('orchard') ||
    raw.includes('breakfast')
  ) {
    return 'menu'
  }
  return 'room'
}

const defaultOffers: Array<SpecialOffer & { scope: OfferScope }> = [
  {
    id: 801,
    title: 'Mountain Homestay & Cloud Breakfast',
    badge: 'Stays & Rooms',
    category: 'room',
    scope: 'room',
    room_name: 'Mountain Homestay Cabin (H-01 – H-03)',
    description:
      'Book 2 nights in a private wooden homestay cabin and enjoy complimentary Morning Cloud Breakfast for 2 guests.',
    discount_text: '20% OFF Stay',
    valid_until: 'Seasonal Direct Privilege',
    image: '/picture/22.jpg',
    is_active: true,
  },
  {
    id: 802,
    title: 'Ankhusa Sunset BBQ & Orchard Basket',
    badge: 'Ankhusa Menu',
    category: 'menu',
    scope: 'menu',
    menu_price: 24,
    description:
      'Mountain Sunset BBQ Set for 2 paired with a freshly harvested Samlot Golden Milk Fruit basket.',
    discount_text: 'Save $6',
    valid_until: 'Order 3h ahead',
    image: '/picture/f1.jpg',
    is_active: true,
  },
  {
    id: 803,
    title: 'Panoramic Tent Weekend Retreat',
    badge: 'Stays & Rooms',
    category: 'room',
    scope: 'room',
    room_name: 'Panoramic Large Tent (LT-01 – LT-04)',
    description:
      'Spacious family tent stay with Sanctuary Lodge storm backup, poolside access, and welcome herbal tea.',
    discount_text: '15% OFF',
    valid_until: 'Fri – Sun Stays',
    image: '/picture/31.jpg',
    is_active: true,
  },
  {
    id: 804,
    title: 'Farm-to-Table Family Dining Set',
    badge: 'Ankhusa Menu',
    category: 'menu',
    scope: 'menu',
    menu_price: 32,
    description:
      'Authentic 4-course Khmer highland dinner set for 4 guests with organic garden herbs and seasonal fruit.',
    discount_text: '15% OFF Menu',
    valid_until: 'Available Daily',
    image: '/picture/f8.jpg',
    is_active: true,
  },
]

const { getOffers, getHeroByPage } = useApi()
const { addItem } = useCart()
const addedOfferId = ref<number | null>(null)

const { data: hero } = await useAsyncData('hero-offers', async () => {
  try {
    return await getHeroByPage('offers')
  } catch {
    return null
  }
})

const { data: rawOffers, pending } = await useAsyncData<SpecialOffer[]>(
  'public-offers',
  async () => {
    try {
      const res: any = await getOffers()
      const list = Array.isArray(res) ? res : (res?.results || [])
      return list.filter((item: any) => item?.is_active !== false)
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const offers = computed<Array<SpecialOffer & { scope: OfferScope }>>(() => {
  if (rawOffers.value.length > 0) {
    return rawOffers.value.map((item) => ({
      ...item,
      image: normalizeImageUrl(item.image),
      scope: normalizeScope(item),
    }))
  }
  return defaultOffers
})

const activeTab = ref<'all' | 'room' | 'menu'>('all')

const filteredOffers = computed(() => {
  if (activeTab.value === 'all') return offers.value
  return offers.value.filter(
    (o) => o.scope === activeTab.value || o.scope === 'combo'
  )
})

const featuredOffer = computed(() => offers.value[0] ?? null)

const scopeLabel = (scope: OfferScope) => {
  if (scope === 'menu') return 'Ankhusa Menu'
  if (scope === 'combo') return 'Rooms & Menu'
  return 'Stays & Rooms'
}

const handleAddMenuOfferToCart = (offer: SpecialOffer) => {
  addItem({
    id: `offer-${offer.id}`,
    name: offer.title,
    price: Number(offer.menu_price) || 18,
    image: offer.image || '/picture/f1.jpg',
    lead_time: offer.valid_until || undefined,
    itemType: 'food',
  })
  addedOfferId.value = offer.id
  setTimeout(() => {
    if (addedOfferId.value === offer.id) addedOfferId.value = null
  }, 1200)
}

const scrollToOffers = () => {
  if (!import.meta.client) return
  document.getElementById('offers-list')?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <section class="bg-[#FAF9F6] py-16 md:py-24 font-['Inter',sans-serif] text-neutral-900">
    <!-- Split Editorial Hero -->
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 pb-12 md:pb-16">
      <div class="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
        <!-- Left Visual Card with Floating Discount Ticket -->
        <div class="relative mx-auto w-full max-w-md lg:max-w-none">
          <div class="relative overflow-hidden rounded-[2rem] border border-neutral-200/70 bg-white p-3 shadow-[0_24px_60px_-20px_rgba(23,54,45,0.2)]">
            <div class="relative aspect-[4/3] overflow-hidden rounded-[1.5rem] bg-neutral-100">
              <ResponsiveImage
                :src="hero?.background_image || featuredOffer?.image || '/picture/38.jpg'"
                :variants="hero?.background_image ? hero.image_variants : featuredOffer?.image_variants"
                sizes="(min-width: 1024px) 50vw, 100vw"
                :alt="hero?.title || 'Stays & Menu Offers'"
                class="h-full w-full object-cover"
              />
              <div class="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent" />
            </div>
          </div>

          <!-- Floating Gold Discount Badge -->
          <div class="absolute -right-2 -top-4 rotate-6 rounded-2xl border-2 border-white bg-[#D4AF37] px-5 py-3 text-center text-[#17362D] shadow-xl sm:-right-4">
            <p class="text-[10px] font-bold uppercase tracking-widest opacity-80">
              Rooms &amp; Menu
            </p>
            <p class="font-['Cinzel'] text-xl font-bold leading-tight sm:text-2xl">
              {{ featuredOffer?.discount_text || 'Up to 25% OFF' }}
            </p>
          </div>
        </div>

        <!-- Right Copy & CTA -->
        <div>
          <p class="mb-3 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D] sm:text-sm">
            {{ hero?.eyebrow || 'Rooms & Ankhusa Menu Privileges' }}
          </p>

          <h2 class="font-['Cinzel'] text-4xl font-medium leading-[1.1] text-neutral-900 sm:text-5xl lg:text-6xl">
            {{ hero?.title || 'Elevate Your Stay & Dining' }}
          </h2>

          <p class="mt-5 max-w-lg text-sm leading-relaxed text-neutral-600 sm:text-base">
            {{ hero?.description || 'Pair your mountain tent or homestay cabin with Ankhusa farm-to-table dining sets and seasonal orchard privileges.' }}
          </p>

          <div class="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              @click="scrollToOffers"
              class="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#17362D] px-7 py-3.5 text-sm font-semibold text-white shadow-md transition hover:bg-[#1f473b]"
            >
              <span>Explore Offers</span>
              <span>→</span>
            </button>

            <NuxtLink
              to="/restaurant"
              class="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-7 py-3.5 text-sm font-semibold text-neutral-800 transition hover:border-[#17362D] hover:text-[#17362D]"
            >
              View Full Menu
            </NuxtLink>
          </div>
        </div>
      </div>

      <!-- 3-Card Trust & Stats Row -->
      <div class="mt-14 grid gap-5 md:grid-cols-3">
        <!-- Card 1: Rating -->
        <div class="rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-[0_10px_30px_-12px_rgba(23,54,45,0.08)]">
          <div class="flex items-center gap-2">
            <div class="flex text-base tracking-tight text-[#D4AF37]">
              <span>★★★★★</span>
            </div>
            <span class="text-sm font-bold text-neutral-900">4.9</span>
          </div>
          <p class="mt-3 text-sm leading-relaxed text-neutral-600">
            “Seamless stay and Ankhusa dining sets with direct-booking savings!”
          </p>
        </div>

        <!-- Card 2: Stays & Menu Highlight -->
        <div class="flex items-center gap-4 rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-[0_10px_30px_-12px_rgba(23,54,45,0.08)]">
          <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#17362D] text-[#D4AF37]">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-6 w-6">
              <path stroke-linecap="round" stroke-linejoin="round" d="M20 12v8a2 2 0 01-2 2H6a2 2 0 01-2-2v-8m16 0H4m16 0V8a2 2 0 00-2-2h-3.5M4 12V8a2 2 0 012-2h3.5m0 0a2.5 2.5 0 115 0m-5 0h5" />
            </svg>
          </div>
          <div>
            <h3 class="font-['Cinzel'] text-base font-semibold text-neutral-900">
              Rooms &amp; Menu Deals
            </h3>
            <p class="mt-1 text-xs leading-relaxed text-neutral-500">
              Combined privileges across stays, dining sets &amp; orchards
            </p>
          </div>
        </div>

        <!-- Card 3: Split Metrics -->
        <div class="grid grid-cols-2 divide-x divide-neutral-200/80 rounded-2xl border border-neutral-200/70 bg-white p-6 shadow-[0_10px_30px_-12px_rgba(23,54,45,0.08)]">
          <div class="pr-4">
            <p class="font-['Cinzel'] text-2xl font-bold text-[#17362D] sm:text-3xl">
              {{ offers.length }}
            </p>
            <p class="mt-1 text-xs text-neutral-500">Room &amp; Menu Deals</p>
          </div>
          <div class="pl-5">
            <p class="font-['Cinzel'] text-2xl font-bold text-[#C8A45D] sm:text-3xl">
              25%
            </p>
            <p class="mt-1 text-xs text-neutral-500">Direct Savings</p>
          </div>
        </div>
      </div>
    </div>

    <!-- Offers List -->
    <div id="offers-list" class="mx-auto max-w-6xl px-4 pt-6 sm:px-6 md:pt-10 lg:px-8 scroll-mt-24">
      <div class="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p class="mb-1.5 font-['Cinzel'] text-xs uppercase tracking-[0.28em] text-[#C8A45D]">
            Seasonal Privileges
          </p>
          <h2 class="font-['Cinzel'] text-3xl font-medium text-neutral-900 sm:text-4xl">
            Rooms &amp; Menu Offers
          </h2>
        </div>

        <!-- Scope Filter Tabs -->
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            @click="activeTab = 'all'"
            :class="[
              'cursor-pointer rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition',
              activeTab === 'all'
                ? 'bg-[#17362D] text-[#D4AF37]'
                : 'border border-neutral-300 bg-white text-neutral-700 hover:border-[#17362D]',
            ]"
          >
            All Offers
          </button>
          <button
            type="button"
            @click="activeTab = 'room'"
            :class="[
              'cursor-pointer rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition',
              activeTab === 'room'
                ? 'bg-[#17362D] text-[#D4AF37]'
                : 'border border-neutral-300 bg-white text-neutral-700 hover:border-[#17362D]',
            ]"
          >
            Stays &amp; Rooms
          </button>
          <button
            type="button"
            @click="activeTab = 'menu'"
            :class="[
              'cursor-pointer rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition',
              activeTab === 'menu'
                ? 'bg-[#17362D] text-[#D4AF37]'
                : 'border border-neutral-300 bg-white text-neutral-700 hover:border-[#17362D]',
            ]"
          >
            Ankhusa Menu
          </button>
        </div>
      </div>

      <!-- Loading -->
      <div v-if="pending" class="grid gap-8 md:grid-cols-2">
        <div v-for="n in 4" :key="n" class="h-96 animate-pulse rounded-3xl bg-neutral-200" />
      </div>

      <!-- Offers Grid -->
      <div v-else-if="filteredOffers.length" class="grid gap-8 md:grid-cols-2">
        <article
          v-for="offer in filteredOffers"
          :key="offer.id"
          class="group flex flex-col overflow-hidden rounded-3xl border border-neutral-200/80 bg-white shadow-[0_12px_35px_-12px_rgba(23,54,45,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-xl"
        >
          <div class="relative h-64 w-full overflow-hidden bg-neutral-100">
            <ResponsiveImage
              :src="offer.image"
              :variants="offer.image_variants"
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              :alt="offer.title"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <span
              class="absolute left-5 top-5 rounded-full bg-[#17362D] px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37]"
            >
              {{ offer.badge || scopeLabel(offer.scope) }}
            </span>
            <span
              v-if="offer.discount_text"
              class="absolute bottom-4 right-4 rounded-xl bg-[#D4AF37] px-4 py-2 text-sm font-bold text-[#17362D] shadow-md"
            >
              {{ offer.discount_text }}
            </span>
          </div>

          <div class="flex flex-1 flex-col p-6 sm:p-8">
            <div class="flex items-center justify-between gap-2">
              <span class="text-[11px] font-semibold uppercase tracking-widest text-[#C8A45D]">
                {{ scopeLabel(offer.scope) }}
              </span>
              <span
                v-if="offer.scope === 'menu' && offer.menu_price"
                class="text-sm font-bold text-[#17362D]"
              >
                ${{ Number(offer.menu_price).toFixed(2) }}
              </span>
            </div>

            <h3 class="mt-1.5 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
              {{ offer.title }}
            </h3>

            <p class="mt-3 flex-1 text-sm leading-relaxed text-neutral-600">
              {{ offer.description }}
            </p>

            <div class="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-5">
              <p v-if="offer.valid_until" class="text-xs font-medium text-neutral-500">
                Note: <span class="font-semibold text-neutral-800">{{ offer.valid_until }}</span>
              </p>

              <!-- Menu Offer Actions -->
              <div v-if="offer.scope === 'menu'" class="ml-auto flex items-center gap-2.5">
                <NuxtLink
                  to="/restaurant"
                  class="rounded-full border border-neutral-300 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-neutral-700 transition hover:border-[#17362D] hover:text-[#17362D]"
                >
                  Menu
                </NuxtLink>
                <button
                  type="button"
                  @click="handleAddMenuOfferToCart(offer)"
                  class="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#17362D] px-5 py-2.5 text-xs font-semibold uppercase tracking-widest text-[#D4AF37] transition hover:bg-[#1f473b]"
                >
                  <span>{{ addedOfferId === offer.id ? 'Added ✓' : 'Add to Cart' }}</span>
                </button>
              </div>

              <!-- Room / Combo Offer Action -->
              <NuxtLink
                v-else
                :to="{
                  path: '/booking',
                  query: {
                    ...(offer.room_name ? { room: offer.room_name } : {}),
                    offer: offer.title,
                  },
                }"
                class="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-[#1f473b]"
              >
                <span>Book Room Offer</span>
                <span>→</span>
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="rounded-3xl border border-neutral-200/80 bg-white py-16 text-center text-sm text-neutral-500">
        No offers in this category yet.
      </div>
    </div>
  </section>
</template>
