<!-- app/pages/admin/guests/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Guests Directory',
})

interface GuestRecord {
  id: number
  first_name: string
  last_name: string
  email: string
  phone: string
  nationality: string
  created_at?: string
}

const { client } = useApi()
const searchQuery = ref('')

const { data: guests, pending, refresh } = await useAsyncData<GuestRecord[]>(
  'admin-guests',
  async () => {
    try {
      const res: any = await client('/guests/')
      return Array.isArray(res) ? res : (res?.results || [])
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const filteredGuests = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return guests.value
  return guests.value.filter((g) =>
    [g.first_name, g.last_name, g.email, g.phone, g.nationality]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q))
  )
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Guests Directory</h2>
        <p class="text-sm text-slate-500">Registered and past resort guests.</p>
      </div>
      <div class="flex items-center gap-2">
        <input
          v-model="searchQuery"
          type="search"
          placeholder="Search name, phone, email..."
          class="w-64 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
        >
        <button
          type="button"
          @click="refresh()"
          class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
        >
          Refresh
        </button>
      </div>
    </div>

    <div class="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b border-slate-200 bg-slate-50 text-slate-600">
            <tr>
              <th class="px-5 py-3 font-medium">Guest Name</th>
              <th class="px-5 py-3 font-medium">Phone</th>
              <th class="px-5 py-3 font-medium">Email</th>
              <th class="px-5 py-3 font-medium">Nationality</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="pending">
              <td colspan="4" class="px-5 py-8 text-center text-slate-400">Loading guests...</td>
            </tr>
            <tr v-else-if="!filteredGuests.length">
              <td colspan="4" class="px-5 py-8 text-center text-slate-400">No guest records found.</td>
            </tr>
            <tr v-for="g in filteredGuests" :key="g.id" class="hover:bg-slate-50">
              <td class="px-5 py-3 font-medium text-slate-900">
                {{ `${g.first_name || ''} ${g.last_name || ''}`.trim() || 'Guest' }}
              </td>
              <td class="px-5 py-3 text-slate-600">{{ g.phone || '-' }}</td>
              <td class="px-5 py-3 text-slate-600">{{ g.email || '-' }}</td>
              <td class="px-5 py-3 text-slate-600">{{ g.nationality || '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>