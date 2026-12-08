<!-- app/pages/booking.vue -->
<script setup lang="ts">
import { computed, watch, onMounted } from 'vue'
import { useHead } from '#imports'
import { getCartItemTotal } from '~/composables/useCart'

useHead({
  title: 'Booking & Payment | Samlot Diamond Resort',
})

const GUEST_PROFILE_KEY = 'samlot_guest_order_profile'
const PENDING_ORDER_KEY = 'samlot_pending_cart_order'

interface PendingCartOrder {
  orderCode: string
  createdAt?: string
  name: string
  firstName?: string
  lastName?: string
  phone: string
  serviceType: 'dine_in' | 'deliver_to_stay' | 'pickup'
  location: string
  servingTime: string
  paymentMethod: 'pay_at_restaurant' | 'charge_to_room' | 'bakong_khqr'
  notes: string
  checkIn?: string
  checkOut?: string
  nights?: number
  itemCount: number
  subtotal: number
  items: Array<{
    id: number | string
    name: string
    price: number
    quantity: number
    itemType?: string
    checkIn?: string
    checkOut?: string
    nights?: number
    lead_time?: string
  }>
}

const route = useRoute()
const {
  items: cartItems,
  initCart,
  updateQty,
  removeItem,
  clearCart,
} = useCart()

const pendingOrder = useState<PendingCartOrder | null>('pending-cart-order', () => null)

const {
  form,
  rooms,
  bookingAddOns,
  selectedAddOnItems,
  toggleAddOn,
  errors,
  status,
  serverError,
  available,
  nights,
  rate,
  addonsTotal,
  total: stayAndAddonsTotal,
  bookingCode,
  activeBooking,
  isCheckingPayment,
  paymentMessage,
  verifyPaymentNow,
  submitTransferReference,
  switchPaymentMethod,
  reset,
  submit,
} = useBooking()

const selectedRoom = computed(
  () => rooms.value.find((room) => room.name === form.room || room.slug === form.room) ?? null
)

const hasRoomSelected = computed(() => Boolean(selectedRoom.value))

const isSameAsSelectedRoom = (item: any) => {
  if (!selectedRoom.value || item.itemType !== 'stay') return false
  const sameName =
    String(item.name || '').trim().toLowerCase() ===
    String(selectedRoom.value.name || '').trim().toLowerCase()
  const sameDates =
    (!item.checkIn || item.checkIn === form.checkIn) &&
    (!item.checkOut || item.checkOut === form.checkOut)
  return sameName && sameDates
}

const extraCartItems = computed(() =>
  cartItems.value.filter((item) => !isSameAsSelectedRoom(item))
)

const extraCartSubtotal = computed(() =>
  Number(
    extraCartItems.value
      .reduce((sum, item) => sum + getCartItemTotal(item), 0)
      .toFixed(2)
  )
)

const combinedTotal = computed(() =>
  Number((stayAndAddonsTotal.value + extraCartSubtotal.value).toFixed(2))
)

const toLocalIso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const addDaysIso = (isoDate: string, days: number) => {
  const [y, m, d] = isoDate.split('-').map(Number)
  if (!y || !m || !d) return ''
  return toLocalIso(new Date(y, m - 1, d + days))
}

const todayIso = toLocalIso(new Date())

watch(
  () => form.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!form.checkOut || form.checkOut <= newIn) {
      form.checkOut = addDaysIso(newIn, 1)
    }
  }
)

const mapCartPaymentMethod = (method?: string) => {
  if (method === 'bakong_khqr') return 'bakong_khqr'
  if (method === 'charge_to_room' || method === 'bank_transfer') return 'bank_transfer'
  if (method === 'pay_at_restaurant' || method === 'pay_at_resort') return 'pay_at_resort'
  return null
}

onMounted(() => {
  initCart()

  if (import.meta.client && !pendingOrder.value) {
    try {
      const rawPending = localStorage.getItem(PENDING_ORDER_KEY)
      if (rawPending) pendingOrder.value = JSON.parse(rawPending)
    } catch {
      // Ignore malformed storage
    }
  }

  const queryRoom = typeof route.query.room === 'string' ? route.query.room.trim() : ''
  const queryCheckIn = typeof route.query.checkIn === 'string' ? route.query.checkIn.trim() : ''
  const queryCheckOut = typeof route.query.checkOut === 'string' ? route.query.checkOut.trim() : ''

  if (queryRoom) form.room = queryRoom
  if (queryCheckIn) form.checkIn = queryCheckIn
  if (queryCheckOut) form.checkOut = queryCheckOut

  const fromCart = route.query.fromCartOrder === '1' || Boolean(pendingOrder.value)

  if (fromCart) {
    const qFirstName = typeof route.query.firstName === 'string' ? route.query.firstName.trim() : ''
    const qLastName = typeof route.query.lastName === 'string' ? route.query.lastName.trim() : ''
    const qPhone = typeof route.query.phone === 'string' ? route.query.phone.trim() : ''
    const qNotes = typeof route.query.notes === 'string' ? route.query.notes.trim() : ''
    const qPayment = typeof route.query.payment === 'string' ? route.query.payment.trim() : ''

    if (qFirstName && !form.firstName) form.firstName = qFirstName
    else if (pendingOrder.value?.firstName && !form.firstName) form.firstName = pendingOrder.value.firstName

    if (qLastName && !form.lastName) form.lastName = qLastName
    else if (pendingOrder.value?.lastName && !form.lastName) form.lastName = pendingOrder.value.lastName

    if (qPhone && !form.phone) form.phone = qPhone
    else if (pendingOrder.value?.phone && !form.phone) form.phone = pendingOrder.value.phone

    if (qNotes && !form.notes) form.notes = qNotes
    else if (pendingOrder.value?.notes && !form.notes) form.notes = pendingOrder.value.notes

    if (!form.checkIn && pendingOrder.value?.checkIn) form.checkIn = pendingOrder.value.checkIn
    if (!form.checkOut && pendingOrder.value?.checkOut) form.checkOut = pendingOrder.value.checkOut

    const mappedPay = mapCartPaymentMethod(qPayment || pendingOrder.value?.paymentMethod)
    if (mappedPay) form.paymentMethod = mappedPay
  } else if (import.meta.client) {
    try {
      const rawProfile = localStorage.getItem(GUEST_PROFILE_KEY)
      if (rawProfile) {
        const saved = JSON.parse(rawProfile)
        if (saved.name && !form.firstName) {
          const parts = String(saved.name).trim().split(/\s+/)
          form.firstName = parts[0] || ''
          if (parts.length > 1 && !form.lastName) form.lastName = parts.slice(1).join(' ')
        }
        if (saved.phone && !form.phone) form.phone = saved.phone
      }
    } catch {
      // Ignore malformed storage
    }
  }
})

const khqrImageUrl = computed(() => {
  const payload = activeBooking.value?.khqr_payload
  if (!payload) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(payload)}`
})

const handleFlexibleSubmit = async () => {
  const previousRoom = form.room
  const hasCartOrAddons = cartItems.value.length > 0 || selectedAddOnItems.value.length > 0

  if (!hasRoomSelected.value && hasCartOrAddons) {
    form.room = 'Dining & Orchard Order'
  }

  const cartLines = extraCartItems.value.map((c) => {
    const lineTotal = getCartItemTotal(c)
    const stayInfo =
      c.itemType === 'stay' && c.checkIn && c.checkOut
        ? ` [${c.checkIn}→${c.checkOut}, ${c.nights || 1}n]`
        : ''
    return `${c.name}${stayInfo} x${c.quantity} ($${lineTotal.toFixed(2)})`
  })

  const extraNotes = [
    pendingOrder.value?.orderCode ? `Cart Ref: ${pendingOrder.value.orderCode}` : '',
    cartLines.length ? `Cart Items: ${cartLines.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join(' | ')

  await submit({
    extraAmount: extraCartSubtotal.value,
    extraNotes,
    allowCartOnly: hasCartOrAddons,
  })

  if (status.value === 'sent' || status.value === 'awaiting_payment') {
    if (cartItems.value.length) clearCart()
    pendingOrder.value = null
    if (import.meta.client) {
      try {
        localStorage.removeItem(PENDING_ORDER_KEY)
      } catch {
        // Ignore storage errors
      }
    }
  } else {
    form.room = previousRoom
  }
}

const paymentMethods = [
  { value: 'bakong_khqr' as const, label: 'Bakong KHQR', sub: 'Instant QR scan' },
  { value: 'bank_transfer' as const, label: 'Bank Transfer', sub: 'ABA / ACLEDA' },
  { value: 'pay_at_resort' as const, label: 'Pay at Resort', sub: 'Settle at check-in' },
]

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-4 py-3 text-sm text-neutral-900 outline-none transition-all placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
const labelClass = 'mb-1.5 block text-xs font-medium text-neutral-600'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] pt-28 pb-24 md:pt-32 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <!-- Editorial Header -->
      <header class="mb-10 flex flex-col gap-5 border-b border-[#17362D]/12 pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <div class="mb-2 flex items-center gap-3">
            <span class="h-px w-8 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.32em] text-[#9E7C38]">
              Samlot Diamond Resort
            </p>
          </div>
          <h1 class="font-['Cinzel'] text-3xl font-medium tracking-tight text-[#17362D] sm:text-4xl">
            Booking &amp; Payment
          </h1>
        </div>

        <!-- Step Indicator -->
        <div class="flex items-center gap-3 text-xs">
          <NuxtLink
            to="/cart"
            class="inline-flex items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3.5 py-1.5 font-medium text-neutral-500 transition hover:border-[#17362D] hover:text-[#17362D]"
          >
            <span class="text-[10px]">01</span> Cart
          </NuxtLink>
          <span class="h-px w-5 bg-neutral-300" />
          <span class="inline-flex items-center gap-2 rounded-full bg-[#17362D] px-3.5 py-1.5 font-semibold text-[#D4AF37] shadow-sm">
            <span class="text-[10px] opacity-80">02</span> Booking &amp; Pay
          </span>
        </div>
      </header>

      <!-- Awaiting Payment -->
      <div
        v-if="status === 'awaiting_payment'"
        class="mx-auto max-w-2xl rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.12)] sm:p-10"
      >
        <div class="text-center">
          <p class="text-xs font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
            Complete Your Payment
          </p>
          <h2 class="mt-2 font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
            Booking Code: <span class="font-mono font-bold">{{ bookingCode }}</span>
          </h2>
          <p class="mt-2 text-sm text-neutral-500">
            {{ form.room }}
            <template v-if="selectedRoom">
              • {{ form.checkIn }} → {{ form.checkOut }} ({{ nights }} night{{ nights > 1 ? 's' : '' }})
            </template>
            <template v-else-if="form.checkIn">
              • {{ form.checkIn }}
            </template>
          </p>
          <p class="mt-3 font-['Cinzel'] text-2xl font-semibold text-[#C8A45D]">
            Total Due: ${{ activeBooking?.total_amount || combinedTotal.toFixed(2) }}
          </p>
        </div>

        <!-- Payment Switcher -->
        <div class="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF9F6] p-1.5 border border-neutral-200/80">
          <button
            v-for="pm in paymentMethods"
            :key="pm.value"
            type="button"
            @click="switchPaymentMethod(pm.value)"
            :class="[
              'cursor-pointer rounded-xl px-2 py-2.5 text-xs font-semibold transition-all sm:text-sm',
              form.paymentMethod === pm.value
                ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                : 'text-neutral-600 hover:text-[#17362D]',
            ]"
          >
            {{ pm.label }}
          </button>
        </div>

        <!-- Bakong KHQR -->
        <div v-if="form.paymentMethod === 'bakong_khqr'" class="mt-6 text-center">
          <div class="mx-auto inline-flex flex-col items-center rounded-2xl border border-neutral-200 bg-[#FAF9F6] p-5">
            <span class="mb-3 rounded-full bg-red-600 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
              KHQR • Bakong
            </span>
            <img
              v-if="khqrImageUrl"
              :src="khqrImageUrl"
              alt="Bakong KHQR Code"
              class="h-56 w-56 rounded-xl bg-white p-2 object-contain"
            >
            <p class="mt-3 max-w-xs text-xs text-neutral-500">
              Scan with Bakong, ABA, ACLEDA, Wing, or any KHQR banking app.
            </p>
          </div>

          <p v-if="paymentMessage" class="mt-4 text-xs font-medium text-amber-700 sm:text-sm">
            {{ paymentMessage }}
          </p>

          <div class="mt-6 flex justify-center">
            <button
              type="button"
              :disabled="isCheckingPayment"
              @click="verifyPaymentNow"
              class="w-full cursor-pointer rounded-full bg-[#17362D] px-8 py-3.5 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#1f473b] disabled:opacity-50 sm:w-auto"
            >
              {{ isCheckingPayment ? 'Checking Payment...' : 'I Have Paid — Verify Now' }}
            </button>
          </div>
        </div>

        <!-- Bank Transfer -->
        <div v-else-if="form.paymentMethod === 'bank_transfer'" class="mt-6 space-y-4">
          <div class="space-y-1.5 rounded-2xl bg-[#FAF9F6] border border-neutral-200/80 p-5 text-sm text-neutral-700">
            <p class="font-semibold text-[#17362D]">Samlot Diamond Resort Bank Details</p>
            <p>Bank: <span class="font-medium">ABA Bank / ACLEDA Bank</span></p>
            <p>Account Name: <span class="font-medium">SAMLOT DIAMOND RESORT</span></p>
            <p>Reference Note: <span class="font-mono font-bold text-[#17362D]">{{ bookingCode }}</span></p>
          </div>

          <div>
            <label :class="labelClass">Transaction Reference / Receipt ID</label>
            <input
              v-model="form.paymentReference"
              type="text"
              placeholder="Enter bank transfer reference ID"
              :class="inputClass"
            >
          </div>

          <p v-if="paymentMessage" class="text-xs font-medium text-red-600">
            {{ paymentMessage }}
          </p>

          <button
            type="button"
            :disabled="isCheckingPayment"
            @click="submitTransferReference"
            class="w-full cursor-pointer rounded-full bg-[#17362D] px-6 py-3.5 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#1f473b] disabled:opacity-50"
          >
            {{ isCheckingPayment ? 'Submitting...' : 'Submit Payment Reference' }}
          </button>
        </div>
      </div>

      <!-- Success State -->
      <div
        v-else-if="status === 'sent'"
        class="mx-auto max-w-2xl rounded-[2rem] border border-[#17362D]/10 bg-white p-8 text-center shadow-[0_18px_48px_-20px_rgba(23,54,45,0.12)] sm:p-12"
      >
        <p class="text-xs font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
          {{
            activeBooking?.payment_status === 'paid'
              ? 'Reservation & Payment Confirmed'
              : 'Reservation Confirmed'
          }}
        </p>
        <h2 class="mt-2 font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-4xl">
          Thank You, {{ form.firstName }}
        </h2>
        <p class="mt-3 text-sm text-neutral-500">
          Your booking request has been received. Please save your reservation code below.
        </p>

        <div class="my-7 rounded-2xl border border-neutral-200/80 bg-[#FAF9F6] p-6">
          <p class="text-xs uppercase tracking-widest text-neutral-500">Booking Code</p>
          <p class="mt-2 break-all font-mono text-2xl font-bold text-[#17362D]">
            {{ bookingCode }}
          </p>
          <p class="mt-3 text-xs text-neutral-600 sm:text-sm">
            {{ form.room }}
            <template v-if="selectedRoom">
              • {{ form.checkIn }} → {{ form.checkOut }} ({{ nights }} night{{ nights > 1 ? 's' : '' }})
            </template>
            <template v-else-if="form.checkIn">
              • {{ form.checkIn }}
            </template>
          </p>
          <p class="mt-2 font-['Cinzel'] text-xl font-semibold text-[#C8A45D]">
            Total: ${{ activeBooking?.total_amount || combinedTotal.toFixed(2) }}
          </p>
          <p class="mt-3 inline-block rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold capitalize text-emerald-900">
            Payment: {{ (activeBooking?.payment_status || form.paymentMethod).replace('_', ' ') }}
          </p>
        </div>

        <button
          type="button"
          class="w-full cursor-pointer rounded-full bg-[#17362D] px-8 py-3.5 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#1f473b] sm:w-auto"
          @click="reset"
        >
          Make Another Reservation
        </button>
      </div>

      <!-- Loading State -->
      <div
        v-else-if="status === 'sending'"
        class="mx-auto max-w-lg rounded-[2rem] border border-[#17362D]/10 bg-white p-10 text-center shadow-sm"
      >
        <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D]">
          Processing Reservation
        </h2>
        <p class="mt-2.5 text-sm text-neutral-500">
          Please wait while we prepare your reservation and payment details.
        </p>
      </div>

      <!-- Error State -->
      <div
        v-else-if="status === 'error'"
        class="mx-auto max-w-lg rounded-[2rem] border border-red-200 bg-white p-10 text-center shadow-sm"
      >
        <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D]">
          Reservation Failed
        </h2>
        <p class="mt-2.5 text-sm text-red-600">
          {{ serverError }}
        </p>
        <button
          type="button"
          class="mt-6 w-full cursor-pointer rounded-full bg-[#17362D] px-8 py-3.5 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#1f473b] sm:w-auto"
          @click="reset"
        >
          Try Again
        </button>
      </div>

      <!-- Main Form + Summary Sidebar -->
      <div
        v-else
        id="booking-form"
        class="grid items-start gap-8 lg:grid-cols-[1fr_360px]"
      >
        <!-- Left: Reservation Form -->
        <form
          class="min-w-0 space-y-7 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)] sm:p-8"
          @submit.prevent="handleFlexibleSubmit"
        >
          <div class="flex flex-wrap items-center justify-between gap-2 border-b border-neutral-200/80 pb-4">
            <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D]">
              Reservation Details
            </h2>
            <span
              v-if="pendingOrder?.orderCode"
              class="rounded-full bg-[#C8A45D]/15 px-3 py-1 font-mono text-xs font-semibold text-[#8C6D1F]"
            >
              Ref: {{ pendingOrder.orderCode }}
            </span>
          </div>

          <!-- Room Selector -->
          <div v-if="rooms.length">
            <div class="mb-2.5 flex items-center justify-between gap-2">
              <label class="text-xs font-medium text-neutral-600">
                Choose Your Stay <span class="text-neutral-400">(Optional for cart orders)</span>
              </label>
              <button
                v-if="form.room"
                type="button"
                @click="form.room = ''"
                class="cursor-pointer text-xs font-semibold text-[#9E7C38] hover:underline"
              >
                Clear Room
              </button>
            </div>

            <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              <button
                v-for="room in rooms"
                :key="room.id"
                type="button"
                @click="form.room = form.room === room.name ? '' : room.name"
                :class="[
                  'group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition-all',
                  form.room === room.name
                    ? 'border-[#C8A45D] bg-[#C8A45D]/10 ring-1 ring-[#C8A45D]/40'
                    : 'border-neutral-200 bg-[#FAF9F6]/60 hover:border-neutral-300 hover:bg-white',
                ]"
              >
                <div class="relative h-24 w-full overflow-hidden bg-neutral-100">
                  <img
                    :src="room.cover_image || '/picture/cam2.jpg'"
                    :alt="room.name"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  >
                  <span
                    v-if="form.room === room.name"
                    class="absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-[#17362D] text-[#D4AF37]"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" class="h-3 w-3">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                </div>

                <div class="p-3">
                  <p class="font-['Cinzel'] text-sm font-medium text-[#17362D]">
                    {{ room.name }}
                  </p>
                  <p class="mt-0.5 text-xs font-semibold text-[#9E7C38]">
                    ${{ Number(room.price_per_night) }}
                    <span class="font-normal text-neutral-400">/ night</span>
                  </p>
                </div>
              </button>
            </div>

            <p v-if="errors.room && !cartItems.length && !selectedAddOnItems.length" class="mt-2 text-xs text-red-600">
              {{ errors.room }}
            </p>
            <template v-else-if="selectedRoom">
              <p v-if="available === true" class="mt-2 text-xs font-medium text-emerald-700">
                Available for your selected dates.
              </p>
              <p v-else-if="available === false" class="mt-2 text-xs font-medium text-red-600">
                Not available for your selected dates.
              </p>
            </template>
          </div>

          <!-- Dates & Guests -->
          <div class="grid gap-4 sm:grid-cols-2">
            <div class="relative z-20">
              <label :class="labelClass">Check In</label>
              <ResortDatePicker
                v-model="form.checkIn"
                placeholder="Select check-in date"
                :min-date="todayIso"
              />
              <p v-if="errors.checkIn" class="mt-1 text-xs text-red-600">{{ errors.checkIn }}</p>
            </div>

            <div class="relative z-10">
              <label :class="labelClass">Check Out</label>
              <ResortDatePicker
                v-model="form.checkOut"
                placeholder="Select check-out date"
                :min-date="form.checkIn || todayIso"
                align="right"
              />
              <p v-if="errors.checkOut" class="mt-1 text-xs text-red-600">{{ errors.checkOut }}</p>
            </div>

            <div>
              <label :class="labelClass">Adults</label>
              <input v-model.number="form.adults" type="number" min="1" :class="inputClass">
              <p v-if="errors.adults" class="mt-1 text-xs text-red-600">{{ errors.adults }}</p>
            </div>

            <div>
              <label :class="labelClass">Children</label>
              <input v-model.number="form.children" type="number" min="0" :class="inputClass">
              <p v-if="errors.children" class="mt-1 text-xs text-red-600">{{ errors.children }}</p>
            </div>
          </div>

          <!-- Add-ons & Linked Cart Items (Shown cleanly) -->
          <div class="space-y-4  p-4 sm:p-5">
    
            <div v-if="extraCartItems.length" class="border-t border-neutral-200/80 pt-4">
              <div class="mb-2 flex items-center justify-between">
                <p class="text-xs font-semibold uppercase tracking-wider text-[#9E7C38]">
                  Cart Items ({{ extraCartItems.length }})
                </p>
                <NuxtLink to="/cart" class="text-xs font-medium text-[#17362D] hover:underline">
                  Edit Cart
                </NuxtLink>
              </div>

              <div class="space-y-2">
                <div
                  v-for="item in extraCartItems"
                  :key="`${item.id}-${item.checkIn || ''}-${item.checkOut || ''}`"
                  class="flex items-center justify-between gap-3 rounded-xl border border-neutral-200/70 bg-white px-3.5 py-2.5 text-xs"
                >
                  <div class="min-w-0 flex-1">
                    <p class="truncate font-medium text-[#17362D]">{{ item.name }}</p>
                    <p class="truncate text-[11px] text-neutral-500">
                      ${{ getCartItemTotal(item).toFixed(2) }}
                      <template v-if="item.itemType === 'stay' && item.nights">
                        • {{ item.nights }}n ({{ item.checkIn }} → {{ item.checkOut }})
                      </template>
                      <template v-else>
                        • ${{ Number(item.price).toFixed(2) }} × {{ item.quantity }}
                      </template>
                    </p>
                  </div>
                  <div class="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      @click="updateQty(item.id, -1)"
                      class="h-6 w-6 cursor-pointer rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-100"
                    >
                      −
                    </button>
                    <span class="w-5 text-center font-semibold text-[#17362D]">{{ item.quantity }}</span>
                    <button
                      type="button"
                      @click="updateQty(item.id, 1)"
                      class="h-6 w-6 cursor-pointer rounded-full border border-neutral-200 text-neutral-700 hover:bg-neutral-100"
                    >
                      +
                    </button>
                    <button
                      type="button"
                      @click="removeItem(item.id)"
                      class="ml-1 cursor-pointer text-neutral-400 hover:text-red-600"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Guest Information -->
          <div class="grid gap-4 sm:grid-cols-2">
            <div>
              <label :class="labelClass">First Name</label>
              <input v-model="form.firstName" type="text" placeholder="First name" :class="inputClass">
              <p v-if="errors.firstName" class="mt-1 text-xs text-red-600">{{ errors.firstName }}</p>
            </div>

            <div>
              <label :class="labelClass">Last Name</label>
              <input v-model="form.lastName" type="text" placeholder="Last name" :class="inputClass">
              <p v-if="errors.lastName" class="mt-1 text-xs text-red-600">{{ errors.lastName }}</p>
            </div>

            <div>
              <label :class="labelClass">Phone / Telegram</label>
              <input v-model="form.phone" type="text" placeholder="+855" :class="inputClass">
              <p v-if="errors.phone" class="mt-1 text-xs text-red-600">{{ errors.phone }}</p>
            </div>

            <div>
              <label :class="labelClass">Email <span class="text-neutral-400">(Optional)</span></label>
              <input v-model="form.email" type="email" placeholder="guest@example.com" :class="inputClass">
            </div>
          </div>

          <!-- 3-Column Horizontal Payment Method Cards -->
          <div>
            <label :class="labelClass">Payment Method</label>
            <div class="grid gap-3 sm:grid-cols-3">
              <button
                v-for="pm in paymentMethods"
                :key="pm.value"
                type="button"
                @click="form.paymentMethod = pm.value"
                :class="[
                  'cursor-pointer rounded-2xl border px-4 py-4 text-left transition-all',
                  form.paymentMethod === pm.value
                    ? 'border-[#C8A45D] bg-[#C8A45D]/10 ring-1 ring-[#C8A45D]/40'
                    : 'border-neutral-200 bg-[#FAF9F6]/60 hover:border-neutral-300 hover:bg-white',
                ]"
              >
                <p class="text-sm font-semibold text-neutral-900">{{ pm.label }}</p>
                <p class="mt-0.5 text-xs text-neutral-500">{{ pm.sub }}</p>
              </button>
            </div>
          </div>

          <!-- Special Request -->
          <div>
            <label :class="labelClass">Special Request</label>
            <textarea
              v-model="form.notes"
              rows="3"
              placeholder="Any special requests or arrival notes..."
              :class="[inputClass, 'resize-none']"
            />
          </div>

          <div
            v-if="serverError"
            class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {{ serverError }}
          </div>

          <div class="flex justify-end pt-2">
            <button
              type="submit"
              :disabled="hasRoomSelected && available === false"
              class="w-full cursor-pointer rounded-full bg-[#17362D] px-9 py-4 text-sm font-semibold tracking-wide text-[#D4AF37] shadow-md transition hover:bg-[#1f473b] active:scale-[0.99] disabled:opacity-50 sm:w-auto"
            >
              {{
                form.paymentMethod === 'pay_at_resort'
                  ? 'Confirm Booking'
                  : 'Proceed to Payment →'
              }}
            </button>
          </div>
        </form>

        <!-- Right: Sticky Summary Card -->
        <aside class="h-fit min-w-0 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)] sm:p-7 lg:sticky lg:top-28">
          <h3 class="font-['Cinzel'] text-xl font-medium text-[#17362D]">
            Order Summary
          </h3>

          <div
            v-if="selectedRoom"
            class="mt-4 overflow-hidden rounded-2xl border border-neutral-200/80 bg-[#FAF9F6]"
          >
            <img
              :src="selectedRoom.cover_image || '/picture/cam2.jpg'"
              :alt="selectedRoom.name"
              class="h-32 w-full object-cover"
            >
            <div class="p-3.5">
              <p class="font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                {{ selectedRoom.name }}
              </p>
              <p class="mt-0.5 text-xs font-medium text-[#9E7C38]">
                ${{ Number(selectedRoom.price_per_night) }} / night
              </p>
            </div>
          </div>

          <div class="mt-5 space-y-3 text-sm">
            <div class="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <span class="text-neutral-500">Stay</span>
              <span class="max-w-[180px] truncate text-right font-medium text-[#17362D]">
                {{ selectedRoom ? selectedRoom.name : (form.room || 'None selected') }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <span class="text-neutral-500">Dates</span>
              <span class="font-medium text-[#17362D]">
                {{ form.checkIn || '-' }} → {{ form.checkOut || '-' }}
              </span>
            </div>
            <div class="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <span class="text-neutral-500">Nights</span>
              <span class="font-medium text-[#17362D]">{{ nights }}</span>
            </div>
            <div v-if="Number(rate) > 0" class="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <span class="text-neutral-500">Rate</span>
              <span class="font-medium text-[#17362D]">${{ Number(rate) }} / night</span>
            </div>
            <div v-if="addonsTotal > 0" class="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <span class="text-neutral-500">Add-ons ({{ selectedAddOnItems.length }})</span>
              <span class="font-medium text-[#17362D]">${{ addonsTotal.toFixed(2) }}</span>
            </div>
            <div v-if="extraCartSubtotal > 0" class="flex items-center justify-between gap-3 border-b border-neutral-100 pb-3">
              <span class="text-neutral-500">Cart Items ({{ extraCartItems.length }})</span>
              <span class="font-medium text-[#17362D]">${{ extraCartSubtotal.toFixed(2) }}</span>
            </div>
          </div>

          <div class="mt-5 rounded-2xl bg-[#17362D] p-5 text-white">
            <div class="flex items-baseline justify-between gap-3">
              <span class="text-xs uppercase tracking-widest text-white/70">Total Due</span>
              <span class="font-['Cinzel'] text-3xl font-semibold text-[#D4AF37]">
                ${{ combinedTotal.toFixed(2) }}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>