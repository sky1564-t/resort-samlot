<script setup lang="ts">
import { ref, onMounted } from 'vue'

definePageMeta({
  layout: 'admin',
})

interface OurFoodItem {
  id: number
  title: string
  description: string
  image: string | null
  url: string
  media_url: string
  order: number
  is_active: boolean
  created_at: string
}

const { getOurFood, uploadOurFood, updateOurFood, deleteOurFood } = useApi()
const R2_URL = 'https://pub-0c542abde828459785e3d8da1a74270d.r2.dev'

const items = ref<OurFoodItem[]>([])
const loading = ref(true)
const saving = ref(false)
const errorMsg = ref('')

// Modal & Form State
const showModal = ref(false)
const isEditing = ref(false)
const editingId = ref<number | null>(null)
const selectedFile = ref<File | null>(null)
const previewUrl = ref('')

const form = ref({
  title: '',
  description: '',
  order: 0,
  is_active: true,
})

const normalizeUrl = (raw?: string | null): string => {
  if (!raw) return ''
  let url = raw.trim()
  while (url.startsWith('https://https://')) url = url.replace('https://https://', 'https://')
  if (url.startsWith('https//')) url = url.replace('https//', 'https://')
  if (/^https?:\/\//i.test(url)) return url
  return `${R2_URL}/${url.replace(/^\/+/, '')}`
}

const fetchItems = async () => {
  loading.value = true
  errorMsg.value = ''
  try {
    const list: any[] = await getOurFood(true)
    items.value = list.map((item: any) => ({
      ...item,
      url: normalizeUrl(item.url || item.media_url || item.image),
    }))
  } catch (err: any) {
    errorMsg.value = err?.data?.detail || 'Failed to load Our Food gallery.'
  } finally {
    loading.value = false
  }
}

const openCreateModal = () => {
  isEditing.value = false
  editingId.value = null
  selectedFile.value = null
  previewUrl.value = ''
  form.value = {
    title: '',
    description: '',
    order: items.value.length,
    is_active: true,
  }
  showModal.value = true
}

const openEditModal = (item: OurFoodItem) => {
  isEditing.value = true
  editingId.value = item.id
  selectedFile.value = null
  previewUrl.value = item.url
  form.value = {
    title: item.title || '',
    description: item.description || '',
    order: item.order ?? 0,
    is_active: item.is_active ?? true,
  }
  showModal.value = true
}

const onFileChange = (event: Event) => {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  selectedFile.value = file
  previewUrl.value = URL.createObjectURL(file)
}

const saveItem = async () => {
  if (!isEditing.value && !selectedFile.value) {
    errorMsg.value = 'Please select an image to upload.'
    return
  }

  saving.value = true
  errorMsg.value = ''

  try {
    const formData = new FormData()
    formData.append('title', form.value.title)
    formData.append('description', form.value.description)
    formData.append('order', String(form.value.order))
    formData.append('is_active', String(form.value.is_active))
    if (selectedFile.value) {
      formData.append('image', selectedFile.value)
    }

    if (isEditing.value && editingId.value !== null) {
      await updateOurFood(editingId.value, formData)
    } else {
      await uploadOurFood(formData)
    }

    showModal.value = false
    await fetchItems()
  } catch (err: any) {
    errorMsg.value = err?.data?.detail || 'Failed to save photo.'
  } finally {
    saving.value = false
  }
}

const deleteItem = async (id: number) => {
  if (!confirm('Delete this photo from Our Food?')) return
  try {
    await deleteOurFood(id)
    items.value = items.value.filter((item) => item.id !== id)
  } catch (err: any) {
    errorMsg.value = err?.data?.detail || 'Failed to delete photo.'
  }
}

onMounted(fetchItems)
</script>

<template>
  <div class="p-6 max-w-7xl mx-auto">
    <!-- Top Header -->
    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
      <div>
        <p class="text-xs font-semibold uppercase tracking-[3px] text-[#D4AF37]">
          CMS Management
        </p>
        <h1 class="text-2xl font-bold text-neutral-900 mt-1">
          Our Food Resort Gallery
        </h1>
      </div>

      <button
        type="button"
        @click="openCreateModal"
        class="inline-flex items-center justify-center gap-2 rounded-xl bg-[#1D3527] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[#15281d] active:scale-95"
      >
        <span>+ Add Food Photo</span>
      </button>
    </div>

    <!-- Error Banner -->
    <div
      v-if="errorMsg"
      class="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
    >
      {{ errorMsg }}
    </div>

    <!-- Loading Grid -->
    <div v-if="loading" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
      <div
        v-for="n in 3"
        :key="n"
        class="h-80 animate-pulse rounded-2xl bg-neutral-200"
      />
    </div>

    <!-- Cards Grid -->
    <div
      v-else-if="items.length"
      class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >
      <div
        v-for="item in items"
        :key="item.id"
        class="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition hover:shadow-md"
      >
        <!-- Image Preview -->
        <div class="relative h-56 w-full bg-neutral-100">
          <img
            v-if="item.url"
            :src="item.url"
            :alt="item.title || 'Our Food'"
            class="h-full w-full object-cover"
          />
          <div
            v-else
            class="flex h-full w-full items-center justify-center text-sm text-neutral-400"
          >
            No Image
          </div>

          <span
            :class="
              item.is_active
                ? 'bg-emerald-100 text-emerald-800'
                : 'bg-neutral-200 text-neutral-600'
            "
            class="absolute top-3 right-3 rounded-full px-3 py-1 text-xs font-semibold"
          >
            {{ item.is_active ? 'Active' : 'Hidden' }}
          </span>
        </div>

        <!-- Card Body -->
        <div class="p-5">
          <div class="flex items-start justify-between gap-2">
            <h3 class="text-lg font-bold text-neutral-900 truncate">
              {{ item.title || `Food Photo #${item.id}` }}
            </h3>
            <span class="text-xs font-semibold text-neutral-500 shrink-0">
              Order #{{ item.order }}
            </span>
          </div>

          <p class="mt-2 text-sm text-neutral-500 line-clamp-2 min-h-[40px]">
            {{ item.description || 'No description.' }}
          </p>

          <!-- Actions -->
          <div class="mt-4 pt-4 border-t border-neutral-100 flex items-center gap-3">
            <button
              type="button"
              @click="openEditModal(item)"
              class="flex-1 rounded-xl border border-neutral-300 bg-white py-2 text-sm font-semibold text-neutral-800 transition hover:bg-neutral-50"
            >
              Edit
            </button>
            <button
              type="button"
              @click="deleteItem(item.id)"
              class="rounded-xl border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-600 transition hover:bg-red-50"
            >
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- Empty State -->
    <div
      v-else
      class="rounded-2xl border border-dashed border-neutral-300 bg-white py-16 text-center"
    >
      <p class="text-neutral-500 text-sm">No food photos uploaded yet.</p>
      <button
        type="button"
        @click="openCreateModal"
        class="mt-4 rounded-xl bg-[#1D3527] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#15281d]"
      >
        Upload First Photo
      </button>
    </div>

    <!-- Upload / Edit Modal -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
    >
      <div class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div class="flex items-center justify-between mb-5">
          <h2 class="text-lg font-bold text-neutral-900">
            {{ isEditing ? 'Edit Food Photo' : 'Add Food Photo' }}
          </h2>
          <button
            type="button"
            @click="showModal = false"
            class="text-neutral-400 hover:text-neutral-700 text-xl leading-none"
          >
            &times;
          </button>
        </div>

        <form @submit.prevent="saveItem" class="space-y-4">
          <!-- Image Upload & Preview -->
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-2">
              Image
            </label>
            <div
              v-if="previewUrl"
              class="mb-3 h-44 w-full overflow-hidden rounded-xl border border-neutral-200 bg-neutral-100"
            >
              <img :src="previewUrl" alt="Preview" class="h-full w-full object-cover" />
            </div>
            <input
              type="file"
              accept="image/*"
              @change="onFileChange"
              class="block w-full text-sm text-neutral-600 file:mr-4 file:rounded-lg file:border-0 file:bg-[#1D3527]/10 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-[#1D3527] hover:file:bg-[#1D3527]/20"
            />
          </div>

          <!-- Title -->
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1">
              Title
            </label>
            <input
              v-model="form.title"
              type="text"
              placeholder="e.g. Khmer Amok Dining"
              class="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#1D3527] focus:outline-none"
            />
          </div>

          <!-- Description -->
          <div>
            <label class="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1">
              Description
            </label>
            <textarea
              v-model="form.description"
              rows="2"
              placeholder="Optional caption..."
              class="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#1D3527] focus:outline-none"
            />
          </div>

          <!-- Order & Active -->
          <div class="grid grid-cols-2 gap-4 items-center">
            <div>
              <label class="block text-xs font-semibold uppercase tracking-wider text-neutral-600 mb-1">
                Display Order
              </label>
              <input
                v-model.number="form.order"
                type="number"
                min="0"
                class="w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:border-[#1D3527] focus:outline-none"
              />
            </div>

            <label class="flex items-center gap-2.5 pt-5 cursor-pointer">
              <input
                v-model="form.is_active"
                type="checkbox"
                class="h-4 w-4 rounded border-neutral-300 text-[#1D3527] focus:ring-[#1D3527]"
              />
              <span class="text-sm font-medium text-neutral-700">Active on Website</span>
            </label>
          </div>

          <!-- Submit Buttons -->
          <div class="pt-4 flex justify-end gap-3 border-t border-neutral-100">
            <button
              type="button"
              @click="showModal = false"
              class="rounded-xl border border-neutral-300 px-4 py-2.5 text-sm font-semibold text-neutral-700 hover:bg-neutral-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="rounded-xl bg-[#1D3527] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#15281d] disabled:opacity-50"
            >
              {{ saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Upload Photo' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>