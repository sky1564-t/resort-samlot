<script setup lang="ts">
import type { PaginatedResponse } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Guests Directory' })
interface GuestRecord { id: number; first_name: string; last_name: string; email: string; phone: string; nationality: string }
interface Stay { booking_code: string; check_in: string; check_out: string; status: string; payment_status: string; total_amount: string }
const route = useRoute()
const { client } = useApi()
const search = ref('')
const term = ref('')
const page = ref(1)
const { data: guests, pending, error, refresh } = await useAsyncData('admin-guest-directory', () =>
  client<PaginatedResponse<GuestRecord>>('/guests/', { query: { search: term.value || undefined, page: page.value } }),
  { watch: [term, page] },
)
const profile = ref<GuestRecord>()
const history = ref<PaginatedResponse<Stay>>()
const historyPage = ref(1)
const historyError = ref('')
const dialog = ref<HTMLDialogElement>()
let currentProfile = 0
const name = (guest: GuestRecord) => `${guest.first_name} ${guest.last_name}`.trim() || guest.email || 'Guest profile'

function searchGuests() {
  page.value = 1
  term.value = search.value.trim()
}

async function openProfile(id: number, pageNumber = 1) {
  const version = ++currentProfile
  historyError.value = ''
  historyPage.value = pageNumber
  if (profile.value?.id !== id) profile.value = undefined
  history.value = undefined
  if (!dialog.value?.open) dialog.value?.showModal()
  try {
    const [guest, reservations] = await Promise.all([
      client<GuestRecord>(`/guests/${id}/`),
      client<PaginatedResponse<Stay>>(`/guests/${id}/history/`, { query: { page: pageNumber } }),
    ])
    if (version !== currentProfile) return
    profile.value = guest
    history.value = reservations
  } catch {
    if (version === currentProfile) historyError.value = 'The guest profile or history could not be loaded.'
  }
}

function followProfileLink() {
  const id = Number(route.query.profile)
  if (Number.isSafeInteger(id) && id > 0) void openProfile(id)
}

onMounted(followProfileLink)
watch(() => route.query.profile, followProfileLink)
onBeforeUnmount(() => { currentProfile++ })
</script>

<template>
  <div class="space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Guest directory</h1>
      <NuxtLink to="/admin/reception" class="rounded-lg border border-[#17362D]/20 bg-white px-3 py-2 text-sm font-semibold">Reception</NuxtLink>
    </header>
    <form aria-label="Search guest profiles" class="flex flex-wrap items-center gap-2 rounded-xl border border-[#17362D]/10 bg-[#F7F5EE] p-3" @submit.prevent="searchGuests">
      <input v-model="search" type="search" aria-label="Name, phone or email" placeholder="Search name, phone or email" class="min-w-0 flex-1 rounded-lg border border-[#17362D]/20 bg-white px-3 py-2 text-sm">
      <button type="submit" class="rounded-lg bg-[#17362D] px-4 py-2 text-sm font-semibold text-white">Search</button>
    </form>
    <p v-if="error" role="alert" class="rounded-lg bg-red-50 p-3 text-sm text-red-900">Guest records could not be loaded. <button type="button" class="underline" @click="refresh()">Retry</button></p>
    <p v-else-if="pending" role="status" class="rounded-xl bg-white p-5 text-sm">Loading guest profiles...</p>
    <p v-else-if="!guests?.results.length" class="rounded-xl border border-dashed bg-white p-5 text-sm">No matching guest profiles.</p>
    <ul v-else class="divide-y divide-[#17362D]/10 rounded-xl border border-[#17362D]/10 bg-white">
      <li v-for="guest in guests.results" :key="guest.id" class="flex flex-wrap items-center justify-between gap-3 p-4">
        <div class="min-w-0"><h2 class="break-words font-semibold">{{ name(guest) }}</h2><p class="break-words text-sm">{{ [guest.email, guest.phone, guest.nationality].filter(Boolean).join(' / ') }}</p></div>
        <button type="button" class="rounded-lg border border-[#17362D]/20 px-3 py-2 text-sm font-semibold" @click="openProfile(guest.id)">Profile and stays</button>
      </li>
    </ul>
    <nav v-if="guests?.next || guests?.previous" aria-label="Guest pages" class="flex justify-end gap-3 text-sm">
      <button type="button" :disabled="pending || !guests?.previous" class="underline disabled:opacity-50" @click="page--">Previous</button><span>Page {{ page }}</span><button type="button" :disabled="pending || !guests?.next" class="underline disabled:opacity-50" @click="page++">Next</button>
    </nav>
    <dialog ref="dialog" aria-labelledby="guest-profile" class="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-lg overflow-auto bg-white p-5 text-[#17362D] shadow-xl backdrop:bg-black/45">
      <header class="flex items-center justify-between gap-3"><h2 id="guest-profile" class="font-['Cinzel'] text-xl">{{ profile ? name(profile) : 'Guest profile' }}</h2><button type="button" autofocus class="rounded-lg border border-[#17362D]/20 px-3 py-2 text-sm" @click="dialog?.close()">Close</button></header>
      <p v-if="profile" class="mt-2 break-words text-sm">{{ [profile.email, profile.phone, profile.nationality].filter(Boolean).join(' / ') }}</p>
      <h3 class="mt-6 font-semibold">Linked reservations</h3>
      <p v-if="historyError" role="alert" class="mt-2 text-sm text-red-900">{{ historyError }}</p>
      <p v-else-if="!history" role="status" class="mt-2 text-sm">Loading reservation history...</p>
      <p v-else-if="!history.count" class="mt-2 text-sm">No reservations are linked to this profile.</p>
      <ul v-else class="mt-3 divide-y divide-[#17362D]/10 rounded-xl border border-[#17362D]/10">
        <li v-for="stay in history.results" :key="stay.booking_code" class="p-3 text-sm">
          <NuxtLink :to="{ path: '/admin/bookings', query: { reference: stay.booking_code } }" class="font-semibold underline">{{ stay.booking_code }}</NuxtLink>
          <p>{{ stay.check_in }} &rarr; {{ stay.check_out }}</p>
          <p>{{ stay.status.replaceAll('_', ' ') }} &middot; Payment {{ stay.payment_status }}</p>
        </li>
      </ul>
      <nav v-if="profile && (history?.previous || history?.next)" aria-label="Stay history pages" class="mt-3 flex gap-3 text-sm">
        <button type="button" :disabled="!history?.previous" class="underline disabled:opacity-50" @click="openProfile(profile.id, historyPage - 1)">Previous</button>
        <button type="button" :disabled="!history?.next" class="underline disabled:opacity-50" @click="openProfile(profile.id, historyPage + 1)">Next</button>
      </nav>
    </dialog>
  </div>
</template>
