<!-- app/pages/cart.vue -->
<script setup lang="ts">
import { reactive, ref, computed, watch, onMounted } from 'vue'
import { getCartItemTotal } from '~/composables/useCart'

useHead({
  title: 'Your Order | Samlot Diamond Resort',
})

const GUEST_PROFILE_KEY = 'samlot_guest_order_profile'
const PENDING_ORDER_KEY = 'samlot_pending_cart_order'
const COMPLETED_ORDERS_KEY = 'samlot_completed_orders'

const router = useRouter()
const { submitContact } = useApi()
const {
  items,
  stayItems,
  foodAndAddonItems,
  initCart,
  updateQty,
  removeItem,
  clearCart,
  itemCount,
  subtotal,
} = useCart()

type ServiceOption = 'dine_in' | 'deliver_to_stay' | 'pickup'
type PaymentOption = 'pay_at_restaurant' | 'charge_to_room' | 'bakong_khqr'

export interface PendingCartOrder {
  orderCode: string
  createdAt: string
  name: string
  firstName: string
  lastName: string
  phone: string
  serviceType: ServiceOption
  location: string
  servingTime: string
  paymentMethod: PaymentOption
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

const pendingOrder = useState<PendingCartOrder | null>('pending-cart-order', () => null)

const form = reactive({
  name: '',
  phone: '',
  serviceType: 'deliver_to_stay' as ServiceOption,
  location: '',
  servingTime: '',
  paymentMethod: 'bakong_khqr' as PaymentOption,
  notes: '',
})

const errors = reactive<Record<string, string>>({})
const status = ref<'idle' | 'sending'>('idle')
const serverError = ref('')

const staysSubtotal = computed(() =>
  Number(
    stayItems.value
      .reduce((sum, item) => sum + getCartItemTotal(item), 0)
      .toFixed(2)
  )
)

const diningSubtotal = computed(() =>
  Number(
    foodAndAddonItems.value
      .reduce((sum, item) => sum + getCartItemTotal(item), 0)
      .toFixed(2)
  )
)

const serviceOptions: Array<{ value: ServiceOption; label: string; short: string }> = [
  { value: 'deliver_to_stay', label: 'Deliver to Tent / Homestay', short: 'Deliver to Stay' },
  { value: 'dine_in', label: 'Dine at Resort', short: 'Dine at Resort' },
  { value: 'pickup', label: 'Orchard Pickup', short: 'Orchard Pickup' },
]

const paymentOptions: Array<{ value: PaymentOption; label: string; sub: string }> = [
  { value: 'bakong_khqr', label: 'Bakong KHQR', sub: 'Instant QR scan' },
  { value: 'charge_to_room', label: 'Bank Transfer', sub: 'ABA / ACLEDA' },
  { value: 'pay_at_restaurant', label: 'Pay at Resort', sub: 'Settle at check-in' },
]

const mapToBookingPayment = (method: PaymentOption) => {
  if (method === 'bakong_khqr') return 'bakong_khqr'
  if (method === 'charge_to_room') return 'bank_transfer'
  return 'pay_at_resort'
}

const splitName = (fullName: string) => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean)
  return {
    firstName: parts[0] || '',
    lastName: parts.slice(1).join(' '),
  }
}

const saveGuestProfile = () => {
  if (!import.meta.client) return
  try {
    localStorage.setItem(
      GUEST_PROFILE_KEY,
      JSON.stringify({
        name: form.name,
        phone: form.phone,
        serviceType: form.serviceType,
        location: form.location,
        servingTime: form.servingTime,
        paymentMethod: form.paymentMethod,
      })
    )
  } catch {
    // Ignore storage quota errors
  }
}

const restoreSavedState = () => {
  if (!import.meta.client) return
  try {
    const rawProfile = localStorage.getItem(GUEST_PROFILE_KEY)
    if (rawProfile) {
      const saved = JSON.parse(rawProfile)
      if (saved.name) form.name = saved.name
      if (saved.phone) form.phone = saved.phone
      if (saved.serviceType) form.serviceType = saved.serviceType
      if (saved.location) form.location = saved.location
      if (saved.servingTime) form.servingTime = saved.servingTime
      if (saved.paymentMethod) form.paymentMethod = saved.paymentMethod
    }

    if (!pendingOrder.value) {
      const rawPending = localStorage.getItem(PENDING_ORDER_KEY)
      if (rawPending) {
        pendingOrder.value = JSON.parse(rawPending)
      }
    }
  } catch {
    // Ignore malformed localStorage data
  }
}

const persistCompletedOrder = (order: PendingCartOrder) => {
  if (!import.meta.client) return
  try {
    localStorage.setItem(PENDING_ORDER_KEY, JSON.stringify(order))
    const rawHistory = localStorage.getItem(COMPLETED_ORDERS_KEY)
    const history: PendingCartOrder[] = rawHistory ? JSON.parse(rawHistory) : []
    const updated = [order, ...history.filter((o) => o.orderCode !== order.orderCode)].slice(0, 20)
    localStorage.setItem(COMPLETED_ORDERS_KEY, JSON.stringify(updated))
  } catch {
    // Ignore storage quota errors
  }
}

watch(
  () => [
    form.name,
    form.phone,
    form.serviceType,
    form.location,
    form.servingTime,
    form.paymentMethod,
  ],
  saveGuestProfile
)

const validate = () => {
  Object.keys(errors).forEach((k) => delete errors[k])
  if (!form.name.trim()) errors.name = 'Please enter your name.'
  if (!form.phone.trim()) errors.phone = 'Please enter your phone or Telegram.'
  if (form.serviceType === 'deliver_to_stay' && !form.location.trim()) {
    errors.location = 'Please enter your tent or homestay code (e.g. T-01, H-02).'
  }
  return Object.keys(errors).length === 0
}

const goToBookingAndPay = async () => {
  serverError.value = ''
  if (!items.value.length || !validate()) return

  status.value = 'sending'
  const generatedCode = `SDR-${Date.now().toString().slice(-6)}`
  const serviceLabel =
    serviceOptions.find((o) => o.value === form.serviceType)?.label || form.serviceType
  const paymentLabel =
    paymentOptions.find((p) => p.value === form.paymentMethod)?.label || form.paymentMethod

  const primaryStay = stayItems.value[0]
  const { firstName, lastName } = splitName(form.name)

  const orderSummaryNote = [
    `Order ${generatedCode} (${serviceLabel})`,
    form.location.trim() ? `Location: ${form.location.trim()}` : '',
    form.servingTime.trim() ? `Time: ${form.servingTime.trim()}` : '',
    form.notes.trim() ? `Notes: ${form.notes.trim()}` : '',
  ]
    .filter(Boolean)
    .join(' | ')

  const orderPayload: PendingCartOrder = {
    orderCode: generatedCode,
    createdAt: new Date().toISOString(),
    name: form.name.trim(),
    firstName,
    lastName,
    phone: form.phone.trim(),
    serviceType: form.serviceType,
    location: form.location.trim(),
    servingTime: form.servingTime.trim(),
    paymentMethod: form.paymentMethod,
    notes: form.notes.trim(),
    checkIn: primaryStay?.checkIn,
    checkOut: primaryStay?.checkOut,
    nights: primaryStay?.nights,
    itemCount: itemCount.value,
    subtotal: Number(subtotal.value.toFixed(2)),
    items: items.value.map((i) => ({
      id: i.id,
      name: i.name,
      price: Number(i.price),
      quantity: i.quantity,
      itemType: i.itemType,
      checkIn: i.checkIn,
      checkOut: i.checkOut,
      nights: i.nights,
      lead_time: i.lead_time,
    })),
  }

  pendingOrder.value = orderPayload
  saveGuestProfile()
  persistCompletedOrder(orderPayload)

  const itemLines = orderPayload.items
    .map((i) => {
      const lineTotal = (i.price * i.quantity * (i.itemType === 'stay' ? i.nights || 1 : 1)).toFixed(2)
      const stayMeta = i.checkIn && i.checkOut ? ` [${i.checkIn} -> ${i.checkOut}]` : ''
      const leadMeta = i.lead_time ? ` (${i.lead_time})` : ''
      return `• ${i.name} x${i.quantity}${stayMeta}${leadMeta} — $${lineTotal}`
    })
    .join('\n')

  try {
    await submitContact({
      name: orderPayload.name,
      phone: orderPayload.phone,
      email: 'guest-order@samlotdiamond.com',
      inquiry: 'Cart Order & Booking',
      ...(primaryStay?.checkIn ? { check_in: primaryStay.checkIn } : {}),
      ...(primaryStay?.checkOut ? { check_out: primaryStay.checkOut } : {}),
      message: [
        `Order Code: ${generatedCode}`,
        `Service: ${serviceLabel}`,
        orderPayload.location ? `Location: ${orderPayload.location}` : '',
        orderPayload.servingTime ? `Preferred Time: ${orderPayload.servingTime}` : '',
        `Payment: ${paymentLabel}`,
        '',
        'Items:',
        itemLines,
        '',
        `Total: $${orderPayload.subtotal.toFixed(2)}`,
        orderPayload.notes ? `Notes: ${orderPayload.notes}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
    })
  } catch {
    // Non-blocking: order is already saved locally so checkout continues
  }

  try {
    await router.push({
      path: '/booking',
      query: {
        fromCartOrder: '1',
        orderCode: generatedCode,
        payment: mapToBookingPayment(form.paymentMethod),
        firstName,
        ...(lastName ? { lastName } : {}),
        phone: form.phone.trim(),
        notes: orderSummaryNote,
        ...(primaryStay?.name ? { room: primaryStay.name } : {}),
        ...(primaryStay?.checkIn ? { checkIn: primaryStay.checkIn } : {}),
        ...(primaryStay?.checkOut ? { checkOut: primaryStay.checkOut } : {}),
      },
    })
  } catch (err: any) {
    serverError.value = err?.message || 'Unable to open booking & payment page.'
    status.value = 'idle'
  }
}

onMounted(() => {
  initCart()
  restoreSavedState()
})

const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-4 py-3 text-sm text-neutral-900 outline-none transition-all placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
const labelClass =
  'mb-1.5 block text-xs font-medium text-neutral-600'
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] pt-28 pb-24 md:pt-32 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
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
            Your Order Cart
          </h1>
        </div>

        <div class="flex items-center gap-5 text-xs font-semibold uppercase tracking-wider">
          <NuxtLink to="/restaurant" class="text-[#17362D] transition hover:text-[#C8A45D]">
            ← Back to Menu
          </NuxtLink>
        </div>
      </header>

      <!-- Empty State -->
      <div
        v-if="!items.length"
        class="mx-auto max-w-xl rounded-[2rem] border border-[#17362D]/10 bg-white p-12 text-center shadow-sm sm:p-16"
      >
        <div class="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C8A45D]/40 bg-[#F7F5F0] text-[#17362D]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" class="h-7 w-7">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 8h12l-1 11.5a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8L6 8Z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
        </div>

        <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
          Your cart is empty
        </h2>
        <p class="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-neutral-500">
          Begin curating your stay with our mountain tents, homestay cabins, dining sets, and fresh Samlot orchard harvests.
        </p>

        <div class="mt-9 flex flex-wrap justify-center gap-3.5">
          <NuxtLink
            to="/rooms"
            class="rounded-full border border-[#17362D]/25 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#17362D] transition hover:border-[#17362D] hover:bg-[#17362D]/5"
          >
            Explore Stays
          </NuxtLink>
        </div>
      </div>

      <!-- Stacked Flow: 1. Items First -> 2. Order & Payment After -->
      <div v-else class="space-y-8">
        <!-- STEP 1: Cart Items -->
        <section class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#17362D]/10 pb-4 text-xs">
            <p class="font-medium text-neutral-500">
              <strong class="font-semibold text-[#17362D]">{{ itemCount }}</strong>
              item{{ itemCount > 1 ? 's' : '' }} ready for booking &amp; payment
            </p>

            <button
              type="button"
              @click="clearCart"
              class="cursor-pointer font-medium text-neutral-400 transition hover:text-red-600"
            >
              Clear all
            </button>
          </div>

          <!-- Stays Group -->
          <div v-if="stayItems.length" class="space-y-3">
            <div class="flex items-baseline justify-between px-1">
              <h2 class="font-['Cinzel'] text-xs font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
                Stays &amp; Accommodations
              </h2>
              <span class="font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                ${{ staysSubtotal.toFixed(2) }}
              </span>
            </div>

            <div class="space-y-3">
              <article
                v-for="item in stayItems"
                :key="`${item.id}-${item.checkIn || ''}-${item.checkOut || ''}`"
                class="group flex flex-col gap-4 rounded-3xl border border-[#17362D]/10 bg-white p-4 shadow-[0_8px_24px_-12px_rgba(23,54,45,0.08)] sm:flex-row sm:items-center sm:p-5"
              >
                <div class="h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:h-24 sm:w-32">
                  <img
                    :src="item.image || '/picture/cam2.jpg'"
                    :alt="item.name"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  >
                </div>

                <div class="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div class="flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <span class="inline-block rounded-full bg-[#17362D]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#17362D]">
                        Stay
                      </span>
                      <h3 class="mt-1 truncate font-['Cinzel'] text-lg font-medium text-[#17362D]">
                        {{ item.name }}
                      </h3>
                      <p
                        v-if="item.checkIn && item.checkOut"
                        class="mt-0.5 text-xs text-neutral-500"
                      >
                        {{ item.checkIn }} <span class="mx-1 text-[#C8A45D]">→</span> {{ item.checkOut }}
                        <span class="mx-1.5 text-neutral-300">|</span>
                        {{ item.nights || 1 }} night{{ (item.nights || 1) > 1 ? 's' : '' }}
                      </p>
                    </div>

                    <div class="shrink-0 text-right">
                      <p class="font-['Cinzel'] text-lg font-semibold text-[#C8A45D]">
                        ${{ getCartItemTotal(item).toFixed(2) }}
                      </p>
                      <p class="text-[11px] text-neutral-400">
                        ${{ Number(item.price).toFixed(0) }} / night
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between border-t border-neutral-100 pt-2.5">
                    <div class="inline-flex items-center rounded-full border border-[#17362D]/15 bg-[#F7F5F0] px-1 py-0.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        @click="updateQty(item.id, -1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        −
                      </button>
                      <span class="w-7 text-center text-xs font-semibold text-[#17362D]">
                        {{ item.quantity }}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        @click="updateQty(item.id, 1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      @click="removeItem(item.id)"
                      class="cursor-pointer text-xs text-neutral-400 underline-offset-4 transition hover:text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>

          <!-- Dining & Orchards Group -->
          <div v-if="foodAndAddonItems.length" class="space-y-3">
            <div class="flex items-baseline justify-between px-1">
              <h2 class="font-['Cinzel'] text-xs font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
                Dining &amp; Orchard Harvests
              </h2>
              <span class="font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                ${{ diningSubtotal.toFixed(2) }}
              </span>
            </div>

            <div class="space-y-3">
              <article
                v-for="item in foodAndAddonItems"
                :key="item.id"
                class="group flex flex-col gap-4 rounded-3xl border border-[#17362D]/10 bg-white p-4 shadow-[0_8px_24px_-12px_rgba(23,54,45,0.08)] sm:flex-row sm:items-center sm:p-5"
              >
                <div class="h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:h-20 sm:w-28">
                  <img
                    :src="item.image || '/picture/f1.jpg'"
                    :alt="item.name"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  >
                </div>

                <div class="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                  <div class="flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <span class="inline-block rounded-full bg-[#17362D]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#17362D]">
                        {{ item.itemType === 'addon' ? 'Add-on' : 'Dining & Orchard' }}
                      </span>
                      <h3 class="mt-1 truncate font-['Cinzel'] text-base font-medium text-[#17362D]">
                        {{ item.name }}
                      </h3>
                      <p v-if="item.lead_time" class="mt-0.5 text-xs text-neutral-500">
                        ត្រូវកុម្មង់មុន: <span class="font-medium text-[#17362D]">{{ item.lead_time }}</span>
                      </p>
                    </div>

                    <div class="shrink-0 text-right">
                      <p class="font-['Cinzel'] text-base font-semibold text-[#C8A45D]">
                        ${{ getCartItemTotal(item).toFixed(2) }}
                      </p>
                      <p v-if="item.quantity > 1" class="text-[11px] text-neutral-400">
                        ${{ Number(item.price).toFixed(2) }} each
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between border-t border-neutral-100 pt-2.5">
                    <div class="inline-flex items-center rounded-full border border-[#17362D]/15 bg-[#F7F5F0] px-1 py-0.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        @click="updateQty(item.id, -1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        −
                      </button>
                      <span class="w-7 text-center text-xs font-semibold text-[#17362D]">
                        {{ item.quantity }}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        @click="updateQty(item.id, 1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      @click="removeItem(item.id)"
                      class="cursor-pointer text-xs text-neutral-400 underline-offset-4 transition hover:text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <!-- STEP 2: Order & Payment (bg-white, Placed After Items) -->
        <form
          class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 text-neutral-900 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.12)] sm:p-8 md:p-10"
          @submit.prevent="goToBookingAndPay"
        >
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200/80 pb-6">
            <div>
              <p class="font-['Cinzel'] text-[10px] uppercase tracking-[0.28em] text-[#C8A45D]">
                Step 2 • Checkout
              </p>
              <h2 class="mt-1 font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
                Order &amp; Payment
              </h2>
            </div>

            <div class="text-right">
              <p class="text-[10px] uppercase tracking-widest text-neutral-400">Total Due</p>
              <p class="font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
                ${{ subtotal.toFixed(2) }}
              </p>
            </div>
          </div>

          <div
            v-if="serverError"
            class="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
          >
            {{ serverError }}
          </div>

          <div class="mt-7 space-y-6">
            <!-- Service Option -->
            <div>
              <label :class="labelClass">Service Option</label>
              <div class="grid grid-cols-3 gap-2 rounded-2xl bg-[#FAF9F6] p-1.5 border border-neutral-200/80">
                <button
                  v-for="opt in serviceOptions"
                  :key="opt.value"
                  type="button"
                  @click="form.serviceType = opt.value"
                  :class="[
                    'cursor-pointer rounded-xl px-2 py-2.5 text-center text-xs font-semibold transition-all',
                    form.serviceType === opt.value
                      ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                      : 'text-neutral-600 hover:text-[#17362D]',
                  ]"
                >
                  {{ opt.short }}
                </button>
              </div>
            </div>

            <!-- Guest Info Grid -->
            <div class="grid gap-4 sm:grid-cols-2">
              <div>
                <label :class="labelClass">Full Name</label>
                <input v-model="form.name" type="text" placeholder="Your full name" :class="inputClass">
                <p v-if="errors.name" class="mt-1 text-xs text-red-600">{{ errors.name }}</p>
              </div>

              <div>
                <label :class="labelClass">Phone / Telegram</label>
                <input v-model="form.phone" type="tel" placeholder="+855" :class="inputClass">
                <p v-if="errors.phone" class="mt-1 text-xs text-red-600">{{ errors.phone }}</p>
              </div>

              <div>
                <label :class="labelClass">
                  {{ form.serviceType === 'deliver_to_stay' ? 'Tent / Cabin Code' : 'Table / Note' }}
                </label>
                <input
                  v-model="form.location"
                  type="text"
                  :placeholder="form.serviceType === 'deliver_to_stay' ? 'e.g. T-01, H-02' : 'Optional'"
                  :class="inputClass"
                >
                <p v-if="errors.location" class="mt-1 text-xs text-red-600">{{ errors.location }}</p>
              </div>

              <div>
                <label :class="labelClass">Preferred Time</label>
                <input
                  v-model="form.servingTime"
                  type="text"
                  placeholder="e.g. 6:00 PM"
                  :class="inputClass"
                >
              </div>
            </div>

            <!-- 3-Column Horizontal Payment Method Cards -->
            <div>
              <label :class="labelClass">Payment Method</label>
              <div class="grid gap-3 sm:grid-cols-3">
                <button
                  v-for="pay in paymentOptions"
                  :key="pay.value"
                  type="button"
                  @click="form.paymentMethod = pay.value"
                  :class="[
                    'cursor-pointer rounded-2xl border px-4 py-4 text-left transition-all',
                    form.paymentMethod === pay.value
                      ? 'border-[#C8A45D] bg-[#C8A45D]/10 ring-1 ring-[#C8A45D]/40'
                      : 'border-neutral-200 bg-[#FAF9F6]/60 hover:border-neutral-300 hover:bg-white',
                  ]"
                >
                  <p class="text-sm font-semibold text-neutral-900">
                    {{ pay.label }}
                  </p>
                  <p class="mt-0.5 text-xs text-neutral-500">
                    {{ pay.sub }}
                  </p>
                </button>
              </div>
            </div>

            <!-- Special Notes -->
            <div>
              <label :class="labelClass">Special Notes</label>
              <textarea
                v-model="form.notes"
                rows="2"
                placeholder="Spice level, allergies, or setup request..."
                :class="[inputClass, 'resize-none']"
              />
            </div>
          </div>

          <!-- Bottom Summary Bar & CTA -->
          <div class="mt-8 flex flex-col gap-5 border-t border-neutral-200/80 pt-6 sm:flex-row sm:items-center sm:justify-between">
            <div class="flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-neutral-500">
              <span v-if="staysSubtotal > 0">
                Stays: <strong class="text-neutral-900">${{ staysSubtotal.toFixed(2) }}</strong>
              </span>
              <span v-if="diningSubtotal > 0">
                Dining &amp; Orchards: <strong class="text-neutral-900">${{ diningSubtotal.toFixed(2) }}</strong>
              </span>
              <span>
                Items: <strong class="text-neutral-900">{{ itemCount }}</strong>
              </span>
            </div>

            <button
              type="submit"
              :disabled="status === 'sending'"
              class="w-full cursor-pointer rounded-full bg-[#17362D] px-9 py-4 text-sm font-semibold tracking-wide text-[#D4AF37] shadow-md transition-all hover:bg-[#1f473b] active:scale-[0.99] disabled:opacity-60 sm:w-auto"
            >
              {{ status === 'sending' ? 'Saving Order...' : 'Continue to Booking & Pay →' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>