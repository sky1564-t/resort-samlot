<!-- app/pages/admin/bookings/index.vue -->
<script setup lang="ts">
import type { Booking, BookingPayload } from '~/types/booking'
import type { Room } from '~/types/room'
import { resortToday } from '~/utils/stayDates'

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Bookings & Reservations',
})

useHead({
  title: 'Bookings & Reservations | Samlot Diamond Admin',
})

const {
  client,
  getBookings,
  getRooms,
  createBooking,
  checkAvailability,
  checkInBooking,
  checkOutBooking,
} = useApi()

const route = useRoute()
const access = useAdminAccess()
const linkedReference = computed(() => typeof route.query.reference === 'string' ? route.query.reference : '')
const { data: bookings, pending, error, refresh } = await useAsyncData<Booking[]>(
  'admin-bookings',
  async () => {
    const res: any = await getBookings(undefined, linkedReference.value)
    return Array.isArray(res) ? res : (res?.results || [])
  },
  { default: () => [], watch: [linkedReference] }
)

const { data: rooms } = await useAsyncData<Room[]>(
  'admin-booking-rooms',
  () => getRooms(),
  { default: () => [] }
)

const activeStatus = ref<string>('all')
const searchQuery = ref(linkedReference.value)
watch(linkedReference, reference => { searchQuery.value = reference })
const actionLoadingId = ref<number | null>(null)

const statusTabs = [
  { key: 'all', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'checked_in', label: 'Checked In' },
  { key: 'checked_out', label: 'Checked Out' },
  { key: 'cancelled', label: 'Cancelled' },
]

const getGuestFullName = (b: Booking) => {
  if (b.guest_name) return b.guest_name
  return `${b.first_name || ''} ${b.last_name || ''}`.trim() || 'Guest'
}

const getRoomLabel = (b: Booking) => {
  return b.accommodation_name || b.room_name || b.accommodation_type_name || '-'
}

const stayDateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
const bookingCurrency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// format date-only stays without shifting them to the browser timezone.
function formatStayDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : stayDateFormat.format(date)
}

const filteredBookings = computed(() => {
  return bookings.value.filter((b) => {
    const matchesStatus = activeStatus.value === 'all' || b.status === activeStatus.value
    const q = searchQuery.value.trim().toLowerCase()
    if (!q) return matchesStatus

    const haystack = [
      b.booking_code,
      getGuestFullName(b),
      getRoomLabel(b),
      b.email,
      b.phone,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase()

    return matchesStatus && haystack.includes(q)
  })
})

const statusBadge = (status: string) => {
  const map: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-sky-100 text-sky-800',
    checked_in: 'bg-emerald-900/10 text-[#17362D]',
    checked_out: 'bg-neutral-100 text-neutral-700',
    cancelled: 'bg-red-100 text-red-700',
  }
  return map[status] || 'bg-neutral-100 text-neutral-700'
}

// show check-in only during the reserved stay in the resort timezone.
function canCheckIn(booking: Booking) {
  const today = resortToday()
  return !!access.value?.can_manage_stays && ['pending', 'confirmed'].includes(booking.status) && booking.check_in <= today && today < booking.check_out
}

const handleCheckIn = async (booking: Booking) => {
  if (!confirm(`Check in ${getGuestFullName(booking)} (${booking.booking_code})?`)) return
  actionLoadingId.value = booking.id
  try {
    await checkInBooking(booking.id)
    await refresh()
  } catch (err: any) {
    alert(err?.data?.detail || 'Failed to check in booking.')
  } finally {
    actionLoadingId.value = null
  }
}

const handleCheckOut = async (booking: Booking) => {
  if (!confirm(`Check out ${getGuestFullName(booking)} (${booking.booking_code})?`)) return
  actionLoadingId.value = booking.id
  try {
    await checkOutBooking(booking.id)
    await refresh()
  } catch (err: any) {
    alert(err?.data?.detail || 'Failed to check out booking.')
  } finally {
    actionLoadingId.value = null
  }
}

const selectedBooking = ref<Booking | null>(null)
const cancellationError = ref('')

// release the room through the reservation cancellation API.
async function cancelBooking(booking: Booking) {
  if (actionLoadingId.value !== null || !confirm('Cancel reservation ' + booking.booking_code + '?')) return
  actionLoadingId.value = booking.id
  cancellationError.value = ''
  try {
    selectedBooking.value = await client<Booking>('/bookings/' + booking.id + '/cancel/', { method: 'POST' })
    await refresh()
  } catch (cause) {
    cancellationError.value = (cause as { data?: { detail?: string } }).data?.detail || 'Cancellation could not be completed.'
  } finally {
    actionLoadingId.value = null
  }
}


const showCreateModal = ref(false)
const creating = ref(false)
const availabilityMessage = ref('')
const isAvailable = ref<boolean | null>(null)
const formError = ref('')

const newBooking = reactive({
  accommodation_type_id: 0,
  check_in: '',
  check_out: '',
  adults: 2,
  children: 0,
  first_name: '',
  last_name: '',
  email: '',
  phone: '',
  nationality: '',
  notes: '',
})

watch(
  () => newBooking.check_in,
  (newIn) => {
    if (!newIn) return
    if (!newBooking.check_out || newBooking.check_out <= newIn) {
      const [y, m, d] = newIn.split('-').map(Number)
      if (y && m && d) {
        const next = new Date(y, m - 1, d + 1)
        const ny = next.getFullYear()
        const nm = String(next.getMonth() + 1).padStart(2, '0')
        const nd = String(next.getDate()).padStart(2, '0')
        newBooking.check_out = `${ny}-${nm}-${nd}`
      }
    }
  }
)

const openCreateModal = () => {
  newBooking.accommodation_type_id = rooms.value[0]?.id || 0
  newBooking.check_in = ''
  newBooking.check_out = ''
  newBooking.adults = 2
  newBooking.children = 0
  newBooking.first_name = ''
  newBooking.last_name = ''
  newBooking.email = ''
  newBooking.phone = ''
  newBooking.nationality = ''
  newBooking.notes = ''
  availabilityMessage.value = ''
  isAvailable.value = null
  formError.value = ''
  showCreateModal.value = true
}

const verifyAvailability = async () => {
  if (!newBooking.accommodation_type_id || !newBooking.check_in || !newBooking.check_out) return
  if (newBooking.check_out <= newBooking.check_in) {
    isAvailable.value = false
    availabilityMessage.value = 'Check-out date must be after check-in date.'
    return
  }
  availabilityMessage.value = 'Checking availability...'
  isAvailable.value = null
  try {
    const res = await checkAvailability(
      newBooking.accommodation_type_id,
      newBooking.check_in,
      newBooking.check_out
    )
    isAvailable.value = res.available
    availabilityMessage.value = isAvailable.value
      ? `${res.remaining_units} ${res.remaining_units === 1 ? 'room' : 'rooms'} available for these dates.`
      : (res?.message || 'Selected room is not available for these dates.')
  } catch (err: any) {
    isAvailable.value = false
    availabilityMessage.value = err?.data?.detail || 'Could not verify availability.'
  }
}

watch(
  () => [newBooking.accommodation_type_id, newBooking.check_in, newBooking.check_out],
  () => {
    if (newBooking.accommodation_type_id && newBooking.check_in && newBooking.check_out) {
      verifyAvailability()
    }
  }
)

const handleCreateBooking = async () => {
  formError.value = ''
  if (!newBooking.accommodation_type_id || !newBooking.check_in || !newBooking.check_out) {
    formError.value = 'Room, Check-in, and Check-out dates are required.'
    return
  }
  if (newBooking.check_out <= newBooking.check_in) {
    formError.value = 'Check-out date must be after check-in date.'
    return
  }
  if (!newBooking.first_name.trim() || !newBooking.last_name.trim()) {
    formError.value = 'Guest first name and last name are required.'
    return
  }

  creating.value = true
  try {
    const payload: BookingPayload = {
      accommodation_type: newBooking.accommodation_type_id,
      accommodation_type_id: newBooking.accommodation_type_id,
      check_in: newBooking.check_in,
      check_out: newBooking.check_out,
      adults: newBooking.adults,
      children: newBooking.children,
      first_name: newBooking.first_name.trim(),
      last_name: newBooking.last_name.trim(),
      email: newBooking.email.trim(),
      phone: newBooking.phone.trim(),
      nationality: newBooking.nationality.trim(),
      notes: newBooking.notes.trim(),
    }
    await createBooking(payload)
    showCreateModal.value = false
    await refresh()
  } catch (err: any) {
    formError.value =
      err?.data?.detail ||
      err?.data?.check_out?.[0] ||
      err?.data?.adults?.[0] ||
      'Failed to create booking. Check your fields and try again.'
  } finally {
    creating.value = false
  }
}

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-4 py-2.5 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] px-4 py-8 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-7xl space-y-6">
      <header class="flex flex-wrap items-center justify-between gap-3">
        <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Bookings &amp; reservations</h1>
        <div class="flex flex-wrap items-center gap-2 text-sm">
          <button type="button" :disabled="pending" class="min-h-10 rounded-md border border-[#17362D]/20 bg-white px-3 font-semibold hover:bg-[#F2F5F0] disabled:opacity-50" @click="refresh()">
            {{ pending ? 'Refreshing...' : 'Refresh' }}
          </button>
          <button v-if="access?.can_manage_stays" type="button" class="min-h-10 rounded-md bg-[#17362D] px-3 font-semibold text-white hover:bg-[#1f473b]" @click="openCreateModal">
            New booking
          </button>
        </div>
      </header>

      <!-- Error Banner -->
      <div
        v-if="error"
        class="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
      >
        Bookings could not be loaded. <button type="button" class="font-semibold underline" @click="refresh()">Try again</button>
      </div>

      <!-- Filter Bar -->
      <div class="flex flex-col gap-3 rounded-xl border border-[#17362D]/15 bg-white p-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="flex flex-wrap gap-1" role="group" aria-label="Booking status">
          <button
            v-for="tab in statusTabs"
            :key="tab.key"
            type="button"
            @click="activeStatus = tab.key"
            :aria-pressed="activeStatus === tab.key"
            :class="[
              'min-h-9 rounded-md px-2.5 text-sm font-medium transition',
              activeStatus === tab.key
                ? 'bg-[#17362D] text-white'
                : 'text-[#17362D]/85 hover:bg-[#F2F5F0]',
            ]"
          >
            {{ tab.label }}
          </button>
        </div>

        <div class="w-full md:w-72">
          <NuxtLink v-if="linkedReference" to="/admin/bookings" class="text-sm underline">Show all bookings</NuxtLink>
          <input
            v-model="searchQuery"
            type="search"
            aria-label="Search bookings"
            placeholder="Search bookings..."
            :class="inputClass"
          >
        </div>
      </div>

      <div class="overflow-hidden rounded-xl border border-[#17362D]/15 bg-white">
        <div class="overflow-x-auto">
          <table role="table" aria-label="Reservations" class="block w-full text-left text-sm xl:table">
            <thead role="rowgroup" class="hidden border-b border-[#17362D]/10 bg-[#FAF9F6] text-xs font-semibold text-[#17362D]/75 xl:table-header-group">
              <tr role="row">
                <th scope="col" class="px-4 py-3">Guest and reference</th>
                <th scope="col" class="px-4 py-3">Stay</th>
                <th scope="col" class="px-4 py-3">Party</th>
                <th scope="col" class="px-4 py-3 text-right">Total</th>
                <th scope="col" class="px-4 py-3">Status</th>
                <th scope="col" class="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody role="rowgroup" class="block divide-y divide-[#17362D]/10 xl:table-row-group">
              <tr v-if="pending || !filteredBookings.length" role="row" class="block xl:table-row">
                <td colspan="6" role="cell" class="block px-4 py-10 text-center text-neutral-600 xl:table-cell">
                  {{ pending ? 'Loading bookings...' : error ? 'Bookings are unavailable.' : 'No bookings match your filters.' }}
                </td>
              </tr>
              <tr v-for="b in pending ? [] : filteredBookings" :key="b.id" role="row" class="grid grid-cols-2 items-start gap-x-3 gap-y-2 p-3 hover:bg-[#FAF9F6] sm:p-4 xl:table-row">
                <td role="cell" class="col-span-2 min-w-0 xl:px-4 xl:py-3">
                  <p class="break-words font-semibold">{{ getGuestFullName(b) }}</p>
                  <p class="mt-0.5 break-words font-mono text-xs text-[#17362D]/80">{{ b.booking_code }}</p>
                  <p v-if="b.phone || b.email" class="mt-0.5 break-words text-xs text-neutral-600">{{ b.phone || b.email }}</p>
                </td>
                <td role="cell" class="col-span-2 min-w-0 xl:px-4 xl:py-3">
                  <p class="font-medium">{{ getRoomLabel(b) }}</p>
                  <p class="mt-0.5 text-xs text-neutral-600"><time :datetime="b.check_in">{{ formatStayDate(b.check_in) }}</time> &ndash; <time :datetime="b.check_out">{{ formatStayDate(b.check_out) }}</time></p>
                </td>
                <td role="cell" class="text-xs text-neutral-700 xl:px-4 xl:py-3">
                  {{ b.adults }} {{ b.adults === 1 ? 'adult' : 'adults' }}<span v-if="b.children">, {{ b.children }} {{ b.children === 1 ? 'child' : 'children' }}</span>
                </td>
                <td role="cell" class="text-right font-semibold tabular-nums xl:px-4 xl:py-3">
                  <span class="mr-1 text-xs font-normal text-neutral-600 xl:hidden">Total</span>{{ bookingCurrency.format(Number(b.total_amount || 0)) }}
                </td>
                <td role="cell" class="col-span-2 xl:px-4 xl:py-3">
                  <span :class="['inline-block whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold', statusBadge(b.status)]">
                    {{ statusTabs.find(tab => tab.key === b.status)?.label || b.status.replaceAll('_', ' ') }}
                  </span>
                </td>
                <td role="cell" class="col-span-2 xl:px-4 xl:py-3">
                  <div class="flex flex-wrap gap-2 xl:justify-end">
                    <button v-if="canCheckIn(b)" type="button" :disabled="actionLoadingId === b.id" class="min-h-9 whitespace-nowrap rounded-md bg-[#17362D] px-2.5 text-xs font-semibold text-white hover:bg-[#1f473b] disabled:opacity-50" @click="handleCheckIn(b)">Check in</button>
                    <button v-if="access?.can_manage_stays && b.status === 'checked_in'" type="button" :disabled="actionLoadingId === b.id" class="min-h-9 whitespace-nowrap rounded-md bg-[#17362D] px-2.5 text-xs font-semibold text-white hover:bg-[#1f473b] disabled:opacity-50" @click="handleCheckOut(b)">Check out</button>
                    <button type="button" :aria-label="`Details for ${b.booking_code}`" class="min-h-9 rounded-md border border-[#17362D]/20 bg-white px-2.5 text-xs font-semibold hover:bg-[#F2F5F0]" @click="selectedBooking = b; cancellationError = ''">Details</button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>

    <!-- Booking Details Modal -->
    <div
      v-if="selectedBooking"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      @click.self="selectedBooking = null"
    >
      <div class="w-full max-w-lg rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-2xl">
        <div class="mb-5 flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Reservation Record
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
              Booking {{ selectedBooking.booking_code }}
            </h3>
            <p class="text-xs text-neutral-500">Created {{ selectedBooking.created_at || '-' }}</p>
          </div>
          <button
            type="button"
            @click="selectedBooking = null"
            class="cursor-pointer text-lg leading-none text-neutral-400 hover:text-[#17362D]"
          >
            ✕
          </button>
        </div>

        <div class="space-y-3 text-sm">
          <div class="flex justify-between">
            <span class="text-neutral-500">Guest</span>
            <span class="font-medium text-neutral-900">{{ getGuestFullName(selectedBooking) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-neutral-500">Email</span>
            <span>{{ selectedBooking.email || '-' }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-neutral-500">Phone</span>
            <span>{{ selectedBooking.phone || '-' }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-neutral-500">Nationality</span>
            <span>{{ selectedBooking.nationality || '-' }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-neutral-500">Room</span>
            <span class="font-medium">{{ getRoomLabel(selectedBooking) }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-neutral-500">Stay</span>
            <span>{{ selectedBooking.check_in }} → {{ selectedBooking.check_out }}</span>
          </div>
          <div class="flex justify-between">
            <span class="text-neutral-500">Guests</span>
            <span>{{ selectedBooking.adults }} Adults, {{ selectedBooking.children }} Children</span>
          </div>
          <div class="flex justify-between border-t border-neutral-100 pt-3">
            <span class="font-medium text-neutral-700">Total Amount</span>
            <span class="font-['Cinzel'] text-lg font-bold text-[#C8A45D]">
              ${{ Number(selectedBooking.total_amount || 0).toLocaleString() }}
            </span>
          </div>
          <div v-if="selectedBooking.notes" class="rounded-xl bg-[#FAF9F6] p-3.5 text-xs text-neutral-600">
            <p class="mb-1 font-semibold text-[#17362D]">Special Request:</p>
            <p>{{ selectedBooking.notes }}</p>
          </div>
        </div>

        <p v-if="cancellationError" role="alert" class="mt-3 text-sm text-red-800">{{ cancellationError }}</p>
        <p v-else-if="selectedBooking.status === 'cancelled'" role="status" class="mt-3 text-sm">Reservation cancelled.</p>
        <div class="mt-6 flex flex-wrap justify-end gap-2">
          <button v-if="access?.can_manage_stays && ['pending', 'confirmed'].includes(selectedBooking.status)"
            type="button" :disabled="actionLoadingId !== null" class="min-h-10 rounded-md border border-red-200 px-3 text-sm font-semibold text-red-800 disabled:opacity-50"
            @click="cancelBooking(selectedBooking)">Cancel reservation</button>
          <button
            type="button"
            @click="selectedBooking = null"
            class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#1f473b]"
          >
            Close
          </button>
        </div>
      </div>
    </div>

    <!-- New Booking Modal -->
    <div
      v-if="showCreateModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      @click.self="showCreateModal = false"
    >
      <div class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-[#17362D]/10 bg-white p-6 sm:p-8 shadow-2xl">
        <div class="mb-5 flex items-center justify-between border-b border-neutral-100 pb-4">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Front Desk
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
              New Walk-in / Phone Booking
            </h3>
          </div>
          <button
            type="button"
            @click="showCreateModal = false"
            class="cursor-pointer text-lg leading-none text-neutral-400 hover:text-[#17362D]"
          >
            ✕
          </button>
        </div>

        <div v-if="formError" class="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {{ formError }}
        </div>

        <form @submit.prevent="handleCreateBooking" class="space-y-4">
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Room / Villa
              </label>
              <select
                v-model.number="newBooking.accommodation_type_id"
                required
                :class="inputClass"
              >
                <option v-for="r in rooms" :key="r.id" :value="r.id">
                  {{ r.name }}
                </option>
              </select>
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Check In
              </label>
              <ResortDatePicker
                v-model="newBooking.check_in"
                placeholder="Select check-in"
                variant="admin"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Check Out
              </label>
              <ResortDatePicker
                v-model="newBooking.check_out"
                placeholder="Select check-out"
                :min-date="newBooking.check_in"
                variant="admin"
                align="right"
              />
            </div>

            <div
              v-if="availabilityMessage"
              :class="[
                'sm:col-span-2 rounded-xl px-4 py-2.5 text-xs font-medium',
                isAvailable === true
                  ? 'bg-emerald-50 text-[#17362D] border border-emerald-200'
                  : isAvailable === false
                    ? 'bg-red-50 text-red-700 border border-red-200'
                    : 'bg-[#FAF9F6] text-neutral-600',
              ]"
            >
              {{ availabilityMessage }}
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Adults
              </label>
              <input
                v-model.number="newBooking.adults"
                type="number"
                min="1"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Children
              </label>
              <input
                v-model.number="newBooking.children"
                type="number"
                min="0"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                First Name
              </label>
              <input
                v-model="newBooking.first_name"
                type="text"
                required
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Last Name
              </label>
              <input
                v-model="newBooking.last_name"
                type="text"
                required
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Email
              </label>
              <input
                v-model="newBooking.email"
                type="email"
                :class="inputClass"
              >
            </div>

            <div>
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Phone
              </label>
              <input
                v-model="newBooking.phone"
                type="text"
                required
                placeholder="+855"
                :class="inputClass"
              >
            </div>

            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Nationality
              </label>
              <input
                v-model="newBooking.nationality"
                type="text"
                placeholder="e.g. Cambodian"
                :class="inputClass"
              >
            </div>

            <div class="sm:col-span-2">
              <label class="mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500">
                Special Request
              </label>
              <textarea
                v-model="newBooking.notes"
                rows="3"
                :class="[inputClass, 'resize-none']"
              />
            </div>
          </div>

          <div class="flex justify-end gap-3 pt-4">
            <button
              type="button"
              @click="showCreateModal = false"
              class="cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              :disabled="creating || isAvailable === false"
              class="cursor-pointer rounded-full bg-[#17362D] px-6 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b] disabled:opacity-50"
            >
              {{ creating ? 'Creating...' : 'Create Booking' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
