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
  getRestaurantItems,
  createRestaurantItem,
  updateRestaurantItem,
  deleteRestaurantItem,
} = useApi()

const { data: items, pending, refresh } = await useAsyncData<RestaurantItem[]>(
  'admin-restaurant',
  async () => {
    const res: any = await getRestaurantItems()
    return Array.isArray(res) ? res : (res?.results || [])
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

const showModal = ref(false)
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

const openCreateModal = () => {
  revokePreviewUrl()
  editingId.value = null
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

const openEditModal = (item: RestaurantItem) => {
  revokePreviewUrl()
  editingId.value = item.id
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

const handleSubmit = async () => {
  errorMessage.value = ''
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

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-3.5 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] px-4 py-8 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Header -->
      <header class="flex flex-wrap items-center justify-between gap-4 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-xs sm:p-8">
        <div>
          <div class="mb-1.5 flex items-center gap-2.5">
            <span class="h-px w-7 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-[#9E7C38]">
              Samlot Diamond Resort Admin
            </p>
          </div>
          <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
            Dining &amp; Orchards Menu
          </h2>
          <p class="mt-1 text-xs text-neutral-500">
            Manage dining sets, orchard harvests, pricing, lead times, order info, and R2 photos.
          </p>
        </div>

        <button
          type="button"
          @click="openCreateModal"
          class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b]"
        >
          + Add Menu Item
        </button>
      </header>

      <div v-if="pageError" class="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
        {{ pageError }}
      </div>

      <div v-if="pending" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 3" :key="n" class="h-72 animate-pulse rounded-3xl bg-white" />
      </div>

      <div v-else-if="items.length" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="item in items"
          :key="item.id"
          class="flex flex-col overflow-hidden rounded-3xl border border-[#17362D]/10 bg-white shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]"
        >
          <div class="relative h-48 bg-neutral-100">
            <img
              v-if="getItemImage(item)"
              :src="getItemImage(item)"
              :alt="item.name"
              loading="lazy"
              decoding="async"
              class="h-full w-full object-cover"
            >
            <span class="absolute left-3 top-3 rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#17362D] shadow-xs">
              {{ formatCategory(item.category) }}
            </span>
            <span
              v-if="item.is_featured"
              class="absolute right-3 top-3 rounded-full bg-[#D4AF37] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#17362D]"
            >
              Featured
            </span>
            <span
              v-if="!item.is_active"
              class="absolute bottom-3 left-3 rounded-full bg-neutral-900/85 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white"
            >
              Hidden
            </span>
            <span
              v-if="item.availability"
              :class="[
                'absolute bottom-3 right-3 rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider',
                item.availability === 'Seasonal'
                  ? 'bg-[#17362D] text-[#D4AF37]'
                  : 'bg-emerald-50 text-[#17362D]',
              ]"
            >
              {{ item.availability }}
            </span>
          </div>

          <div class="flex flex-1 flex-col p-5">
            <div class="mb-2 flex items-start justify-between gap-2">
              <h3 class="font-['Cinzel'] text-base font-semibold text-[#17362D]">{{ item.name }}</h3>
              <span class="shrink-0 font-['Cinzel'] text-base font-bold text-[#C8A45D]">${{ Number(item.price).toFixed(2) }}</span>
            </div>

            <p class="mb-3 text-xs leading-relaxed text-neutral-600 line-clamp-2">{{ item.description }}</p>

            <!-- Order Information Block -->
            <div class="mb-4 flex-1 rounded-2xl border border-[#17362D]/10 bg-[#FAF9F6] p-3 text-xs space-y-1.5">
              <div class="flex items-center justify-between text-neutral-600">
                <span>Min. Order</span>
                <strong class="text-[#17362D]">{{ Math.max(1, Number(item.min_order || 1)) }} item(s)</strong>
              </div>
              <div v-if="item.lead_time" class="flex items-center justify-between text-neutral-600">
                <span>Lead Time</span>
                <strong class="text-[#17362D]">{{ item.lead_time }}</strong>
              </div>
              <div v-if="Number(item.est_cost) > 0" class="flex items-center justify-between text-neutral-600">
                <span>Est. Cost</span>
                <strong class="text-[#17362D]">${{ Number(item.est_cost).toFixed(2) }}</strong>
              </div>
              <p v-if="item.order_info" class="border-t border-neutral-200/70 pt-1.5 text-[11px] leading-relaxed text-neutral-600">
                <span class="font-semibold text-[#9E7C38]">Order Info:</span> {{ item.order_info }}
              </p>
            </div>

            <div class="flex gap-2 border-t border-neutral-100 pt-4">
              <button
                type="button"
                @click="openEditModal(item)"
                class="flex-1 cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:border-[#17362D] hover:bg-white"
              >
                Edit
              </button>
              <button
                type="button"
                :disabled="deletingId === item.id"
                @click="handleDelete(item)"
                class="cursor-pointer rounded-full border border-red-200 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-red-600 transition hover:bg-red-50 disabled:opacity-50"
              >
                {{ deletingId === item.id ? 'Deleting...' : 'Delete' }}
              </button>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="rounded-[2rem] border border-dashed border-[#17362D]/20 bg-white p-12 text-center text-sm text-neutral-500">
        No menu items added yet.
      </div>
    </div>

    <!-- Modal -->
    <div v-if="showModal" class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs">
      <div class="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-2xl">
        <div class="mb-5 flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Menu &amp; Order Details
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
              {{ editingId ? 'Edit Menu Item' : 'Add Menu Item' }}
            </h3>
          </div>
          <button type="button" @click="closeModal" class="cursor-pointer text-lg leading-none text-neutral-400 hover:text-[#17362D]">✕</button>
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
              <select v-model="form.category" :class="inputClass">
                <option v-for="c in categories" :key="c.value" :value="c.value">{{ c.label }}</option>
              </select>
            </div>
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Availability</label>
              <select v-model="form.availability" :class="inputClass">
                <option v-for="opt in availabilityOptions" :key="opt" :value="opt">{{ opt }}</option>
              </select>
            </div>
          </div>

          <div class="grid grid-cols-3 gap-3">
            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">Price ($)</label>
              <input v-model.number="form.price" type="number" step="0.01" min="0.01" required :class="inputClass">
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
            <img v-if="form.imagePreview" :src="form.imagePreview" class="mt-3 h-36 w-full rounded-2xl object-cover">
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
    </div>
  </div>
</template>