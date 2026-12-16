<script setup lang="ts">
import type { PaginatedResponse } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Reception' })
interface Assignment { id: number; unit: string }
interface Stay {
  id: number; reference: string; name: string; status: string; guest_id: number | null
  check_in: string; check_out: string; arrived_at: string | null
  accommodation_balance: string; dining_balance: string; assignments: Assignment[]
}
interface Unit {
  id: number; number: string; accommodation: string; active: boolean; housekeeping: string
  housekeeping_updated_at: string | null
  occupancy: { kind: string; status: string | null; reference: string | null }[]
}
interface Audit { id: number; action: string; description: string; created_at: string; user__username: string | null }
interface Guest { id: number; first_name: string; last_name: string; email: string }
const tabs = { arrivals: 'Arrivals today', departures: 'Departures due', in_house: 'In house', rooms: 'Physical rooms' }
type Tab = keyof typeof tabs
const board = ref<PaginatedResponse<Stay> & { counts: Record<Exclude<Tab, 'rooms'>, number>; today: string; can_link_guest: boolean }>()
const rooms = ref<PaginatedResponse<Unit>>()
const { client, checkInBooking, checkOutBooking } = useApi()
const access = useAdminAccess()
const tab = ref<Tab>(access.value?.can_manage_stays ? 'arrivals' : 'rooms')
const page = ref(1)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const detailError = ref('')
const dialog = ref<HTMLDialogElement>()
const selected = ref<Stay>()
const audit = ref<PaginatedResponse<Audit>>()
const auditPage = ref(1)
const note = ref('')
const assignment = ref<number>()
const unitId = ref<number>()
const available = ref<{ id: number; unit_number: string }[]>([])
const checkingUnits = ref(false)
const guestSearch = ref('')
const guestMatches = ref<Guest[]>([])
const selectedGuest = ref<number>()
let boardVersion = 0
let detailVersion = 0
let unitVersion = 0
const clock = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Phnom_Penh' })
const money = (value: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(value))
const field = 'rounded-lg border border-[#17362D]/20 bg-white px-3 py-2 text-sm'
const button = 'min-h-10 rounded-lg border border-[#17362D]/20 px-3 text-sm font-semibold disabled:opacity-50'
const result = computed(() => tab.value === 'rooms' ? rooms.value : board.value)

function message(cause: unknown, fallback: string) {
  const detail = (cause as { data?: { detail?: string } }).data?.detail
  return typeof detail === 'string' ? detail : fallback
}

async function load() {
  const version = ++boardVersion
  const view = tab.value
  loading.value = true
  error.value = ''
  try {
    const options = { query: { view, page: page.value } }
    if (view === 'rooms') {
      const response = await client<NonNullable<typeof rooms.value>>('/bookings/reception/', options)
      if (version === boardVersion) rooms.value = response
    } else {
      const response = await client<NonNullable<typeof board.value>>('/bookings/reception/', options)
      if (version === boardVersion) board.value = response
    }
  } catch (cause) {
    if (version === boardVersion) {
      if ((cause as { statusCode?: number }).statusCode === 404 && page.value > 1) page.value = 1
      else error.value = message(cause, 'Could not load this reception view.')
    }
  } finally { if (version === boardVersion) loading.value = false }
}

function selectTab(value: Tab) {
  if (tab.value === value) return
  page.value = 1
  board.value = undefined
  rooms.value = undefined
  tab.value = value
}

watch([tab, page], load)
onMounted(load)
onBeforeUnmount(() => { boardVersion++; detailVersion++; unitVersion++ })

async function changeStay(stay: Stay, arrival: boolean) {
  if (saving.value) return
  saving.value = true
  error.value = ''
  try {
    if (arrival) await checkInBooking(stay.id)
    else await checkOutBooking(stay.id)
    await load()
  } catch (cause) { error.value = message(cause, 'The reservation could not be updated.') }
  finally { saving.value = false }
}

async function changeHousekeeping(unit: Unit, event: Event) {
  const control = event.target as HTMLSelectElement
  if (!control.value || saving.value) return
  saving.value = true
  error.value = ''
  try {
    await client(`/bookings/reception/units/${unit.id}/housekeeping/`, { method: 'PATCH', body: { status: control.value } })
    await load()
  } catch (cause) {
    control.value = unit.housekeeping
    error.value = message(cause, 'Housekeeping status could not be saved.')
  } finally { saving.value = false }
}

async function loadAudit() {
  if (!selected.value) return
  const version = ++detailVersion
  try {
    const response = await client<PaginatedResponse<Audit>>(`/bookings/reception/${selected.value.id}/`, { query: { page: auditPage.value } })
    if (version === detailVersion) audit.value = response
  } catch (cause) { if (version === detailVersion) detailError.value = message(cause, 'Activity could not be loaded.') }
}

function openStay(stay: Stay) {
  selected.value = stay
  audit.value = undefined
  auditPage.value = 1
  note.value = ''
  detailError.value = ''
  assignment.value = undefined
  unitId.value = undefined
  guestSearch.value = ''
  guestMatches.value = []
  selectedGuest.value = undefined
  dialog.value?.showModal()
  void loadAudit()
}

watch(assignment, async (id) => {
  const version = ++unitVersion
  available.value = []
  unitId.value = undefined
  checkingUnits.value = false
  if (!id || !selected.value) return
  checkingUnits.value = true
  try {
    const response = await client<typeof available.value>(`/bookings/reception/${selected.value.id}/`, { query: { allocation: id } })
    if (version === unitVersion) available.value = response
  } catch (cause) { if (version === unitVersion) detailError.value = message(cause, 'Available rooms could not be loaded.') }
  finally { if (version === unitVersion) checkingUnits.value = false }
})

async function findGuest() {
  if (!guestSearch.value.trim()) return
  selectedGuest.value = undefined
  detailError.value = ''
  try {
    const response = await client<PaginatedResponse<Guest>>('/guests/', { query: { search: guestSearch.value } })
    guestMatches.value = response.results
  } catch (cause) { detailError.value = message(cause, 'Guest profiles could not be loaded.') }
}

// route all writes through permission-checked reception actions.
async function saveDetail(body: Record<string, unknown>) {
  if (!selected.value || saving.value) return
  const id = selected.value.id
  saving.value = true
  detailError.value = ''
  try {
    await client(`/bookings/reception/${id}/`, { method: 'POST', body })
    if (body.action === 'note') note.value = ''
    if (body.action === 'assign') assignment.value = undefined
    await load()
    selected.value = board.value?.results.find(item => item.id === id) || selected.value
    auditPage.value = 1
    await loadAudit()
  } catch (cause) { detailError.value = message(cause, 'Could not save this change.') }
  finally { saving.value = false }
}
</script>

<template>
  <div class="space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <div><h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Reception</h1><p class="mt-1 text-sm">{{ board?.today || 'Today' }} &middot; Cambodia time</p></div>
      <button type="button" :class="button" :disabled="loading" @click="load">{{ loading ? 'Refreshing...' : 'Refresh' }}</button>
    </header>
    <nav aria-label="Reception views" class="flex flex-wrap gap-2 rounded-xl border border-[#17362D]/10 bg-[#F7F5EE] p-2">
      <button v-for="(label, key) in tabs" v-show="key === 'rooms' || access?.can_manage_stays" :key="key" type="button" :aria-pressed="tab === key" class="rounded-lg px-3 py-2 text-sm font-semibold" :class="tab === key ? 'bg-white shadow-sm' : ''" @click="selectTab(key)">{{ label }}<span v-if="key !== 'rooms' && board?.counts" class="ml-2 tabular-nums">{{ board.counts[key] }}</span></button>
    </nav>
    <p v-if="error" role="alert" class="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-900">{{ error }}</p>
    <p v-if="loading && !result" role="status" class="rounded-xl bg-white p-5 text-sm">Loading reception records...</p>
    <p v-else-if="result && !result.count" class="rounded-xl border border-dashed bg-white p-5 text-sm">No records in this view.</p>

    <div v-if="tab !== 'rooms' && board?.results.length" class="space-y-3">
      <article v-for="stay in board.results" :key="stay.id" class="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-[#17362D]/10 bg-white p-4">
        <div class="min-w-0">
          <h2 class="break-words font-semibold">{{ stay.name }} <span class="text-xs font-normal">{{ stay.reference }}</span></h2>
          <p class="mt-1 text-sm">{{ stay.check_in }} &rarr; {{ stay.check_out }} &middot; {{ stay.status.replaceAll('_', ' ') }}</p>
          <p class="mt-1 text-sm">{{ stay.assignments.length ? stay.assignments.map(item => item.unit).join(', ') : 'Physical room assignment required' }}<span v-if="stay.arrived_at"> &middot; Arrived {{ clock.format(new Date(stay.arrived_at)) }}</span></p>
          <p class="mt-2 text-xs">Unsettled record balances &middot; Stay {{ money(stay.accommodation_balance) }} &middot; Dining {{ money(stay.dining_balance) }}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" :class="button" @click="openStay(stay)">Details</button>
          <button v-if="tab === 'arrivals' || stay.status === 'checked_in'" type="button" :disabled="saving" class="min-h-10 rounded-lg bg-[#17362D] px-3 text-sm font-semibold text-white disabled:opacity-50" @click="changeStay(stay, tab === 'arrivals')">{{ tab === 'arrivals' ? 'Check in' : 'Check out' }}</button>
        </div>
      </article>
    </div>
    <div v-if="tab === 'rooms' && rooms?.results.length" class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      <article v-for="unit in rooms.results" :key="unit.id" class="rounded-xl border border-[#17362D]/10 bg-white p-4">
        <h2 class="font-semibold">{{ unit.number }} <span class="text-sm font-normal">{{ unit.accommodation }}</span></h2>
        <p v-if="!unit.active" class="text-sm">Inactive unit</p>
        <ul v-if="unit.occupancy.length" class="my-2 space-y-1 text-sm">
          <li v-for="(entry, index) in unit.occupancy" :key="index">{{ entry.status === 'checked_in' ? 'In house' : entry.kind === 'reservation' ? 'Reserved' : entry.kind }}<span v-if="entry.reference"> &middot; {{ entry.reference }}</span></li>
        </ul>
        <p v-else class="my-2 text-sm">No reservation or block today</p>
        <label class="flex flex-wrap items-center gap-2 text-sm">Housekeeping<select :value="unit.housekeeping" :disabled="saving" :class="field" @change="changeHousekeeping(unit, $event)">
          <option value="" disabled>Not recorded</option><option v-for="value in ['clean', 'dirty', 'cleaning', 'inspected']" :key="value">{{ value }}</option>
        </select></label>
      </article>
    </div>
    <nav v-if="result?.next || result?.previous" aria-label="Reception pages" class="flex items-center justify-end gap-3 text-sm">
      <button type="button" :class="button" :disabled="loading || !result?.previous" @click="page--">Previous</button><span>Page {{ page }}</span>
      <button type="button" :class="button" :disabled="loading || !result?.next" @click="page++">Next</button>
    </nav>

    <dialog ref="dialog" aria-labelledby="reception-detail" class="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-lg overflow-auto bg-white p-5 text-[#17362D] shadow-xl backdrop:bg-black/45">
      <template v-if="selected">
        <header class="flex items-center justify-between gap-3"><h2 id="reception-detail" class="font-['Cinzel'] text-xl">{{ selected.reference }}</h2><button type="button" autofocus :class="button" @click="dialog?.close()">Close</button></header>
        <NuxtLink :to="{ path: '/admin/bookings', query: { reference: selected.reference } }" class="mt-2 inline-block text-sm underline">Open reservation</NuxtLink>
        <p v-if="detailError" role="alert" class="mt-3 text-sm text-red-900">{{ detailError }}</p>
        <form v-if="['pending', 'confirmed'].includes(selected.status) && selected.assignments.length" class="mt-5 space-y-2 border-t pt-4" @submit.prevent="saveDetail({ action: 'assign', allocation_id: assignment, unit_id: unitId })">
          <h3 class="font-semibold">Change assigned room</h3>
          <div class="flex flex-wrap gap-2">
            <select v-model="assignment" aria-label="Current assignment" :class="field"><option :value="undefined">Choose assigned room</option><option v-for="item in selected.assignments" :key="item.id" :value="item.id">{{ item.unit }}</option></select>
            <select v-model="unitId" aria-label="Replacement room" :class="field" :disabled="!available.length"><option :value="undefined">{{ checkingUnits ? 'Checking...' : 'Choose replacement' }}</option><option v-for="unit in available" :key="unit.id" :value="unit.id">{{ unit.unit_number }}</option></select>
          </div>
          <p v-if="assignment && !checkingUnits && !available.length" class="text-sm">No alternative unit is free for this stay.</p>
          <button type="submit" :class="button" :disabled="saving || !assignment || !unitId">Save assignment</button>
        </form>
        <section class="mt-5 space-y-2 border-t pt-4">
          <h3 class="font-semibold">Guest profile</h3>
          <NuxtLink v-if="selected.guest_id" :to="{ path: '/admin/guests', query: { profile: selected.guest_id } }" class="text-sm underline">View linked profile and history</NuxtLink>
          <p v-else class="text-sm">No profile linked.</p>
          <template v-if="board?.can_link_guest">
            <form class="flex flex-wrap gap-2" @submit.prevent="findGuest"><input v-model="guestSearch" type="search" aria-label="Search guest profiles" placeholder="Name, email or phone" :class="field"><button type="submit" :class="button">Find guest</button></form>
            <form v-if="guestMatches.length" class="flex flex-wrap gap-2" @submit.prevent="saveDetail({ action: 'link_guest', guest_id: selectedGuest })"><select v-model="selectedGuest" :class="field" aria-label="Guest profile"><option :value="undefined">Select a profile</option><option v-for="guest in guestMatches" :key="guest.id" :value="guest.id">{{ guest.first_name }} {{ guest.last_name }} ({{ guest.email }})</option></select><button type="submit" :class="button" :disabled="saving || !selectedGuest">Link profile</button></form>
          </template>
        </section>
        <form class="mt-5 space-y-2 border-t pt-4" @submit.prevent="saveDetail({ action: 'note', note: note.trim() })">
          <label class="block font-semibold">Staff note<textarea v-model="note" maxlength="1000" rows="3" :class="[field, 'mt-2 block w-full']" /></label>
          <button type="submit" :class="button" :disabled="saving || !note.trim()">Add note</button>
        </form>
        <section class="mt-5 space-y-2 border-t pt-4">
          <h3 class="font-semibold">Reservation activity</h3>
          <p v-if="audit && !audit.results.length" class="text-sm">No activity recorded.</p>
          <ul class="space-y-2"><li v-for="entry in audit?.results" :key="entry.id" class="rounded-lg bg-[#F7F5EE] p-3 text-sm">
            <p class="font-semibold">{{ entry.action.replaceAll('_', ' ') }}</p><p class="whitespace-pre-wrap break-words">{{ entry.description }}</p><p class="mt-1 text-xs">{{ clock.format(new Date(entry.created_at)) }} &middot; {{ entry.user__username || 'Staff account' }}</p>
          </li></ul>
          <div v-if="audit?.next || audit?.previous" class="flex gap-2"><button type="button" :class="button" :disabled="!audit.previous" @click="auditPage--; loadAudit()">Previous</button><button type="button" :class="button" :disabled="!audit.next" @click="auditPage++; loadAudit()">Next</button></div>
        </section>
      </template>
    </dialog>
  </div>
</template>
