<!-- app/pages/admin/cms/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'CMS Analytics',
})

useHead({
  title: 'CMS Analytics | Samlot Diamond Admin',
})

const {
  getExperiences,
  getFarmFeatures,
  getRestaurantItems,
  getOffers,
  getEvents,
  getContacts,
  getOurFood,
} = useApi()

interface CmsAnalyticsData {
  experiences: any[]
  farm: any[]
  restaurant: any[]
  ourfood: any[]
  offers: any[]
  events: any[]
  contacts: any[]
}

const safeList = (result: PromiseSettledResult<any>): any[] => {
  if (result.status !== 'fulfilled') return []
  const val = result.value
  if (Array.isArray(val)) return val
  return Array.isArray(val?.results) ? val.results : []
}

const { data: cmsData, pending, refresh } = await useAsyncData<CmsAnalyticsData>(
  'cms-analytics-dashboard',
  async () => {
    const results = await Promise.allSettled([
      getExperiences(),
      getFarmFeatures(),
      getRestaurantItems(),
      getOurFood(true),
      getOffers(),
      getEvents(),
      getContacts(),
    ])

    return {
      experiences: safeList(results[0]),
      farm: safeList(results[1]),
      restaurant: safeList(results[2]),
      ourfood: safeList(results[3]),
      offers: safeList(results[4]),
      events: safeList(results[5]),
      contacts: safeList(results[6]),
    }
  },
  {
    default: () => ({
      experiences: [],
      farm: [],
      restaurant: [],
      ourfood: [],
      offers: [],
      events: [],
      contacts: [],
    }),
  }
)

/* Module Totals */
const moduleStats = computed(() => {
  const d = cmsData.value
  const list = [
    { key: 'experiences', label: 'Experiences', total: d.experiences.length, to: '/admin/experiences' },
    { key: 'farm', label: 'Resort Farm', total: d.farm.length, to: '/admin/farm' },
    { key: 'restaurant', label: 'Restaurant Menu', total: d.restaurant.length, to: '/admin/restaurant' },
    { key: 'ourfood', label: 'Our Food Gallery', total: d.ourfood.length, to: '/admin/ourfood' },
    { key: 'offers', label: 'Special Offers', total: d.offers.length, to: '/admin/offers' },
    { key: 'events', label: 'Events', total: d.events.length, to: '/admin/events' },
    { key: 'contacts', label: 'Contact Inquiries', total: d.contacts.length, to: '/admin/contacts' },
  ]
  const max = Math.max(...list.map((m) => m.total), 1)
  return list.map((m) => ({
    ...m,
    barWidth: Math.round((m.total / max) * 100),
  }))
})

const totalRecords = computed(() =>
  moduleStats.value.reduce((sum, m) => sum + m.total, 0)
)

/* Active vs Hidden Analysis (across publishable modules) */
const publishableItems = computed(() => {
  const d = cmsData.value
  return [
    ...d.experiences,
    ...d.farm,
    ...d.restaurant,
    ...d.ourfood,
    ...d.offers,
    ...d.events,
  ]
})

const activeCount = computed(() =>
  publishableItems.value.filter((i) => i?.is_active !== false).length
)

const hiddenCount = computed(() =>
  publishableItems.value.length - activeCount.value
)

const activeRate = computed(() => {
  const total = publishableItems.value.length
  if (!total) return 0
  return Math.round((activeCount.value / total) * 100)
})

/* Restaurant Menu Financial & Category Analysis */
const restaurantAnalysis = computed(() => {
  const items = cmsData.value.restaurant
  const total = items.length
  if (!total) {
    return {
      total: 0,
      avgPrice: 0,
      avgMargin: 0,
      featured: 0,
      seasonal: 0,
    }
  }

  let priceSum = 0
  let marginSum = 0
  let marginCount = 0
  let featured = 0
  let seasonal = 0

  for (const item of items) {
    const price = Number(item?.price) || 0
    const cost = Number(item?.est_cost) || 0
    priceSum += price
    if (price > 0 && cost > 0) {
      marginSum += ((price - cost) / price) * 100
      marginCount += 1
    }
    if (item?.is_featured) featured += 1
    if (String(item?.availability || '').toLowerCase() === 'seasonal') seasonal += 1
  }

  return {
    total,
    avgPrice: priceSum / total,
    avgMargin: marginCount ? marginSum / marginCount : 0,
    featured,
    seasonal,
  }
})

/* Contact Inquiries Status Analysis */
const contactAnalysis = computed(() => {
  const items = cmsData.value.contacts
  const counts: Record<string, number> = {}
  for (const item of items) {
    const status = String(item?.status || 'new').toLowerCase()
    counts[status] = (counts[status] || 0) + 1
  }
  return {
    total: items.length,
    pending: (counts.new || 0) + (counts.pending || 0) + (counts.unread || 0),
    resolved: (counts.replied || 0) + (counts.resolved || 0) + (counts.closed || 0),
  }
})
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] px-4 py-8 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Header -->
      <header class="flex flex-col gap-4 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-xs sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <div class="mb-1.5 flex items-center gap-2.5">
            <span class="h-px w-7 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-[#9E7C38]">
              Samlot Diamond Resort CMS
            </p>
          </div>
          <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
            Totals &amp; Data Analysis
          </h2>
          <p class="mt-1 text-xs text-neutral-500">
            Content counts, publishing ratios, menu metrics, and guest inquiry status across CMS sections.
          </p>
        </div>

        <button
          type="button"
          :disabled="pending"
          @click="refresh()"
          class="inline-flex items-center gap-2 self-start rounded-full bg-[#17362D] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b] disabled:opacity-50 cursor-pointer sm:self-auto"
        >
          <span>{{ pending ? 'Updating...' : 'Refresh Data' }}</span>
        </button>
      </header>

      <!-- Top KPI Totals -->
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Total CMS Records
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
            {{ pending ? '—' : totalRecords }}
          </p>
          <p class="mt-1 text-xs text-neutral-500">
            Across {{ moduleStats.length }} modules
          </p>
        </div>

        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Published Rate
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
            {{ pending ? '—' : `${activeRate}%` }}
          </p>
          <p class="mt-1 text-xs text-neutral-500">
            {{ activeCount }} active · {{ hiddenCount }} hidden
          </p>
        </div>

        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Avg. Menu Price
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#C8A45D]">
            {{ pending ? '—' : `$${restaurantAnalysis.avgPrice.toFixed(2)}` }}
          </p>
          <p class="mt-1 text-xs text-neutral-500">
            {{ restaurantAnalysis.avgMargin > 0 ? `${restaurantAnalysis.avgMargin.toFixed(1)}% avg. margin` : `${restaurantAnalysis.total} menu items` }}
          </p>
        </div>

        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Guest Inquiries
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
            {{ pending ? '—' : contactAnalysis.total }}
          </p>
          <p class="mt-1 text-xs text-neutral-500">
            {{ contactAnalysis.pending }} pending · {{ contactAnalysis.resolved }} resolved
          </p>
        </div>
      </div>

      <!-- Main Data Analysis Grid -->
      <div class="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <!-- Content Distribution Bar Chart -->
        <div class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-7 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <div class="mb-6 flex items-center justify-between border-b border-neutral-100 pb-4">
            <div>
              <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
                Breakdown
              </p>
              <h3 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
                Content Distribution by Module
              </h3>
            </div>
            <span class="rounded-full bg-[#FAF9F6] px-3 py-1 font-mono text-xs font-semibold text-[#17362D] ring-1 ring-[#17362D]/15">
              TOTAL: {{ totalRecords }}
            </span>
          </div>

          <div class="space-y-4">
            <NuxtLink
              v-for="mod in moduleStats"
              :key="mod.key"
              :to="mod.to"
              class="group block"
            >
              <div class="mb-1.5 flex items-center justify-between text-sm">
                <span class="font-medium text-neutral-800 transition group-hover:text-[#17362D]">
                  {{ mod.label }}
                </span>
                <span class="font-mono text-xs font-semibold text-[#17362D]">
                  {{ mod.total }}
                </span>
              </div>
              <div class="h-2.5 w-full overflow-hidden rounded-full bg-[#FAF9F6] ring-1 ring-[#17362D]/10">
                <div
                  class="h-full rounded-full bg-[#17362D] transition-all duration-500 group-hover:bg-[#C8A45D]"
                  :style="{ width: `${mod.total > 0 ? Math.max(mod.barWidth, 4) : 0}%` }"
                />
              </div>
            </NuxtLink>
          </div>
        </div>

        <!-- Right Column: Publishing Health & Menu Breakdown -->
        <div class="space-y-6">
          <!-- Publishing Health -->
          <div class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Publishing Status
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
              Visibility Ratio
            </h3>

            <div class="mt-4 h-3 w-full overflow-hidden rounded-full bg-neutral-200/80">
              <div
                class="h-full bg-[#17362D] transition-all duration-500"
                :style="{ width: `${activeRate}%` }"
              />
            </div>

            <div class="mt-4 grid grid-cols-2 gap-3 text-center">
              <div class="rounded-2xl bg-[#FAF9F6] p-3.5 ring-1 ring-[#17362D]/10">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Published</p>
                <p class="mt-1 font-['Cinzel'] text-xl font-semibold text-[#17362D]">{{ activeCount }}</p>
              </div>
              <div class="rounded-2xl bg-[#FAF9F6] p-3.5 ring-1 ring-[#17362D]/10">
                <p class="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Hidden</p>
                <p class="mt-1 font-['Cinzel'] text-xl font-semibold text-[#9E7C38]">{{ hiddenCount }}</p>
              </div>
            </div>
          </div>

          <!-- Restaurant Menu Metrics -->
          <div class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
            <div class="flex items-center justify-between border-b border-neutral-100 pb-3">
              <div>
                <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
                  Dining &amp; Orchard
                </p>
                <h3 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
                  Menu Breakdown
                </h3>
              </div>
              <NuxtLink
                to="/admin/restaurant"
                class="text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:text-[#C8A45D]"
              >
                Open →
              </NuxtLink>
            </div>

            <div class="mt-3 divide-y divide-neutral-100 text-sm">
              <div class="flex items-center justify-between py-2.5">
                <span class="text-neutral-600">Total Dishes</span>
                <span class="font-mono font-semibold text-[#17362D]">{{ restaurantAnalysis.total }}</span>
              </div>
              <div class="flex items-center justify-between py-2.5">
                <span class="text-neutral-600">Chef's Specials</span>
                <span class="font-mono font-semibold text-[#17362D]">{{ restaurantAnalysis.featured }}</span>
              </div>
              <div class="flex items-center justify-between py-2.5">
                <span class="text-neutral-600">Seasonal Items</span>
                <span class="font-mono font-semibold text-[#17362D]">{{ restaurantAnalysis.seasonal }}</span>
              </div>
              <div class="flex items-center justify-between py-2.5">
                <span class="text-neutral-600">Avg. Gross Margin</span>
                <span class="font-mono font-semibold text-[#C8A45D]">
                  {{ restaurantAnalysis.avgMargin > 0 ? `${restaurantAnalysis.avgMargin.toFixed(1)}%` : '—' }}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- Compact Module Totals Row -->
      <div>
        <p class="mb-3 font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.22em] text-[#9E7C38]">
          Quick Access Totals
        </p>
        <div class="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-7">
          <NuxtLink
            v-for="mod in moduleStats"
            :key="mod.to"
            :to="mod.to"
            class="group rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs transition hover:border-[#17362D] hover:bg-[#17362D]"
          >
            <p class="truncate text-xs font-medium text-neutral-500 transition group-hover:text-white/75">
              {{ mod.label }}
            </p>
            <p class="mt-2 font-['Cinzel'] text-2xl font-semibold text-[#17362D] transition group-hover:text-[#D4AF37]">
              {{ mod.total }}
            </p>
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>