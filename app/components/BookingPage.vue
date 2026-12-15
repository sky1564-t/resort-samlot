<script setup lang="ts">
import SharedPaymentStatus from './SharedPaymentStatus.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { StayLine } from '~/types/quote'
import type { Room } from '~/types/room'

useHead({ title: 'Booking & Payment | Samlot Diamond Resort' })

const route = useRoute()
const draft = useStayDraft()
const fromSearch = route.query.stay === 'selected'
const { stayItems, initCart, removeItem } = useCart()
const {
  form, rooms, bookingAddOns, toggleAddOn, errors, status, serverError, mustRequote,
  bookingCode, activeBooking, isCheckingPayment, paymentMessage, verifyPaymentNow,
  submitTransferReference, switchPaymentMethod, reset, submit, validateGuest,
} = useBooking()

const step = ref(1)
const lines = ref<StayLine[]>(fromSearch ? (draft.value?.lines || []).map(line => ({ ...line })) : [])
if (fromSearch && draft.value) {
  form.checkIn = draft.value.check_in ?? ''
  form.checkOut = draft.value.check_out ?? ''
  form.addons = [...draft.value.extras]
}
const stepHeading = ref<HTMLElement>()
const cartDatesChanged = ref(false)
const useCartSelection = route.query.fromCartOrder === '1'
const pendingOrder = useState<{ firstName?: string; lastName?: string; phone?: string; notes?: string } | null>('pending-cart-order', () => null)
const numChildren = Number(route.query.children || 0)
if (Number.isInteger(numChildren) && numChildren >= 0) form.children = numChildren

const dateLabel = computed(() => [form.checkIn, form.checkOut].filter(Boolean).join(' ? '))
const selectedLine = (id: number) => lines.value.find(line => line.accommodation_type === id)

const toggleRoom = (room: Room) => {
  if (selectedLine(room.id)) {
    lines.value = lines.value.filter(line => line.accommodation_type !== room.id)
    return
  }
  lines.value.push({
    accommodation_type: room.id,
    quantity: 1,
    adults: Math.min(form.adults, room.max_adults),
    children: Math.min(form.children, room.max_children),
  })
}

onMounted(() => {
  initCart()
  clearLegacyCheckoutStorage()
  if (useCartSelection) {
    const pending = pendingOrder.value
    if (pending) {
      form.firstName = pending.firstName || ''
      form.lastName = pending.lastName || ''
      form.phone = pending.phone || ''
      form.notes = pending.notes || ''
    }
    if (route.query.payment === 'bank_transfer' || route.query.payment === 'pay_at_resort') form.paymentMethod = route.query.payment
    cartDatesChanged.value = stayItems.value.some(item => item.checkIn !== form.checkIn || item.checkOut !== form.checkOut)
  }
  untilRoomsReady()
  if (lines.value.length) void refreshQuote()
})

// initialize the selection after the room catalog is available.
const untilRoomsReady = () => {
  const applySelection = () => {
    if (lines.value.length) return
    if (useCartSelection) {
      for (const item of stayItems.value) {
        const room = rooms.value.find(candidate => `stay-${candidate.id}` === String(item.id))
        if (!room) continue
        if (!selectedLine(room.id)) {
          toggleRoom(room)
          const line = selectedLine(room.id)!
          line.quantity = item.quantity
          line.adults = item.adults ?? line.adults
          line.children = item.children ?? line.children
        } else {
          selectedLine(room.id)!.quantity += item.quantity
        }
      }
    } else {
      const room = rooms.value.find(candidate => candidate.name === form.room || candidate.slug === form.room)
      if (room) toggleRoom(room)
    }
  }
  if (rooms.value.length) applySelection()
  else watch(rooms, applySelection, { once: true })
}

const selection = computed(() => ({
  check_in: form.checkIn,
  check_out: form.checkOut,
  lines: lines.value,
  extras: form.addons,
}))
const { quote, quoting, quoteError, refreshQuote } = useLiveStayQuote(selection)
watch(selection, (value) => {
  if (fromSearch) draft.value = { ...value, lines: value.lines.map(line => ({ ...line })), extras: [...value.extras] }
}, { deep: true })

const goToStep = async (next: number) => {
  step.value = next
  await nextTick()
  stepHeading.value?.focus()
}

const getQuote = async () => {
  if (quoting.value) return
  if (quote.value || await refreshQuote()) await goToStep(2)
}

const advance = async () => {
  if (step.value === 1) {
    await getQuote()
  } else if (step.value === 2) {
    if (validateGuest()) await goToStep(3)
    else await nextTick(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
  } else if (quote.value) {
    await submit(quote.value.quote_token)
    if (status.value === 'sent' || status.value === 'awaiting_payment') {
      draft.value = null
      if (useCartSelection) {
        const ids = new Set(lines.value.map(line => `stay-${line.accommodation_type}`))
        for (const item of stayItems.value) if (ids.has(String(item.id))) removeItem(item.id)
        pendingOrder.value = null
      }
    } else if (status.value === 'error' && mustRequote.value) {
      quote.value = null
    }
  }
}

// retry the same submission when the server may already have accepted it.
async function retryReservation() {
  if (quote.value) {
    await advance()
  } else {
    status.value = 'idle'
    await goToStep(1)
  }
}

const restart = () => {
  reset()
  lines.value = []
  quote.value = null
  void goToStep(1)
}

const currentStep = computed(() => status.value === 'sent' ? 4 : status.value === 'awaiting_payment' ? 3 : step.value)

const khqrImageUrl = computed(() => {
  const payload = activeBooking.value?.khqr_payload
  return payload ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(payload)}` : ''
})

const paymentMethods = [
  { value: 'bakong_khqr', label: 'Bakong KHQR', sub: 'Scan a KHQR code' },
  { value: 'bank_transfer', label: 'Bank transfer', sub: 'Submit a transfer reference' },
  { value: 'pay_at_resort', label: 'Pay at resort', sub: 'Settle at the resort' },
] as const
const inputClass = 'mt-1 w-full rounded-xl border border-neutral-300 bg-white px-3 py-2.5 text-[#17362D] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#17362D]'
const labelClass = 'block text-sm font-medium text-[#17362D]'
const money = (amount: string | number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))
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

        <NuxtLink v-if="currentStep === 1" to="/rooms" class="self-start text-sm font-medium underline">Back to accommodations</NuxtLink>
      </header>
      <ol aria-label="Booking progress" class="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <li v-for="(label, index) in ['Select stay', 'Guest details', 'Review & payment', 'Confirmation']"
          :key="label" :aria-current="currentStep === index + 1 ? 'step' : undefined"
          class="rounded-xl border px-3 py-2 text-sm"
          :class="currentStep === index + 1 ? 'border-[#17362D] bg-[#17362D] font-semibold text-white' : 'border-[#17362D]/15 text-[#17362D]'">
          {{ index + 1 }}. {{ label }}
        </li>
      </ol>

      <SharedPaymentStatus v-if="status === 'awaiting_payment' && activeBooking?.payment_attempt" :receipt="activeBooking" @updated="activeBooking = $event" />

      <!-- Awaiting Payment -->
      <div
        v-else-if="status === 'awaiting_payment'"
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
            {{ activeBooking?.room_name }}
            <template v-if="activeBooking?.check_in">
              · {{ activeBooking.check_in }} → {{ activeBooking.check_out }}
            </template>
            <template v-else-if="activeBooking?.check_in">
              • {{ activeBooking?.check_in }}
            </template>
          </p>
          <p class="mt-3 font-['Cinzel'] text-2xl font-semibold text-[#C8A45D]">
            Total Due: ${{ activeBooking?.total_amount }}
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
              : 'Reservation Request Received'
          }}
        </p>
        <h2 class="mt-2 font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-4xl">
          {{ form.firstName ? `Thank you, ${form.firstName}` : 'Thank you' }}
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
            {{ activeBooking?.room_name }}
            <template v-if="activeBooking?.check_in">
              · {{ activeBooking.check_in }} → {{ activeBooking.check_out }}
            </template>
            <template v-else-if="activeBooking?.check_in">
              • {{ activeBooking?.check_in }}
            </template>
          </p>
          <RoomsReservationSummary v-if="activeBooking?.price_snapshot?.lines?.length"
            :quote="activeBooking.price_snapshot" class="mt-4 text-left" />
          <p v-else class="mt-2 font-['Cinzel'] text-xl font-semibold text-[#C8A45D]">
            Total: ${{ activeBooking?.total_amount }}
          </p>
          <p class="mt-3 inline-block rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold capitalize text-emerald-900">
            Payment: {{ (activeBooking?.payment_status || form.paymentMethod).replace('_', ' ') }}
          </p>
        </div>

        <button
          type="button"
          class="w-full cursor-pointer rounded-full bg-[#17362D] px-8 py-3.5 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#1f473b] sm:w-auto"
          @click="restart"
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
          Reservation Could Not Be Confirmed
        </h2>
        <p class="mt-2.5 text-sm text-red-600">
          {{ serverError }}
        </p>
        <button
          type="button"
          class="mt-6 w-full cursor-pointer rounded-full bg-[#17362D] px-8 py-3.5 text-sm font-semibold text-[#D4AF37] transition hover:bg-[#1f473b] sm:w-auto"
          @click="retryReservation"
        >
          {{ quote ? 'Retry reservation' : 'Review current availability' }}
        </button>
      </div>

      <div v-else id="booking-form" class="grid items-start gap-8 pb-24 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-0">
        <form class="min-w-0 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)] sm:p-8" @submit.prevent="advance">
          <h2 ref="stepHeading" tabindex="-1" class="mb-5 font-['Cinzel'] text-2xl text-[#17362D] focus:outline-none">
            {{ ['Choose your accommodation', 'Who is staying?', 'Review and reserve'][step - 1] }}
          </h2>

          <div v-if="step === 1" class="space-y-6">
            <p v-if="cartDatesChanged" class="rounded-xl bg-[#FAF4E6] p-3 text-sm">Cart stays had different dates. Review the shared date range below before requesting a quote.</p>
            <div class="grid gap-4 sm:grid-cols-2">
              <ResortDatePicker v-model="form.checkIn" label="Check-in" />
              <ResortDatePicker v-model="form.checkOut" label="Check-out" :min-date="form.checkIn" />
            </div>
            <p v-if="!rooms.length" role="status" class="text-sm text-neutral-600">No accommodations are available to select. <NuxtLink to="/rooms" class="underline">Return to rooms</NuxtLink></p>
            <div class="grid gap-4 sm:grid-cols-2">
              <div v-for="room in rooms" :key="room.id" class="overflow-hidden rounded-2xl border" :class="selectedLine(room.id) ? 'border-[#C8A45D]' : 'border-neutral-200'">
                <ResponsiveImage :src="room.cover_image || '/picture/cam2.jpg'" :variants="room.image_variants" :alt="room.name" sizes="(min-width: 768px) 30vw, 90vw" class="h-32 w-full object-cover" />
                <div class="p-4">
                  <button type="button" :aria-pressed="!!selectedLine(room.id)" class="w-full text-left text-[#17362D]" @click="toggleRoom(room)">
                    <span class="block font-['Cinzel'] text-base">{{ room.name }}</span>
                    <span class="text-sm underline">{{ selectedLine(room.id) ? 'Remove from stay' : 'Select room' }}</span>
                  </button>
                  <template v-for="line in lines.filter(item => item.accommodation_type === room.id)" :key="line.accommodation_type">
                    <div class="mt-3 grid grid-cols-3 gap-2">
                      <label class="text-xs">Rooms<input v-model.number="line.quantity" type="number" min="1" max="20" required :class="inputClass"></label>
                      <label class="text-xs">Adults / room<input v-model.number="line.adults" type="number" min="1" :max="room.max_adults" required :class="inputClass"></label>
                      <label class="text-xs">Children / room<input v-model.number="line.children" type="number" min="0" :max="room.max_children" required :class="inputClass"></label>
                    </div>
                  </template>
                </div>
              </div>
            </div>
            <details class="rounded-2xl bg-[#FAF9F6] p-4 text-[#17362D]" :open="form.addons.length > 0">
              <summary class="cursor-pointer font-medium">Optional stay extras</summary>
              <div class="mt-3 grid gap-3 sm:grid-cols-2">
                <label v-for="extra in bookingAddOns" :key="extra.id" class="flex gap-2 text-sm">
                  <input type="checkbox" class="accent-[#17362D]" :checked="form.addons.includes(extra.id)" @change="toggleAddOn(extra.id)">
                  {{ extra.label }}
                </label>
              </div>
            </details>
          </div>

          <div v-else-if="step === 2" class="grid gap-4 sm:grid-cols-2">
            <label class="text-sm">First name<input v-model="form.firstName" required autocomplete="given-name" :aria-invalid="!!errors.firstName" :class="inputClass"><span v-if="errors.firstName" class="text-red-700">{{ errors.firstName }}</span></label>
            <label class="text-sm">Last name<input v-model="form.lastName" required autocomplete="family-name" :aria-invalid="!!errors.lastName" :class="inputClass"><span v-if="errors.lastName" class="text-red-700">{{ errors.lastName }}</span></label>
            <label class="text-sm">Phone<input v-model="form.phone" required type="tel" autocomplete="tel" :aria-invalid="!!errors.phone" :class="inputClass"><span v-if="errors.phone" class="text-red-700">{{ errors.phone }}</span></label>
            <label class="text-sm">Email (optional)<input v-model="form.email" type="email" autocomplete="email" :class="inputClass"></label>
            <label class="text-sm sm:col-span-2">Special requests<textarea v-model="form.notes" rows="3" maxlength="2000" :class="inputClass" /></label>
          </div>

          <fieldset v-else class="grid gap-3">
            <legend class="mb-2 text-sm font-medium">Payment method</legend>
            <div class="flex flex-wrap gap-4 text-sm">
              <button type="button" class="underline" @click="goToStep(1)">Edit dates or rooms</button>
              <button type="button" class="underline" @click="goToStep(2)">Edit guest details</button>
            </div>
            <label v-for="method in paymentMethods" :key="method.value" class="flex cursor-pointer gap-3 rounded-xl border p-4" :class="form.paymentMethod === method.value ? 'border-[#C8A45D] bg-[#FAF4E6]' : 'border-neutral-200'">
              <input v-model="form.paymentMethod" type="radio" name="payment" :value="method.value" class="accent-[#17362D]">
              <span><strong class="block text-[#17362D]">{{ method.label }}</strong><span class="text-sm text-neutral-600">{{ method.sub }}</span></span>
            </label>
          </fieldset>

          <p v-if="quoteError || (step === 3 && serverError)" role="alert" class="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">{{ quoteError || serverError }}</p>
          <div class="mt-6 flex flex-wrap justify-between gap-3">
            <button v-if="step > 1" type="button" class="rounded-full px-4 py-3 text-sm text-[#17362D] underline" @click="goToStep(step - 1)">Back</button>
            <button v-if="step === 3 && !quote" type="button" class="rounded-full bg-[#17362D] px-5 py-3 text-sm text-white" @click="goToStep(1)">Review a new quote</button>
            <button v-else type="submit" :disabled="quoting || (step === 1 && (!lines.length || !form.checkIn || !form.checkOut))"
              class="ml-auto rounded-full bg-[#17362D] px-9 py-4 text-sm font-semibold tracking-wide text-[#D4AF37] shadow-md motion-safe:transition hover:bg-[#1f473b] disabled:opacity-50">
              {{ step === 1 ? (quoting ? 'Checking your stay…' : quote ? 'Continue to guest details' : 'Check availability & price') : step === 2 ? 'Continue to payment' : 'Reserve this stay' }}
            </button>
          </div>
        </form>

        <div class="hidden rounded-[2rem] border border-[#17362D]/10 bg-white p-2 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)] lg:sticky lg:top-28 lg:block">
          <RoomsReservationSummary :quote="quote" :dates="dateLabel" />
        </div>
        <details class="fixed inset-x-0 bottom-0 z-40 border-t border-[#17362D]/15 bg-[#FAF9F6] shadow-lg lg:hidden">
          <summary class="flex cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 text-sm font-semibold text-[#17362D]">
            Stay summary <span>{{ quote ? money(quote.total) : 'View details' }} ▴</span>
          </summary>
          <div class="max-h-[55dvh] overflow-y-auto"><RoomsReservationSummary :quote="quote" :dates="dateLabel" /></div>
        </details>
      </div>
    </div>
  </div>
</template>
