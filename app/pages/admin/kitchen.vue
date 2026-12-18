<script setup lang="ts">
import { addStayDays, resortToday } from '~/utils/stayDates'
import type { DiningStatus, StaffDiningOrder } from '~/types/dining'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Kitchen Orders' })
const { getDiningOrders, updateDiningStatus } = useApi()
const states: DiningStatus[] = ['received', 'preparing', 'ready', 'completed']
const statusStyle = {
  received: { label: 'Received', icon: 'M4 5h16v14H4z M4 13h5l1 2h4l1-2h5', tone: 'bg-amber-100 text-amber-900', bar: 'border-t-amber-500' },
  preparing: { label: 'Preparing', icon: 'M12 8v4l3 2 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', tone: 'bg-blue-100 text-blue-900', bar: 'border-t-blue-500' },
  ready: { label: 'Ready', icon: 'M5 16h14 M7 16v-2a5 5 0 0 1 10 0v2 M12 9V6 M4 19h16', tone: 'bg-emerald-100 text-emerald-900', bar: 'border-t-emerald-600' },
  completed: { label: 'Completed', icon: 'm8 12 3 3 5-6 M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z', tone: 'bg-slate-200 text-slate-800', bar: 'border-t-slate-500' },
}
const actionLabel = { received: 'Start preparing', preparing: 'Mark ready', ready: 'Complete order' }
const view = ref<'board' | 'table'>('board')
const presets = [
  { value: 'today', label: 'Today', heading: 'Serving today' },
  { value: 'tomorrow', label: 'Tomorrow', heading: 'Serving tomorrow' },
  { value: 'upcoming', label: 'Upcoming', heading: 'Upcoming service' },
  { value: 'all', label: 'All', heading: 'All kitchen orders' },
] as const
const route = useRoute()
const linkedReference = computed(() => typeof route.query.reference === 'string' ? route.query.reference : '')
const servingPreset = ref<(typeof presets)[number]['value']>(linkedReference.value ? 'all' : 'today')
const filtersOpen = ref(false)
const filterPanelId = useId()
const pillClass = 'min-h-9 rounded-full px-3.5 py-1.5 text-sm font-semibold motion-safe:transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#17362D]'
const activePill = 'bg-white text-[#17362D] shadow-sm'
const inactivePill = 'text-[#17362D]/65 hover:bg-white/65 hover:text-[#17362D]'
const updatedAt = ref<Date>()
const now = ref(0)
const autoPaused = ref(false)
const drawer = ref<HTMLDialogElement>()
const selectedReference = ref('')
let drawerTrigger: HTMLElement | undefined
const nextStatus = { received: 'preparing', preparing: 'ready', ready: 'completed' } as const
const filters = reactive({ reference: linkedReference.value, date: '', serving_date: '', status: '', order_type: '' })
const page = ref(1)
const board = shallowRef<Awaited<ReturnType<typeof getDiningOrders>>>()
const loading = ref(false)
const updating = ref('')
const error = ref('')
let version = 0
let timer: ReturnType<typeof setInterval>
let searchTimer: ReturnType<typeof setTimeout>
const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Phnom_Penh' })
const clock = new Intl.DateTimeFormat('en-GB', { timeStyle: 'medium', timeZone: 'Asia/Phnom_Penh' })
const inputClass = 'mt-1 block min-h-10 w-full min-w-0 rounded-lg border border-[#17362D]/20 bg-white px-2.5 text-sm focus-visible:outline focus-visible:outline-[#17362D]'
const primaryClass = 'min-h-10 rounded-lg bg-[#17362D] px-3 py-2 text-sm font-semibold text-white motion-safe:transition-colors hover:bg-[#24483d] disabled:opacity-50'
const visibleStates = computed(() => states.filter(state => !filters.status || state === filters.status))
const selected = computed(() => board.value?.results.find(order => order.reference === selectedReference.value))
const filterCount = computed(() => [filters.date, filters.serving_date, filters.status, filters.order_type].filter(Boolean).length)
const hasFilters = computed(() => !!(filters.reference || filterCount.value || servingPreset.value !== 'all'))
const servingHeading = computed(() => filters.serving_date
  ? `Serving on ${filters.serving_date}`
  : presets.find(preset => preset.value === servingPreset.value)?.heading)
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// refresh only the current filter and page, and ignore stale reads.
async function load() {
  const request = ++version
  loading.value = true
  try {
    const query = Object.fromEntries(Object.entries(filters).filter(([, value]) => value.trim()))
    if (!query.serving_date) {
      if (servingPreset.value === 'today') query.serving_date = resortToday()
      if (servingPreset.value === 'tomorrow') query.serving_date = addStayDays(resortToday(), 1)
      if (servingPreset.value === 'upcoming') query.upcoming = 'true'
    }
    const result = await getDiningOrders({ ...query, page: page.value })
    if (request !== version) return
    board.value = result
    updatedAt.value = new Date()
    error.value = ''
  } catch (cause) {
    if (request !== version) return
    if ((cause as { statusCode?: number }).statusCode === 404 && page.value > 1) {
      setPage(1)
      return
    }
    error.value = (cause as { statusCode?: number }).statusCode === 403
      ? 'You need permission to view dining orders.' : 'Kitchen orders could not be refreshed.'
  } finally {
    if (request === version) loading.value = false
  }
}

watch(linkedReference, reference => {
  filters.reference = reference
  if (reference) selectPreset('all')
})

watch([filters, servingPreset], () => {
  version++
  page.value = 1
  board.value = undefined
  clearTimeout(searchTimer)
  searchTimer = setTimeout(load, 300)
}, { flush: 'sync' })

function setPage(value: number) {
  page.value = value
  void load()
}

function fulfillment(order: StaffDiningOrder) {
  if (order.fulfillment_method === 'room_service') return 'Room service'
  if (order.fulfillment_method === 'dine_in') return 'Dine-in'
  return order.booking_id ? 'Stay + dining' : 'Dining only'
}

function servingProgress(order: StaffDiningOrder) {
  if (!order.scheduled_for || !now.value || order.status === 'completed') return ''
  const minutes = Math.ceil((Date.parse(order.scheduled_for) - now.value) / 60000)
  if (minutes < 0) return `${Math.abs(minutes)} min past serving time`
  if (!minutes) return 'Serving time now'
  return `Serves in ${minutes} min`
}

function kitchenAction(order: StaffDiningOrder) {
  if (!board.value?.can_update || order.status === 'completed'
    || (order.status === 'received' && !order.can_prepare)) return undefined
  return actionLabel[order.status]
}

// use the native modal for focus containment and Escape handling.
function openDetails(order: StaffDiningOrder, event: MouseEvent) {
  selectedReference.value = order.reference
  drawerTrigger = event.currentTarget as HTMLElement
  if (!drawer.value?.open) drawer.value?.showModal()
}

function closeDetails() {
  selectedReference.value = ''
  drawerTrigger?.focus()
  drawerTrigger = undefined
}

function resetFilters() {
  Object.assign(filters, { date: '', serving_date: '', status: '', order_type: '' })
}

function selectPreset(preset: typeof servingPreset.value) {
  filters.serving_date = ''
  servingPreset.value = preset
}

function trackVisibility() {
  autoPaused.value = document.hidden
  if (!autoPaused.value && !loading.value && !updating.value) void load()
}

// apply the permitted kitchen transition and reload from the server.
async function advance(order: StaffDiningOrder) {
  const status = order.status !== 'completed' ? nextStatus[order.status] : undefined
  if (!status || updating.value || !kitchenAction(order)) return
  updating.value = order.reference
  try {
    await updateDiningStatus(order.reference, status)
    await load()
  } catch (cause) {
    error.value = (cause as { data?: { detail?: string } }).data?.detail || 'The order status could not be changed.'
  } finally {
    updating.value = ''
  }
}

onMounted(() => {
  now.value = Date.now()
  document.addEventListener('visibilitychange', trackVisibility)
  trackVisibility()
  timer = setInterval(() => {
    now.value = Date.now()
    if (!document.hidden && !loading.value && !updating.value) void load()
  }, 15000)
})
onBeforeUnmount(() => {
  version++
  clearInterval(timer)
  clearTimeout(searchTimer)
  document.removeEventListener('visibilitychange', trackVisibility)
})
</script>

<template>
  <div class="space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Kitchen orders</h1>
        <p class="mt-2 flex flex-wrap items-center gap-x-3 text-sm text-[#17362D]/75">
          <span class="inline-flex items-center gap-2"><span class="size-2 rounded-full" :class="autoPaused ? 'bg-amber-500' : 'bg-emerald-600'" aria-hidden="true" />{{ autoPaused ? 'Auto-refresh paused' : 'Auto-refresh every 15 sec' }}</span>
          <span v-if="updatedAt">Updated {{ clock.format(updatedAt) }} Cambodia time</span>
        </p>
      </div>
      <div class="flex flex-wrap gap-2">
        <NuxtLink to="/admin/restaurant" class="inline-flex min-h-10 items-center rounded-lg border border-[#17362D]/20 bg-white px-3 text-sm font-semibold">Manage menu</NuxtLink>
        <button type="button" :disabled="loading || !!updating" class="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#17362D]/20 bg-white px-3 text-sm font-semibold disabled:opacity-50" @click="load">
          <svg class="size-4" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 7v5h-5 M4 17v-5h5 M20 12a8 8 0 0 0-14-5m-2 5a8 8 0 0 0 14 5" /></svg>
          {{ loading ? 'Refreshing...' : 'Refresh' }}
        </button>
      </div>
    </header>

    <div class="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <button v-for="state in states" :key="state" type="button" :aria-pressed="filters.status === state" class="flex items-center gap-3 rounded-xl border bg-white p-3 text-left shadow-sm motion-safe:transition-colors hover:border-[#B49355] sm:p-4" :class="filters.status === state ? 'border-[#B49355] ring-1 ring-[#B49355]' : 'border-[#17362D]/10'" @click="filters.status = filters.status === state ? '' : state">
        <span class="grid size-9 shrink-0 place-items-center rounded-lg" :class="statusStyle[state].tone">
          <svg class="size-5" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path :d="statusStyle[state].icon" /></svg>
        </span>
        <span><span class="block text-sm font-medium">{{ statusStyle[state].label }}</span><strong class="block text-2xl tabular-nums"><template v-if="board">{{ board.counts[state] }}</template><template v-else>&mdash;</template></strong></span>
      </button>
    </div>

    <section aria-label="Order filters" class="space-y-4 rounded-2xl border border-[#17362D]/10 bg-[#F7F5EE] p-3 shadow-sm sm:p-4">
      <div class="flex flex-wrap gap-1 sm:gap-2" role="group" aria-label="Serving schedule">
        <button v-for="preset in presets" :key="preset.value" type="button" :aria-pressed="!filters.serving_date && servingPreset === preset.value" :class="[pillClass, !filters.serving_date && servingPreset === preset.value ? activePill : inactivePill]" @click="selectPreset(preset.value)">{{ preset.label }}</button>
      </div>

      <div class="flex items-center gap-2">
        <label class="min-w-0 flex-1">
          <span class="sr-only">Search order reference</span>
          <input v-model.trim="filters.reference" maxlength="36" placeholder="Search order reference..." type="search" class="min-h-11 w-full rounded-full border border-[#17362D]/25 bg-transparent px-4 text-sm placeholder:text-[#17362D]/55 focus-visible:outline focus-visible:outline-[#17362D]">
        </label>
        <button type="button" :aria-expanded="filtersOpen" :aria-controls="filterPanelId" class="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-[#17362D]/20 px-3.5 text-sm font-semibold hover:bg-white focus-visible:outline focus-visible:outline-[#17362D]" @click="filtersOpen = !filtersOpen">
          <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 6h8m5 0h5M11 4v4M3 12h3m5 0h10m-15-2v4m-3 4h12m5 0h1m-6-2v4"/></svg>
          Filters<span v-if="filterCount" class="rounded-full bg-[#17362D] px-1.5 text-xs text-white">{{ filterCount }}</span>
        </button>
      </div>

      <div v-show="filtersOpen" :id="filterPanelId" class="grid gap-3 rounded-xl border border-[#17362D]/10 bg-white/65 p-3 text-sm sm:grid-cols-2 2xl:grid-cols-4">
        <label>Order date<input v-model="filters.date" :class="inputClass" type="date"></label>
        <label>Custom serving date<input v-model="filters.serving_date" :class="inputClass" type="date"></label>
        <label>Status<select v-model="filters.status" :class="inputClass"><option value="">All statuses</option><option v-for="state in states" :key="state" :value="state">{{ statusStyle[state].label }}</option></select></label>
        <label>Order type<select v-model="filters.order_type" :class="inputClass"><option value="">All orders</option><option value="food_only">Dining only</option><option value="combined">Stay + dining</option></select></label>
        <button v-if="filterCount" type="button" class="justify-self-start font-semibold underline underline-offset-4" @click="resetFilters">Clear filters</button>
      </div>

      <div class="flex flex-wrap items-center justify-between gap-3 border-t border-[#17362D]/15 pt-3">
        <p class="font-semibold" aria-live="polite">{{ servingHeading }}</p>
        <div class="inline-flex gap-1 rounded-full" role="group" aria-label="Order view">
          <button v-for="mode in (['board', 'table'] as const)" :key="mode" type="button" :aria-pressed="view === mode" :class="[pillClass, view === mode ? activePill : inactivePill]" @click="view = mode">{{ mode === 'board' ? 'Board' : 'Table' }}</button>
        </div>
      </div>
    </section>

    <div v-if="error" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
      {{ error }} <button type="button" class="ml-2 font-semibold underline" :disabled="loading" @click="load">Retry</button>
    </div>
    <div v-if="!board && !error" role="status" class="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <span class="sr-only">Loading kitchen orders</span>
      <div v-for="index in 4" :key="index" aria-hidden="true" class="h-36 rounded-xl bg-[#EAE6DC] motion-safe:animate-pulse" />
    </div>

    <template v-if="board">
      <p v-if="!board.count" class="rounded-xl border border-dashed border-[#17362D]/25 bg-white p-5 text-sm">{{ hasFilters ? 'No orders match these filters.' : 'No kitchen orders yet.' }}</p>
      <div v-if="view === 'board'" class="grid items-start gap-3" :class="filters.status ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4'">
        <section v-for="state in visibleStates" :key="state" class="min-w-0 rounded-xl border border-t-[3px] border-[#17362D]/10 bg-[#EFECE4]" :class="statusStyle[state].bar">
          <header class="flex items-center justify-between gap-2 border-b border-[#17362D]/10 p-3">
            <h2 class="text-sm font-semibold">{{ statusStyle[state].label }}</h2>
            <span class="rounded-md px-2 py-0.5 text-xs font-semibold tabular-nums" :class="statusStyle[state].tone">{{ board.counts[state] }}</span>
          </header>
          <div class="space-y-2 p-2.5">
            <article v-for="order in board.results.filter(order => order.status === state)" :key="order.reference" class="space-y-3 rounded-lg border border-[#17362D]/10 bg-white p-3 shadow-sm">
              <div>
                <button type="button" class="break-all text-left font-mono text-xs font-bold underline decoration-[#B49355] underline-offset-4" @click="openDetails(order, $event)">{{ order.reference }}</button>
                <p class="mt-1 text-xs">{{ fulfillment(order) }}<span v-if="order.service_unit_number"> &middot; Room {{ order.service_unit_number }}</span><span v-else-if="order.booking_id"> &middot; Stay #{{ order.booking_id }}</span></p>
              </div>
              <div v-if="order.scheduled_for" class="rounded-md bg-[#F6F1E5] px-2.5 py-2 text-xs">
                <p class="font-semibold">{{ dateTime.format(new Date(order.scheduled_for)) }}</p>
                <p v-if="servingProgress(order)" class="mt-0.5">{{ servingProgress(order) }}</p>
              </div>
              <ul class="space-y-1 text-sm">
                <li v-for="line in order.lines.slice(0, 3)" :key="line.id" class="flex gap-2"><strong class="shrink-0 tabular-nums">{{ line.quantity }} &times;</strong><span class="break-words">{{ line.name }}</span></li>
              </ul>
              <p v-if="order.lines.length > 3" class="text-xs text-[#17362D]/75">+ {{ order.lines.length - 3 }} more in details</p>
              <div class="space-y-2 border-t border-[#17362D]/10 pt-2.5">
                <p class="text-xs">Dining payment <strong class="capitalize">{{ order.dining_payment_status.replaceAll('_', ' ') }}</strong></p>
                <button v-if="kitchenAction(order)" type="button" :disabled="!!updating" :class="primaryClass" class="w-full" @click="advance(order)">{{ updating === order.reference ? 'Updating...' : kitchenAction(order) }}</button>
                <p v-else-if="state === 'received' && !order.can_prepare" class="text-xs font-medium text-amber-900">Awaiting verified dining payment</p>
              </div>
            </article>
            <p v-if="!board.results.some(order => order.status === state)" class="p-3 text-sm text-[#17362D]/75">{{ board.counts[state] ? 'No orders in this column on this page.' : 'No orders in this stage.' }}</p>
          </div>
        </section>
      </div>

      <div v-else-if="board.results.length" class="overflow-x-auto rounded-xl border border-[#17362D]/10 bg-white">
        <table class="w-full min-w-[680px] text-left text-sm">
          <thead class="bg-[#EFECE4]"><tr><th scope="col" class="p-3">Order</th><th scope="col" class="p-3">Status</th><th scope="col" class="p-3">Serving</th><th scope="col" class="p-3">Dining payment</th><th scope="col" class="p-3">Action</th></tr></thead>
          <tbody class="divide-y divide-[#17362D]/10">
            <tr v-for="order in board.results" :key="order.reference">
              <td class="p-3"><button type="button" class="text-left font-mono text-xs font-semibold underline underline-offset-4" @click="openDetails(order, $event)">{{ order.reference }}</button><div class="mt-1 text-xs">{{ fulfillment(order) }}<span v-if="order.service_unit_number"> &middot; Room {{ order.service_unit_number }}</span></div></td>
              <td class="p-3"><span class="rounded-md px-2 py-1 text-xs font-semibold" :class="statusStyle[order.status].tone">{{ statusStyle[order.status].label }}</span></td>
              <td class="p-3">{{ order.scheduled_for ? dateTime.format(new Date(order.scheduled_for)) : 'Unscheduled' }}<div v-if="servingProgress(order)" class="text-xs">{{ servingProgress(order) }}</div></td>
              <td class="p-3 capitalize">{{ order.dining_payment_status.replaceAll('_', ' ') }}</td>
              <td class="p-3"><button v-if="kitchenAction(order)" type="button" :disabled="!!updating" :class="primaryClass" @click="advance(order)">{{ updating === order.reference ? 'Updating...' : kitchenAction(order) }}</button><span v-else-if="order.status === 'received' && !order.can_prepare" class="text-xs text-amber-900">Payment required</span><span v-else>&mdash;</span></td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="board.previous || board.next" aria-label="Kitchen order pages" class="flex items-center justify-end gap-4 text-sm">
        <button type="button" :disabled="!board.previous || loading" class="rounded-lg border px-4 py-2 disabled:opacity-40" @click="setPage(page - 1)">Previous</button>
        <span>Page {{ page }}</span>
        <button type="button" :disabled="!board.next || loading" class="rounded-lg border px-4 py-2 disabled:opacity-40" @click="setPage(page + 1)">Next</button>
      </nav>
    </template>

    <dialog ref="drawer" aria-labelledby="kitchen-order-title" class="fixed inset-y-0 left-auto right-0 m-0 h-dvh max-h-none w-full max-w-lg overflow-y-auto border-l border-[#17362D]/10 bg-white p-0 text-[#17362D] shadow-2xl backdrop:bg-[#132920]/50" @close="closeDetails">
      <header class="sticky top-0 flex items-center justify-between gap-4 border-b border-[#17362D]/10 bg-white p-5">
        <h2 id="kitchen-order-title" class="font-['Cinzel'] text-xl">Order details</h2>
        <button type="button" autofocus class="rounded-lg border border-[#17362D]/20 px-3 py-2 text-sm font-semibold" @click="drawer?.close()">Close</button>
      </header>
      <div v-if="selected" class="space-y-5 p-5 text-sm">
        <div class="flex flex-wrap items-center gap-3"><strong class="break-all font-mono">{{ selected.reference }}</strong><span class="rounded-md px-2 py-1 text-xs font-semibold" :class="statusStyle[selected.status].tone">{{ statusStyle[selected.status].label }}</span></div>
        <dl class="grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 break-words">
          <dt>Guest</dt><dd>{{ selected.first_name }} {{ selected.last_name }}</dd>
          <dt>Phone</dt><dd>{{ selected.phone }}</dd>
          <template v-if="selected.email"><dt>Email</dt><dd>{{ selected.email }}</dd></template>
          <template v-if="selected.notes"><dt>Notes</dt><dd class="whitespace-pre-wrap">{{ selected.notes }}</dd></template>
          <dt>Fulfillment</dt><dd>{{ fulfillment(selected) }}</dd>
          <dt>Serving (Cambodia)</dt><dd>{{ selected.scheduled_for ? dateTime.format(new Date(selected.scheduled_for)) : 'Unscheduled' }}<span v-if="servingProgress(selected)" class="block text-xs">{{ servingProgress(selected) }}</span></dd>
          <template v-if="selected.service_booking_reference"><dt>Service reservation</dt><dd>{{ selected.service_booking_reference }} &middot; Room {{ selected.service_unit_number }}</dd></template>
          <template v-if="selected.booking_id"><dt>Linked stay</dt><dd>#{{ selected.booking_id }} &middot; {{ selected.booking_status }}</dd></template>
          <dt>Dining payment</dt><dd class="capitalize">{{ selected.dining_payment_status.replaceAll('_', ' ') }}</dd>
          <template v-if="selected.accommodation_payment_status"><dt>Stay payment</dt><dd class="capitalize">{{ selected.accommodation_payment_status }}</dd></template>
          <dt>Received</dt><dd>{{ dateTime.format(new Date(selected.created_at)) }}</dd>
          <template v-if="selected.status_updated_at"><dt>Last status change</dt><dd>{{ dateTime.format(new Date(selected.status_updated_at)) }}</dd></template>
        </dl>
        <div><h3 class="font-semibold">Items</h3><ul class="mt-2 divide-y divide-[#17362D]/10">
          <li v-for="line in selected.lines" :key="line.id" class="flex justify-between gap-4 py-2"><span>{{ line.quantity }} &times; {{ line.name }}</span><span class="shrink-0">{{ money.format(Number(line.subtotal)) }}</span></li>
        </ul><p class="border-t border-[#17362D]/10 pt-2 text-right font-semibold">Dining total {{ money.format(Number(selected.subtotal)) }}</p></div>
        <p v-if="error" role="alert" class="text-red-800">{{ error }}</p>
        <button v-if="kitchenAction(selected)" type="button" :disabled="!!updating" :class="primaryClass" @click="advance(selected)">{{ updating === selected.reference ? 'Updating...' : kitchenAction(selected) }}</button>
        <p v-else-if="selected.status === 'received' && !selected.can_prepare" class="text-amber-900">Awaiting verified dining payment</p>
      </div>
      <p v-else class="p-5 text-sm">This order is outside the current page or filters.</p>
    </dialog>
  </div>
</template>
