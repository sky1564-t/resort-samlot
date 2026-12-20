<!-- app/pages/admin/rooms/index.vue -->
<script setup lang="ts">
import type { Room } from '~/types/room'
import AdminInventorySetup from '~/components/rooms/AdminInventorySetup.vue'

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Rooms & Villas',
})

useHead({
  title: 'Rooms & Villas | Samlot Diamond Admin',
})

const { getRooms, createRoom, updateRoom, deleteRoom } = useApi()

const { data: rooms, pending, refresh } = await useAsyncData<Room[]>(
  'admin-rooms',
  () => getRooms(),
  { default: () => [] }
)

const showModal = ref(false)
const saving = ref(false)
const editingId = ref<number | null>(null)
const errorMessage = ref('')
const inventoryRoom = ref<Room | null>(null)
const inventoryPanel = ref<HTMLElement | null>(null)
const inventoryRevision = ref(0)

// open the physical inventory panel after selecting or creating a listing.
async function openInventory(room: Room) {
  inventoryRoom.value = room
  inventoryRevision.value++
  await nextTick()
  inventoryPanel.value?.focus()
  inventoryPanel.value?.scrollIntoView({ block: 'start' })
}

const form = reactive({
  name: '',
  description: '',
  price_per_night: 0,
  total_rooms: 1,
  max_adults: 2,
  max_children: 2,
  size_sqm: 30,
  bed_type: '',
  amenitiesText: '',
  is_active: true,
  imageFile: null as File | null,
  imagePreview: '',
})

const openCreateModal = () => {
  editingId.value = null
  form.name = ''
  form.description = ''
  form.price_per_night = 0
  form.total_rooms = 1
  form.max_adults = 2
  form.max_children = 2
  form.size_sqm = 30
  form.bed_type = 'King Bed'
  form.amenitiesText = 'Free WiFi, Mountain View, Breakfast'
  form.is_active = true
  form.imageFile = null
  form.imagePreview = ''
  errorMessage.value = ''
  showModal.value = true
}

const openEditModal = (room: Room) => {
  editingId.value = room.id
  form.name = room.name
  form.description = room.description || ''
  form.price_per_night = Number(room.price_per_night)
  form.total_rooms = room.total_rooms
  form.max_adults = room.max_adults
  form.max_children = room.max_children
  form.size_sqm = room.size_sqm || 0
  form.bed_type = room.bed_type || ''
  form.amenitiesText = (room.amenities || []).join(', ')
  form.is_active = room.is_active
  form.imageFile = null
  form.imagePreview = room.cover_image || ''
  errorMessage.value = ''
  showModal.value = true
}

const onFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return
  form.imageFile = file
  form.imagePreview = URL.createObjectURL(file)
}

const handleSubmit = async () => {
  errorMessage.value = ''

  if (!form.name.trim() || form.price_per_night <= 0) {
    errorMessage.value = 'Room name and a valid nightly price are required.'
    return
  }

  const amenitiesArray = form.amenitiesText
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean)

  const formData = new FormData()
  formData.append('name', form.name.trim())
  formData.append('description', form.description.trim())
  formData.append('price_per_night', String(form.price_per_night))
  formData.append('total_rooms', String(form.total_rooms))
  formData.append('max_adults', String(form.max_adults))
  formData.append('max_children', String(form.max_children))
  formData.append('size_sqm', String(form.size_sqm || 0))
  formData.append('bed_type', form.bed_type.trim())
  formData.append('amenities', JSON.stringify(amenitiesArray))
  formData.append('is_active', String(form.is_active))
  if (form.imageFile) {
    formData.append('cover_image', form.imageFile)
  }

  saving.value = true
  try {
    let saved: Room
    const wasCreating = editingId.value === null
    if (editingId.value) {
      saved = await updateRoom(editingId.value, formData)
    } else {
      saved = await createRoom(formData)
    }
    showModal.value = false
    await refresh()
    if (wasCreating || inventoryRoom.value?.id === saved.id) await openInventory(saved)
  } catch (err: any) {
    errorMessage.value = err?.data?.detail || 'Failed to save room. Check your fields and try again.'
  } finally {
    saving.value = false
  }
}

const handleDelete = async (room: Room) => {
  if (!confirm(`Delete "${room.name}"?`)) return
  try {
    await deleteRoom(room.id)
    await refresh()
  } catch (err: any) {
    alert(err?.data?.detail || 'Cannot delete this room (it may have existing bookings).')
  }
}

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-4 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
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
              Samlot Diamond Resort Admin
            </p>
          </div>
          <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
            Rooms, Villas &amp; Camping
          </h2>
          <p class="mt-1 text-xs text-neutral-500">
            Manage accommodation types, pricing, inventory counts, and Cloudflare R2 cover images.
          </p>
        </div>

        <button
          type="button"
          @click="openCreateModal"
          class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b]"
        >
          + Add Room Type
        </button>
      </header>

      <div v-if="inventoryRoom" ref="inventoryPanel" tabindex="-1" class="scroll-mt-24 outline-none">
        <AdminInventorySetup :key="inventoryRevision" :room="inventoryRoom" @close="inventoryRoom = null" @updated="refresh()" />
      </div>

      <!-- Loading -->
      <div v-if="pending" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div v-for="n in 3" :key="n" class="h-80 animate-pulse rounded-3xl bg-white" />
      </div>

      <!-- Rooms Grid -->
      <div v-else-if="rooms.length" class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="room in rooms"
          :key="room.id"
          class="flex flex-col overflow-hidden rounded-3xl border border-[#17362D]/10 bg-white shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]"
        >
          <div class="relative h-48 w-full bg-neutral-100">
            <img
              v-if="room.cover_image"
              :src="room.cover_image"
              :alt="room.name"
              loading="lazy"
              decoding="async"
              class="h-full w-full object-cover"
            >
            <div v-else class="flex h-full items-center justify-center text-xs text-neutral-400">
              No Cover Image
            </div>
            <span
              :class="[
                'absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] font-semibold uppercase tracking-wider',
                room.is_active
                  ? 'bg-emerald-900/90 text-emerald-100'
                  : 'bg-neutral-800/85 text-neutral-300',
              ]"
            >
              {{ room.is_active ? 'Active' : 'Hidden' }}
            </span>
          </div>

          <div class="flex flex-1 flex-col p-5">
            <div class="mb-1 flex items-start justify-between gap-2">
              <h3 class="font-['Cinzel'] text-lg font-semibold text-[#17362D]">
                {{ room.name }}
              </h3>
              <span class="shrink-0 font-['Cinzel'] text-base font-bold text-[#C8A45D]">
                ${{ Number(room.price_per_night) }}<span class="font-['Inter'] text-xs font-normal text-neutral-400">/n</span>
              </span>
            </div>

            <p class="mb-3 text-xs text-neutral-500">
              {{ room.bed_type || 'Standard' }} • {{ room.max_adults }}A / {{ room.max_children }}C • {{ room.size_sqm || '-' }} m² • {{ room.total_rooms }} unit(s)
            </p>

            <p class="mb-4 flex-1 text-xs leading-relaxed text-neutral-600 line-clamp-2">
              {{ room.description || 'No description.' }}
            </p>

            <p class="mb-2 text-xs font-medium" :class="room.is_active && !room.inventory_reconciled ? 'text-amber-900' : 'text-[#17362D]'">
              {{ !room.is_active ? 'Listing inactive' : room.inventory_reconciled ? 'Online booking enabled' : 'Inventory needs setup' }}
            </p>
            <div class="flex flex-wrap items-center gap-2 border-t border-neutral-100 pt-4">
              <button type="button" class="min-h-9 rounded-full border border-[#17362D]/20 px-3 text-xs font-semibold" @click="openInventory(room)">
                Inventory
              </button>
              <button
                type="button"
                @click="openEditModal(room)"
                class="flex-1 cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:border-[#17362D] hover:bg-white"
              >
                Edit
              </button>
              <button
                type="button"
                @click="handleDelete(room)"
                class="cursor-pointer rounded-full border border-red-200 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-red-600 transition hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>
        </article>
      </div>

      <!-- Empty State -->
      <div
        v-else
        class="rounded-[2rem] border border-dashed border-[#17362D]/20 bg-white p-12 text-center"
      >
        <p class="font-['Cinzel'] text-lg font-medium text-[#17362D]">No rooms added yet</p>
        <p class="mt-1 text-xs text-neutral-500">Add your first room, villa, or camping unit to get started.</p>
        <button
          type="button"
          @click="openCreateModal"
          class="mt-5 cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#1f473b]"
        >
          Add First Room
        </button>
      </div>
    </div>

    <!-- Create / Edit Modal -->
    <div
      v-if="showModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      @click.self="showModal = false"
    >
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-2xl">
        <div class="mb-5 flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Accommodation Setup
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
              {{ editingId ? 'Edit Room Type' : 'Add Room Type' }}
            </h3>
          </div>
          <button
            type="button"
            @click="showModal = false"
            class="cursor-pointer text-lg leading-none text-neutral-400 hover:text-[#17362D]"
          >
            ✕
          </button>
        </div>

        <div v-if="errorMessage" class="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {{ errorMessage }}
        </div>

        <form @submit.prevent="handleSubmit" class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Room Name
              </label>
              <input
                v-model="form.name"
                type="text"
                required
                placeholder="e.g. White Camping"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Price Per Night ($)
              </label>
              <input
                v-model.number="form.price_per_night"
                type="number"
                step="0.01"
                min="1"
                required
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Total Units Available
              </label>
              <input
                v-model.number="form.total_rooms"
                type="number"
                min="1"
                required
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Max Adults
              </label>
              <input
                v-model.number="form.max_adults"
                type="number"
                min="1"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Max Children
              </label>
              <input
                v-model.number="form.max_children"
                type="number"
                min="0"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Bed Type
              </label>
              <input
                v-model="form.bed_type"
                type="text"
                placeholder="e.g. King Bed"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Size (m²)
              </label>
              <input
                v-model.number="form.size_sqm"
                type="number"
                min="0"
                :class="inputClass"
              >
            </div>

            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Description
              </label>
              <textarea
                v-model="form.description"
                rows="3"
                :class="[inputClass, 'resize-none']"
              />
            </div>

            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Amenities (comma-separated)
              </label>
              <input
                v-model="form.amenitiesText"
                type="text"
                placeholder="Free WiFi, Air Conditioning, Mountain View"
                :class="inputClass"
              >
            </div>

            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Cover Image {{ editingId ? '(leave empty to keep current)' : '' }}
              </label>
              <input
                type="file"
                accept="image/*"
                @change="onFileChange"
                :class="inputClass"
              >
              <img
                v-if="form.imagePreview"
                :src="form.imagePreview"
                alt="Preview"
                class="mt-3 h-40 w-full rounded-2xl border border-neutral-200 object-cover"
              >
            </div>

            <div class="sm:col-span-2">
              <label class="flex cursor-pointer items-center gap-2.5 text-xs font-semibold text-[#17362D]">
                <input v-model="form.is_active" type="checkbox" class="h-4 w-4 rounded accent-[#17362D]">
                <span>Visible on Public Website</span>
              </label>
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-4">
            <button
              type="button"
              @click="showModal = false"
              class="cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="saving"
              class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b] disabled:opacity-60"
            >
              {{ saving ? 'Saving...' : editingId ? 'Update Room' : 'Create Room' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
