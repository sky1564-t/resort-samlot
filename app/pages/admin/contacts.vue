<!-- app/pages/admin/contacts/index.vue -->
<script setup lang="ts">
import type { CustomerOrderRecord } from '~/composables/useApi'

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Contact Inquiries',
})

useHead({
  title: 'Contact Inquiries | Samlot Diamond Admin',
})

interface ContactInquiry extends CustomerOrderRecord {
  id: number
  name: string
  phone: string
  email: string
  inquiry: string
  check_in: string | null
  check_out: string | null
  message: string
  status: 'new' | 'read' | 'replied' | 'archived'
  created_at: string
}

const { getContacts, updateContactStatus, deleteContact } = useApi()

const { data: contacts, pending, refresh } = await useAsyncData<ContactInquiry[]>(
  'admin-contacts',
  async () => {
    const res: any = await getContacts()
    return Array.isArray(res) ? res : (res?.results || [])
  },
  { default: () => [] }
)

const statusFilter = ref<'all' | ContactInquiry['status']>('all')
const searchQuery = ref('')
const copiedId = ref<number | null>(null)

const statusCounts = computed(() => {
  const counts = { all: contacts.value.length, new: 0, read: 0, replied: 0, archived: 0 }
  for (const row of contacts.value) {
    if (row.status in counts) {
      counts[row.status] += 1
    }
  }
  return counts
})

const filteredContacts = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return contacts.value.filter((item) => {
    const matchesStatus = statusFilter.value === 'all' || item.status === statusFilter.value
    if (!matchesStatus) return false
    if (!q) return true

    const text = [
      item.name,
      item.phone,
      item.email,
      item.inquiry,
      item.message,
      item.check_in,
      item.check_out,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return text.includes(q)
  })
})

const isOrderInquiry = (item: ContactInquiry) => {
  const combined = `${item.inquiry || ''} ${item.message || ''}`.toLowerCase()
  return Array.isArray(item.items) || combined.includes('order') || combined.includes('cart')
}

const formatDateTime = (raw?: string) => {
  if (!raw) return '—'
  const d = new Date(raw)
  if (Number.isNaN(d.getTime())) return raw
  return d.toLocaleString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

const statusBadge = (status: string) => {
  const styles: Record<string, string> = {
    new: 'bg-amber-100 text-amber-800',
    read: 'bg-sky-100 text-sky-800',
    replied: 'bg-emerald-900/10 text-[#17362D]',
    archived: 'bg-neutral-100 text-neutral-600',
  }
  return styles[status] || 'bg-neutral-100 text-neutral-700'
}

const changeStatus = async (item: ContactInquiry, status: string) => {
  await updateContactStatus(item.id, status)
  await refresh()
}

const removeContact = async (item: ContactInquiry) => {
  if (!confirm(`Delete inquiry from "${item.name}"?`)) return
  await deleteContact(item.id)
  await refresh()
}

const copyContactSummary = async (item: ContactInquiry) => {
  if (!import.meta.client || !navigator.clipboard) return
  const summary = [
    `Name: ${item.name || '-'}`,
    `Phone: ${item.phone || '-'}`,
    `Email: ${item.email || '-'}`,
    `Topic: ${item.inquiry || 'General Inquiry'}`,
    item.check_in || item.check_out
      ? `Dates: ${item.check_in || '-'} to ${item.check_out || '-'}`
      : null,
    `Message: ${item.message || '-'}`,
  ]
    .filter(Boolean)
    .join('\n')

  await navigator.clipboard.writeText(summary)
  copiedId.value = item.id
  setTimeout(() => {
    if (copiedId.value === item.id) copiedId.value = null
  }, 1800)
}

const inputClass =
  'w-full rounded-xl border border-neutral-200 bg-[#FAF9F6] px-4 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] px-4 py-8 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Page Header -->
      <header class="flex flex-col gap-4 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-xs sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <div class="mb-1.5 flex items-center gap-2.5">
            <span class="h-px w-7 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-[#9E7C38]">
              Samlot Diamond Resort Admin
            </p>
          </div>
          <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
            Contact Inquiries
          </h2>
          <p class="mt-1 text-xs text-neutral-500">
            Clear view of guest messages, contact details, stay dates, and order requests.
          </p>
        </div>

        <button
          type="button"
          @click="refresh()"
          class="cursor-pointer self-start rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:border-[#17362D] hover:bg-white sm:self-auto"
        >
          Refresh List
        </button>
      </header>

      <!-- Quick Status Summary -->
      <div class="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Total</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">{{ statusCounts.all }}</p>
        </div>
        <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-amber-700">New</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-amber-700">{{ statusCounts.new }}</p>
        </div>
        <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-sky-700">Read</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-sky-700">{{ statusCounts.read }}</p>
        </div>
        <div class="rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-[#17362D]">Replied</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">{{ statusCounts.replied }}</p>
        </div>
        <div class="col-span-2 sm:col-span-1 rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Archived</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-neutral-600">{{ statusCounts.archived }}</p>
        </div>
      </div>

      <!-- Search & Filter Bar -->
      <div class="flex flex-col gap-3 rounded-2xl border border-[#17362D]/10 bg-white p-4 shadow-xs md:flex-row md:items-center md:justify-between">
        <div class="flex flex-wrap gap-2">
          <button
            v-for="tab in (['all', 'new', 'read', 'replied', 'archived'] as const)"
            :key="tab"
            type="button"
            @click="statusFilter = tab"
            :class="[
              'cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold uppercase tracking-wider transition',
              statusFilter === tab
                ? 'bg-[#17362D] text-[#D4AF37]'
                : 'bg-[#FAF9F6] text-neutral-600 hover:text-[#17362D]',
            ]"
          >
            {{ tab }}
          </button>
        </div>

        <div class="w-full md:w-80">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Search name, phone, email, message..."
            :class="inputClass"
          >
        </div>
      </div>

      <!-- Loading -->
      <div
        v-if="pending"
        class="rounded-[2rem] border border-[#17362D]/10 bg-white p-10 text-center text-sm text-neutral-400 shadow-xs"
      >
        Loading contact inquiries...
      </div>

      <!-- Empty State -->
      <div
        v-else-if="!filteredContacts.length"
        class="rounded-[2rem] border border-dashed border-[#17362D]/20 bg-white p-12 text-center text-sm text-neutral-500"
      >
        No matching contact inquiries found.
      </div>

      <!-- Inquiry Cards -->
      <div v-else class="space-y-4">
        <article
          v-for="item in filteredContacts"
          :key="item.id"
          class="rounded-3xl border border-[#17362D]/10 bg-white p-5 sm:p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]"
        >
          <!-- Top Row: Guest Name, Badges & Actions -->
          <div class="flex flex-col gap-4 border-b border-neutral-100 pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div class="space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <h3 class="font-['Cinzel'] text-lg font-semibold text-[#17362D]">
                  {{ item.name || 'Guest' }}
                </h3>

                <span class="rounded-full bg-[#FAF9F6] px-3 py-0.5 text-xs font-semibold text-[#17362D] ring-1 ring-[#17362D]/15">
                  {{ item.inquiry || 'General Inquiry' }}
                </span>

                <span
                  v-if="isOrderInquiry(item)"
                  class="rounded-full bg-[#D4AF37]/20 px-3 py-0.5 text-xs font-semibold text-[#9E7C38]"
                >
                  Order Request
                </span>

                <span :class="['rounded-full px-3 py-0.5 text-xs font-semibold capitalize', statusBadge(item.status)]">
                  {{ item.status }}
                </span>
              </div>

              <p class="text-xs text-neutral-500">
                Received: <strong class="font-medium text-neutral-700">{{ formatDateTime(item.created_at) }}</strong>
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                @click="copyContactSummary(item)"
                class="cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-3.5 py-2 text-xs font-semibold text-[#17362D] transition hover:border-[#17362D] hover:bg-white"
              >
                {{ copiedId === item.id ? 'Copied!' : 'Copy Info' }}
              </button>

              <select
                :value="item.status"
                @change="changeStatus(item, ($event.target as HTMLSelectElement).value)"
                class="cursor-pointer rounded-xl border border-neutral-200 bg-[#FAF9F6] px-3 py-2 text-xs font-semibold text-[#17362D] outline-none transition focus:border-[#17362D] focus:bg-white"
              >
                <option value="new">New</option>
                <option value="read">Read</option>
                <option value="replied">Replied</option>
                <option value="archived">Archived</option>
              </select>

              <button
                type="button"
                @click="removeContact(item)"
                class="cursor-pointer rounded-full border border-red-200 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-red-600 transition hover:bg-red-50"
              >
                Delete
              </button>
            </div>
          </div>

          <!-- Middle Row: Clear Contact Details Grid -->
          <div class="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
            <div class="rounded-2xl bg-[#FAF9F6] px-4 py-3">
              <span class="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Phone</span>
              <a
                v-if="item.phone"
                :href="`tel:${item.phone}`"
                class="mt-0.5 inline-block font-semibold text-[#17362D] hover:underline"
              >
                {{ item.phone }}
              </a>
              <span v-else class="mt-0.5 inline-block text-neutral-500">Not provided</span>
            </div>

            <div class="rounded-2xl bg-[#FAF9F6] px-4 py-3">
              <span class="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Email</span>
              <a
                v-if="item.email"
                :href="`mailto:${item.email}`"
                class="mt-0.5 inline-block font-semibold text-[#17362D] hover:underline break-all"
              >
                {{ item.email }}
              </a>
              <span v-else class="mt-0.5 inline-block text-neutral-500">Not provided</span>
            </div>

            <div class="rounded-2xl bg-[#FAF9F6] px-4 py-3">
              <span class="block text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Requested Dates</span>
              <span class="mt-0.5 inline-block font-semibold text-[#17362D]">
                {{ item.check_in || item.check_out ? `${item.check_in || '-'} → ${item.check_out || '-'}` : 'No dates specified' }}
              </span>
            </div>
          </div>

          <!-- Bottom Row: Message / Order Notes -->
          <div class="mt-4 rounded-2xl border border-[#17362D]/8 bg-[#FAF9F6] p-4">
            <p class="mb-1 text-[10px] font-semibold uppercase tracking-wider text-[#9E7C38]">
              Guest Message &amp; Details
            </p>
            <p class="whitespace-pre-line text-sm leading-relaxed text-neutral-800">
              {{ item.message || 'No message provided.' }}
            </p>
          </div>
        </article>
      </div>
    </div>
  </div>
</template>