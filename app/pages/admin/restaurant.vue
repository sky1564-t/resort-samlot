<!-- app/pages/admin/restaurant/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Dining & Orchards Menu',
})

useHead({
  title: 'Dining & Orchards Menu | Samlot Diamond Admin',
})

type MenuCategory =
  | 'dining_set'
  | 'orchard_harvest'
  | 'orchard_retail'
  | 'celebration_addon'
  | 'beverage'

interface RestaurantItem {
  id: number
  name: string
  category: MenuCategory | string
  description: string
  price: number | string
  est_cost?: number | string | null
  min_order?: number | string | null
  lead_time?: string
  order_info?: string
  season_status?: string | null
  availability?: 'Available' | 'Seasonal' | string
  image: string | null
  url?: string | null
  media_url?: string | null
  is_featured: boolean
  is_active: boolean
  order: number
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
  if (/^https?:\/\//i.test(url) || url.startsWith('blob:')) {
    return url
  }
  return `${r2BaseUrl}/${url.replace(/^\/+/, '')}`
}

const getItemImage = (item: RestaurantItem): string =>
  normalizeImageUrl(item.url || item.media_url || item.image)

const extractErrorMessage = (err: any, fallback: string): string => {
  const data = err?.data
  if (!data) return err?.message || fallback
  if (typeof data === 'string') return data
  if (data.detail) return String(data.detail)
  const firstKey = Object.keys(data)[0]
  if (firstKey) {
    const val = data[firstKey]
    return `${firstKey}: ${Array.isArray(val) ? val[0] : val}`
  }
  return fallback
}

const {
  client,
  createRestaurantItem,
  updateRestaurantItem,
  deleteRestaurantItem,
} = useApi()

const { data: items, pending, refresh, error: loadError } = await useAsyncData<RestaurantItem[]>(
  'admin-restaurant',
  async () => {
    const menu: RestaurantItem[] = []
    let page = 1
    // use page numbers so searching covers the complete staff menu.
    while (true) {
      const result = await client<RestaurantItem[] | { results: RestaurantItem[]; next: string | null }>('/cms/restaurant/', { query: { page } })
      if (Array.isArray(result)) return result
      menu.push(...result.results)
      if (!result.next) return menu
      page++
    }
  },
  { default: () => [] }
)

const categories: Array<{ value: MenuCategory; label: string }> = [
  { value: 'dining_set', label: 'Dining Set' },
  { value: 'orchard_harvest', label: 'Orchard Harvest' },
  { value: 'orchard_retail', label: 'Orchard Retail' },
  { value: 'celebration_addon', label: 'Celebration Add-on' },
  { value: 'beverage', label: 'Beverage' },
]

const availabilityOptions = ['Available', 'Seasonal']

const categoryLabelMap: Record<string, string> = Object.fromEntries(
  categories.map((c) => [c.value, c.label])
)

const formatCategory = (cat: string) =>
  categoryLabelMap[cat] || cat.replace(/_/g, ' ')

const search = ref('')
const categoryFilter = ref('')
const availabilityFilter = ref('')
const filtersOpen = ref(false)
const filterId = useId()
const failedImages = reactive(new Set<string>())
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

function itemStatus(item: RestaurantItem) {
  if (!item.is_active) return 'Hidden'
  if (item.availability === 'Seasonal') return 'Seasonal'
  return item.availability === 'Available' ? 'Available' : 'Unavailable'
}

const statusTone: Record<ReturnType<typeof itemStatus>, string> = {
  Available: 'bg-emerald-100 text-emerald-900',
  Seasonal: 'bg-amber-100 text-amber-900',
  Hidden: 'bg-slate-100 text-slate-700',
  Unavailable: 'bg-slate-100 text-slate-700',
}

const visibleItems = computed(() => {
  const query = search.value.toLocaleLowerCase()
  return items.value.filter(item =>
    (!categoryFilter.value || item.category === categoryFilter.value)
    && (!availabilityFilter.value || itemStatus(item) === availabilityFilter.value)
    && (!query || [item.name, item.description, formatCategory(item.category)].some(field => field?.toLocaleLowerCase().includes(query))),
  )
})

function clearFilters() {
  search.value = ''
  categoryFilter.value = ''
  availabilityFilter.value = ''
}

const showModal = ref(false)
const menuDialog = ref<HTMLDialogElement>()
watch(showModal, (open) => {
  if (open) menuDialog.value?.showModal()
  else menuDialog.value?.close()
}, { flush: 'post' })
const saving = ref(false)
const deletingId = ref<number | null>(null)
const editingId = ref<number | null>(null)
const errorMessage = ref('')
const pageError = ref('')
const objectUrl = ref<string | null>(null)

const form = reactive({
  name: '',
  category: 'dining_set' as MenuCategory | string,
  description: '',
  price: 0,
  est_cost: 0,
  min_order: 1,
  lead_time: '',
  order_info: '',
  availability: 'Available',
  season_status: '',
  order: 0,
  is_featured: false,
  is_active: true,
  imageFile: null as File | null,
  imagePreview: '',
})

const grossMarginPercent = computed(() => {
  const price = Number(form.price) || 0
  const cost = Number(form.est_cost) || 0
  if (price <= 0) return null
  return (((price - cost) / price) * 100).toFixed(1)
})

// keep an existing unassessed sale unchanged until staff review it
const editingOrchard = computed(() => isOrchardCategory(form.category))
const originalSeason = ref('')
const originalCategory = ref('')
const legacySale = ref(false)

// start new orchard listings hidden and paused
function changeCategory() {
  if (isOrchardCategory(form.category) && !isOrchardCategory(originalCategory.value)) {
    form.is_active = false
    form.availability = 'Seasonal'
  }
  if (!isOrchardCategory(form.category)) form.season_status = ''
}

// changing the season never resumes a stopped sale
function changeSeason() {
  if (form.season_status !== 'in_season') form.availability = 'Seasonal'
}

// preserve the old switch for dining and require a season before reopening orchard sales
function canToggle(item: RestaurantItem) {
  return !isOrchardCategory(item.category) || item.availability === 'Available' || item.season_status === 'in_season'
}

// show which orchard records still need a staff decision
function seasonLabel(item: RestaurantItem) {
  return orchardSeasons.find(option => option.value === item.season_status)?.label || 'Season unconfirmed'
}

const revokePreviewUrl = () => {
  if (objectUrl.value) {
    URL.revokeObjectURL(objectUrl.value)
    objectUrl.value = null
  }
}

const closeModal = () => {
  revokePreviewUrl()
  showModal.value = false
}

// reset season fields for a new item
const openCreateModal = () => {
  revokePreviewUrl()
  editingId.value = null
  originalSeason.value = originalCategory.value = form.season_status = ''
  legacySale.value = false
  form.name = ''
  form.category = 'dining_set'
  form.description = ''
  form.price = 0
  form.est_cost = 0
  form.min_order = 1
  form.lead_time = ''
  form.order_info = ''
  form.availability = 'Available'
  form.order = items.value.length + 1
  form.is_featured = false
  form.is_active = true
  form.imageFile = null
  form.imagePreview = ''
  errorMessage.value = ''
  showModal.value = true
}

// retain the saved season and purchase settings while editing
const openEditModal = (item: RestaurantItem) => {
  revokePreviewUrl()
  editingId.value = item.id
  originalCategory.value = item.category
  originalSeason.value = form.season_status = item.season_status || ''
  legacySale.value = isOrchardCategory(item.category) && !item.season_status && item.availability === 'Available'
  form.name = item.name
  form.category = categories.some((c) => c.value === item.category)
    ? item.category
    : 'dining_set'
  form.description = item.description || ''
  form.price = Number(item.price)
  form.est_cost = Number(item.est_cost ?? 0)
  form.min_order = Math.max(1, Number(item.min_order ?? 1))
  form.lead_time = item.lead_time || ''
  form.order_info = item.order_info || ''
  form.availability = item.availability || 'Available'
  form.order = item.order
  form.is_featured = item.is_featured
  form.is_active = item.is_active
  form.imageFile = null
  form.imagePreview = getItemImage(item)
  errorMessage.value = ''
  showModal.value = true
}

const onFileChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0]
  if (!file) return
  revokePreviewUrl()
  form.imageFile = file
  objectUrl.value = URL.createObjectURL(file)
  form.imagePreview = objectUrl.value
}

// send a season only when staff selected one for an orchard item
const handleSubmit = async () => {
  errorMessage.value = ''
  if (editingOrchard.value && form.season_status && items.value?.some(item => !('season_status' in item))) {
    errorMessage.value = 'This server does not support orchard seasons yet. No changes were saved.'
    return
  }
  if (!form.name.trim() || Number(form.price) <= 0) {
    errorMessage.value = 'Dish name and a valid price are required.'
    return
  }

  const formData = new FormData()
  formData.append('name', form.name.trim())
  formData.append('category', String(form.category))
  formData.append('description', form.description.trim())
  formData.append('price', String(form.price))
  formData.append('est_cost', String(form.est_cost || 0))
  formData.append('min_order', String(Math.max(1, Number(form.min_order) || 1)))
  formData.append('lead_time', form.lead_time.trim())
  formData.append('order_info', form.order_info.trim())
  formData.append('availability', form.availability)
  if (editingOrchard.value && form.season_status) formData.append('season_status', form.season_status)
  formData.append('order', String(form.order))
  formData.append('is_featured', String(form.is_featured))
  formData.append('is_active', String(form.is_active))
  if (form.imageFile) {
    formData.append('image', form.imageFile)
  }

  saving.value = true
  try {
    if (editingId.value) {
      await updateRestaurantItem(editingId.value, formData)
    } else {
      await createRestaurantItem(formData)
    }
    closeModal()
    await refresh()
  } catch (err: any) {
    errorMessage.value = extractErrorMessage(err, 'Failed to save menu item.')
  } finally {
    saving.value = false
  }
}

const handleDelete = async (item: RestaurantItem) => {
  if (!confirm(`Delete "${item.name}" from the menu?`)) return
  pageError.value = ''
  deletingId.value = item.id
  try {
    await deleteRestaurantItem(item.id)
    await refresh()
  } catch (err: any) {
    pageError.value = extractErrorMessage(err, 'Failed to delete menu item.')
  } finally {
    deletingId.value = null
  }
}

onBeforeUnmount(() => {
  revokePreviewUrl()
})

const updatingAvailability = ref<number>()
// update the menu through the same endpoint used by the editor.
async function changeAvailability(item: RestaurantItem) {
  if (!canToggle(item) || updatingAvailability.value !== undefined) return
  updatingAvailability.value = item.id
  pageError.value = ''
  try {
    const data = new FormData()
    data.append('availability', item.availability === 'Available' ? 'Seasonal' : 'Available')
    await updateRestaurantItem(item.id, data)
    await refresh()
  } catch (error) {
    pageError.value = extractErrorMessage(error, 'Could not update menu availability.')
  } finally {
    updatingAvailability.value = undefined
  }
}

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-4">
      <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Restaurant menu</h1>
      <div class="flex flex-wrap items-center gap-2">
        <NuxtLink to="/admin/kitchen" class="inline-flex min-h-10 items-center rounded-lg border border-[#17362D]/20 bg-white px-4 text-sm font-semibold hover:bg-[#F7F5EE]">Kitchen orders</NuxtLink>
        <button type="button" class="min-h-10 rounded-lg bg-[#17362D] px-4 text-sm font-semibold text-white motion-safe:transition-colors hover:bg-[#24483d]" @click="openCreateModal">+ Add menu item</button>
      </div>
    </header>

    <section aria-label="Menu filters" class="space-y-3 rounded-xl border border-[#17362D]/10 bg-[#F7F5EE] p-3 shadow-sm sm:p-4">
      <div class="flex items-center gap-2">
        <label class="min-w-0 flex-1">
          <span class="sr-only">Search menu items</span>
          <input v-model.trim="search" type="search" placeholder="Search menu items..." class="min-h-11 w-full rounded-full border border-[#17362D]/25 bg-transparent px-4 text-sm placeholder:text-[#17362D]/55 focus-visible:outline focus-visible:outline-[#17362D]">
        </label>
        <button type="button" :aria-expanded="filtersOpen" :aria-controls="filterId" class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[#17362D]/20 px-3.5 text-sm font-semibold hover:bg-white" @click="filtersOpen = !filtersOpen">
          <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 6h8m5 0h5M11 4v4M3 12h3m5 0h10m-15-2v4m-3 4h12m5 0h1m-6-2v4" /></svg>
          Filters<span v-if="categoryFilter || availabilityFilter" class="rounded-full bg-[#17362D] px-1.5 text-xs text-white">{{ Number(!!categoryFilter) + Number(!!availabilityFilter) }}</span>
        </button>
      </div>
      <div v-show="filtersOpen" :id="filterId" class="grid gap-3 border-t border-[#17362D]/10 pt-3 text-sm sm:grid-cols-2">
        <label>Category<select v-model="categoryFilter" :class="[inputClass, 'mt-1']"><option value="">All categories</option><option v-for="category in categories" :key="category.value" :value="category.value">{{ category.label }}</option></select></label>
        <label>Availability<select v-model="availabilityFilter" :class="[inputClass, 'mt-1']"><option value="">All statuses</option><option v-for="state in Object.keys(statusTone)" :key="state">{{ state }}</option></select></label>
      </div>
      <div class="flex flex-wrap justify-between gap-2 border-t border-[#17362D]/10 pt-3 text-sm">
        <p v-if="!pending && !loadError" aria-live="polite">{{ visibleItems.length }} {{ visibleItems.length === 1 ? 'item' : 'items' }}<span v-if="visibleItems.length !== items.length"> of {{ items.length }}</span></p>
        <button v-if="search || categoryFilter || availabilityFilter" type="button" class="font-semibold underline underline-offset-4" @click="clearFilters">Clear search and filters</button>
      </div>
    </section>

    <div v-if="pageError || loadError" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
      {{ pageError || 'The menu could not be loaded.' }}
      <button v-if="loadError" type="button" class="ml-2 font-semibold underline" @click="refresh()">Retry</button>
    </div>
    <div v-if="pending && !items.length" role="status" class="space-y-2">
      <span class="sr-only">Loading menu items</span>
      <div v-for="n in 3" :key="n" aria-hidden="true" class="h-24 rounded-xl bg-[#EAE6DC] motion-safe:animate-pulse" />
    </div>
    <ul v-else-if="visibleItems.length" aria-label="Menu items" class="divide-y divide-[#17362D]/10 overflow-hidden rounded-xl border border-[#17362D]/10 bg-white shadow-sm">
      <li v-for="item in visibleItems" :key="item.id" class="grid grid-cols-[3.75rem_minmax(0,1fr)] items-start gap-x-3 gap-y-2 px-3 py-4 sm:grid-cols-[4.75rem_minmax(0,1fr)_auto] sm:items-center sm:px-4">
        <div class="grid aspect-square w-full place-items-center overflow-hidden rounded-lg bg-[#EFECE4] text-[#17362D]/60">
          <img v-if="getItemImage(item) && !failedImages.has(getItemImage(item))" :src="getItemImage(item)" alt="" loading="lazy" decoding="async" class="h-full w-full object-cover" @error="failedImages.add(getItemImage(item))">
          <svg v-else aria-hidden="true" class="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 18h16M6 15v-2a6 6 0 0 1 12 0v2M12 7V5" /></svg>
        </div>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 class="break-words text-base font-semibold">{{ item.name }}</h2>
            <span class="rounded-md px-2 py-0.5 text-xs font-semibold" :class="statusTone[itemStatus(item)]">{{ isOrchardCategory(item.category) && itemStatus(item) === 'Seasonal' ? 'Paused' : itemStatus(item) }}</span>
            <span v-if="isOrchardCategory(item.category)" class="text-xs">{{ seasonLabel(item) }}</span>
            <span v-if="item.is_featured" class="text-xs font-medium text-[#755621]">Featured</span>
          </div>
          <p class="mt-1 text-xs text-[#17362D]/75">{{ formatCategory(item.category) }}<span v-if="item.lead_time"> &middot; {{ item.lead_time }}</span><span v-if="Number(item.min_order) > 1"> &middot; Minimum {{ item.min_order }}</span></p>
          <p v-if="item.description" class="mt-1 line-clamp-2 text-sm text-[#17362D]/80">{{ item.description }}</p>
        </div>
        <div class="col-start-2 flex flex-wrap items-center gap-2 sm:col-start-3 sm:justify-end">
          <strong class="mr-1 text-sm tabular-nums">{{ money.format(Number(item.price)) }}</strong>
          <button type="button" :disabled="!canToggle(item) || updatingAvailability !== undefined || deletingId === item.id" :aria-label="`Change availability for ${item.name}`" class="min-h-9 rounded-lg border border-[#17362D]/15 px-2.5 text-xs font-semibold hover:bg-[#F7F5EE] disabled:opacity-50" @click="changeAvailability(item)">
            {{ updatingAvailability === item.id ? 'Updating...' : isOrchardCategory(item.category)
              ? item.availability === 'Available' ? 'Pause sales' : canToggle(item) ? 'Resume sales' : 'Sales paused'
              : item.availability === 'Available' ? 'Mark seasonal' : 'Mark available' }}
          </button>
          <button type="button" :aria-label="`Edit ${item.name}`" class="min-h-9 rounded-lg bg-[#17362D] px-3 text-xs font-semibold text-white hover:bg-[#24483d]" @click="openEditModal(item)">Edit</button>
          <button type="button" :aria-label="`Delete ${item.name}`" :disabled="deletingId === item.id || updatingAvailability === item.id" class="min-h-9 rounded-lg px-2 text-xs font-semibold text-red-800 hover:bg-red-50 disabled:opacity-50" @click="handleDelete(item)">{{ deletingId === item.id ? 'Deleting...' : 'Delete' }}</button>
        </div>
      </li>
    </ul>
    <section v-else-if="!loadError" class="rounded-xl border border-dashed border-[#17362D]/25 bg-white p-6">
      <h2 class="font-semibold">{{ items.length ? 'No matching menu items' : 'No menu items yet' }}</h2>
      <p class="mt-1 text-sm text-[#17362D]/75">{{ items.length ? 'Try a different search or clear your filters.' : 'Add a menu item to start building your restaurant menu.' }}</p>
    </section>

    <dialog ref="menuDialog" aria-labelledby="menu-editor-heading" class="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-xl border border-[#17362D]/10 bg-white p-5 text-[#17362D] shadow-2xl backdrop:bg-[#132920]/50 sm:p-6" @cancel.prevent="closeModal">
      <div v-if="showModal">
        <div class="mb-5 flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <h3 id="menu-editor-heading" class="font-['Cinzel'] text-xl font-medium text-[#17362D]">
              {{ editingId ? 'Edit Menu Item' : 'Add Menu Item' }}
            </h3>
          </div>
          <button type="button" @click="closeModal" autofocus class="rounded-lg border border-[#17362D]/20 px-3 py-2 text-sm font-semibold">Close</button>
        </div>

        <div v-if="errorMessage" class="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div>
            <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Item Name</label>
            <input v-model="form.name" type="text" required :class="inputClass">
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Category</label>
              <select v-model="form.category" @change="changeCategory" :class="inputClass">
                <option v-for="c in categories"  :key="c.value" :value="c.value" :disabled="(!!originalSeason || (isOrchardCategory(originalCategory) && form.availability === 'Available')) && !isOrchardCategory(c.value)">{{ c.label }}</option>
              </select>
            </div>
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">{{ editingOrchard ? 'Online sales' : 'Availability' }}</label>
              <select v-model="form.availability" aria-label="Purchase availability" :class="inputClass">
                <option v-for="opt in availabilityOptions" :key="opt" :value="opt"
                  :disabled="opt === 'Available' && editingOrchard && form.season_status !== 'in_season' && !(legacySale && !form.season_status && form.availability === 'Available')">
                  {{ editingOrchard ? (opt === 'Available' ? 'Enabled' : 'Paused') : opt }}
                </option>
              </select>
            </div>
          </div>

          <div v-if="editingOrchard" class="space-y-2">
            <label for="orchard-season" class="text-sm font-semibold">Orchard season</label>
            <select id="orchard-season" v-model="form.season_status" :class="inputClass" @change="changeSeason">
              <option value="" disabled>Unconfirmed</option>
              <option v-for="season in orchardSeasons" :key="season.value" :value="season.value">{{ season.label }}</option>
            </select>
            <p class="text-sm text-neutral-600">
              Visibility controls whether guests see this product. Coming soon and out of season pause sales.
              Select In season to allow sales, then enable them separately. Paused in-season items appear as temporarily unavailable.
            </p>
            <p v-if="!form.season_status" class="text-sm">Confirm the season before reopening sales. Existing sales keep their current setting.</p>
            <p class="text-sm">Enter the price for one fixed package, basket or piece. Include the unit in the product name.</p>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Selling price (USD)</label>
              <input v-model.number="form.price" type="number" step="0.01" min="0.01" max="999999.99" required :class="inputClass">
            </div>
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Est. Cost ($)
                <span v-if="grossMarginPercent !== null" class="block text-[10px] font-semibold text-[#17362D]">{{ grossMarginPercent }}% margin</span>
              </label>
              <input v-model.number="form.est_cost" type="number" step="0.01" min="0" :class="inputClass">
            </div>
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Min. Order</label>
              <input v-model.number="form.min_order" type="number" min="1" :class="inputClass">
            </div>
          </div>

          <div>
            <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Lead Time (ត្រូវកុម្មង់មុន)</label>
            <input
              v-model="form.lead_time"
              type="text"
              placeholder="e.g. 3 ម៉ោងមុន, 24 ម៉ោងមុន, ភ្លាមៗ"
              :class="inputClass"
            >
          </div>

          <div>
            <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Order Information</label>
            <input
              v-model="form.order_info"
              type="text"
              placeholder="e.g. Served daily at villa or dining pavilion; pre-order for groups"
              :class="inputClass"
            >
          </div>

          <div>
            <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Description &amp; Seasonality</label>
            <textarea v-model="form.description" rows="3" :class="[inputClass, 'resize-none']" />
          </div>

          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Display Order</label>
              <input v-model.number="form.order" type="number" min="0" :class="inputClass">
            </div>
            <div class="flex flex-col justify-end gap-2 pb-1">
              <label class="flex items-center gap-2 text-xs font-semibold text-[#17362D] cursor-pointer">
                <input v-model="form.is_featured" type="checkbox" class="h-4 w-4 rounded accent-[#17362D]"> Chef's Special
              </label>
              <label class="flex items-center gap-2 text-xs font-semibold text-[#17362D] cursor-pointer">
                <input v-model="form.is_active" type="checkbox" class="h-4 w-4 rounded accent-[#17362D]"> Visible on Website
              </label>
            </div>
          </div>

          <div>
            <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Image</label>
            <input type="file" accept="image/*" @change="onFileChange" :class="inputClass">
            <img v-if="form.imagePreview" :src="form.imagePreview" alt="Menu item preview" class="mt-3 h-36 w-full rounded-2xl object-cover">
          </div>

          <div class="flex justify-end gap-3 pt-4">
            <button type="button" @click="closeModal" class="cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:bg-white">
              Cancel
            </button>
            <button type="submit" :disabled="saving" class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b] disabled:opacity-60">
              {{ saving ? 'Saving...' : editingId ? 'Update' : 'Create' }}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  </div>
</template>