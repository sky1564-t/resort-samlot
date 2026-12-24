<script setup lang="ts">
import '~/assets/transaction.css'
import StayPartyPicker from '~/components/rooms/StayPartyPicker.vue'
import { addStayDays, resortToday, stayNights } from '~/utils/stayDates'
import SharedPaymentStatus from './SharedPaymentStatus.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { CheckoutConfirmation, StayLine } from '~/types/quote'
import type { Room } from '~/types/room'

useHead({ title: 'Booking & Payment | Samlot Diamond Resort' })

const route = useRoute()
const draft = useStayDraft()
const fromSearch = route.query.stay === 'selected'
const { stayItems, foodAndAddonItems, initCart, removeItem } = useCart()
const { checkAvailability } = useApi()
const settings = useWebsiteSettings()
const mobile = ref(false)
const mobileSummary = ref<HTMLDetailsElement>()
const diningCount = computed(() => foodAndAddonItems.value.filter(item => item.itemType === 'food')
  .reduce((total, item) => total + item.quantity, 0))
type Availability = Awaited<ReturnType<typeof checkAvailability>>
const availability = shallowRef<Record<number, Availability | null>>({})
const checkingRooms = ref(false)
const availabilityRetry = ref(0)
const hasAvailabilityError = computed(() => Object.values(availability.value).includes(null))
const today = resortToday()
const nights = computed(() => stayNights(form.checkIn, form.checkOut))

const {
  form, rooms, roomsLoading, roomsError, reloadRooms, bookingAddOns, toggleAddOn, errors, status, serverError, mustRequote,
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

const dateLabel = computed(() => [form.checkIn, form.checkOut].filter(Boolean).join(' to '))
// only request availability for the dates currently shown in the mobile room list.
watch([mobile, () => form.checkIn, () => form.checkOut, rooms, availabilityRetry], async ([enabled, start, end, catalog], _, onCleanup) => {
  let current = true
  onCleanup(() => { current = false })
  availability.value = {}
  checkingRooms.value = enabled && start >= today && stayNights(start, end) > 0 && catalog.length > 0
  if (!checkingRooms.value) return
  const results = await Promise.all(catalog.map(async room => {
    try { return [room.id, await checkAvailability(room.id, start, end)] as const }
    catch { return [room.id, null] as const }
  }))
  if (!current) return
  availability.value = Object.fromEntries(results)
  checkingRooms.value = false
}, { flush: 'sync' })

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

let mobileQuery: MediaQueryList | undefined
function syncMobile() {
  mobile.value = mobileQuery?.matches ?? false
}
onMounted(() => {
  mobileQuery = window.matchMedia('(max-width: 1023px)')
  syncMobile()
  mobileQuery.addEventListener('change', syncMobile)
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

onBeforeUnmount(() => mobileQuery?.removeEventListener('change', syncMobile))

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
  if (mobileSummary.value) mobileSummary.value.open = false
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
  { value: 'test_payment', label: 'Demo payment', sub: 'Test order only. No money will be charged.' },
  { value: 'bakong_khqr', label: 'Bakong KHQR', sub: 'Scan a KHQR code' },
  { value: 'bank_transfer', label: 'Bank transfer', sub: 'Submit a transfer reference' },
  { value: 'pay_at_resort', label: 'Pay at resort', sub: 'Settle at the resort' },
] as const
const quotedMethods = computed(() => paymentMethods.filter(
  method => method.value === 'pay_at_resort' || quote.value?.payment_methods?.includes(method.value),
))
watch(quotedMethods, methods => {
  if (quote.value && !methods.some(method => method.value === form.paymentMethod)) form.paymentMethod = 'pay_at_resort'
})

function updateSharedPayment(receipt: CheckoutConfirmation) {
  activeBooking.value = receipt
  if (receipt.settlement_status === 'paid') status.value = 'sent'
}

const inputClass = 'mt-1 min-h-11 w-full rounded-xl border border-neutral-300 bg-resort-surface px-3 py-2.5 text-base text-resort-forest focus-visible:outline focus-visible:outline-2 focus-visible:outline-resort-forest'
const labelClass = 'block text-sm font-medium text-resort-forest'
const canContinue = computed(() => !quoting.value && (step.value !== 1 || (
  lines.value.length > 0 && form.checkIn >= today && nights.value > 0
)))
const mobileAction = computed(() => step.value === 1
  ? quoting.value ? 'Checking dates...' : 'Continue'
  : step.value === 2 ? 'Continue' : quote.value ? 'Reserve stay' : 'Review dates')
const money = (amount: string | number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))
const { msg } = useResortLanguage()
</script>

<template>
  <div class="transaction min-h-screen bg-resort-ivory pt-20 pb-6 lg:pt-32 lg:pb-24 font-['Inter',sans-serif] text-resort-ink selection:bg-resort-gold/30">
    <div class="mx-auto max-w-6xl px-3 sm:px-4 sm:px-6 lg:px-8">
      <!-- Editorial Header -->
      <header class="mb-3 flex flex-col gap-2 border-b border-resort-forest/12 pb-3 lg:mb-10 lg:gap-5 lg:pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <div class="mb-2 hidden items-center gap-3 lg:flex">
            <span class="h-px w-8 bg-resort-gold" />
            <p :lang="contentLanguage(settings.site_name)" class="font-['Cinzel'] text-[11px] uppercase tracking-[0.32em] text-resort-forest">
              {{ settings.site_name }}
            </p>
          </div>
          <h1 class="font-['Cinzel'] text-2xl font-medium tracking-tight lg:text-3xl text-resort-forest sm:text-4xl">
            {{ msg('BookingPayment') }}
          </h1>
        </div>

        <NuxtLink v-if="currentStep === 1" to="/rooms" class="inline-flex min-h-11 items-center self-start text-sm font-medium underline lg:min-h-0">{{ msg('BackToAccommodations') }}</NuxtLink>
      </header>
      <CheckoutSteps :active="currentStep - 1" :labels="[msg('SelectStay'), msg('GuestDetails'), msg('ReviewPayment'), msg('Confirmation')]" />


      <SharedPaymentStatus v-if="status === 'awaiting_payment' && activeBooking?.payment_attempt" :receipt="activeBooking" @updated="updateSharedPayment" />

      <!-- Awaiting Payment -->
      <div
        v-else-if="status === 'awaiting_payment'"
        class="mx-auto max-w-2xl rounded-xl border border-resort-line bg-resort-surface p-3 lg:rounded-[2rem] lg:p-10 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.12)]"
      >
        <div class="text-center">
          <p class="text-xs font-semibold uppercase tracking-[0.25em] text-resort-forest">
            {{ msg('CompleteYourPayment') }}
          </p>
          <h2 class="mt-2 font-['Cinzel'] text-2xl font-medium text-resort-forest sm:text-3xl">
            {{ msg('BookingCode') }} <span class="font-mono font-bold">{{ bookingCode }}</span>
          </h2>
          <p :lang="contentLanguage(activeBooking?.room_name)" class="mt-2 text-sm text-resort-muted">
            {{ activeBooking?.room_name }}
            <template v-if="activeBooking?.check_in">
              · {{ activeBooking.check_in }} → {{ activeBooking.check_out }}
            </template>
            <template v-else-if="activeBooking?.check_in">
              • {{ activeBooking?.check_in }}
            </template>
          </p>
          <p class="mt-3 font-['Cinzel'] text-2xl font-semibold text-resort-forest">
            Total Due: ${{ activeBooking?.total_amount }}
          </p>
        </div>

        <!-- Payment Switcher -->
        <div class="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-resort-ivory p-1.5 border border-resort-line">
          <button
            v-for="pm in paymentMethods.filter(option => option.value !== 'test_payment')"
            :key="pm.value"
            type="button"
            @click="switchPaymentMethod(pm.value)"
            :class="[
              'cursor-pointer rounded-xl px-2 py-2.5 text-xs font-semibold transition-all sm:text-sm',
              form.paymentMethod === pm.value
                ? 'bg-resort-forest text-resort-gold shadow-sm'
                : 'text-resort-muted hover:text-resort-forest',
            ]"
          >
            {{ pm.label }}
          </button>
        </div>

        <!-- Bakong KHQR -->
        <div v-if="form.paymentMethod === 'bakong_khqr'" class="mt-6 text-center">
          <div class="mx-auto inline-flex flex-col items-center rounded-2xl border border-resort-line bg-resort-ivory p-5">
            <span class="mb-3 rounded-full bg-red-600 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
              KHQR • Bakong
            </span>
            <img
              v-if="khqrImageUrl"
              :src="khqrImageUrl"
              alt="Bakong KHQR Code"
              class="h-56 w-56 rounded-xl bg-resort-surface p-2 object-contain"
            >
            <p class="mt-3 max-w-xs text-xs text-resort-muted">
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
              class="w-full cursor-pointer rounded-full bg-resort-forest px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-resort-mountain disabled:opacity-50 sm:w-auto"
            >
              {{ isCheckingPayment ? 'Checking Payment...' : 'I Have Paid — Verify Now' }}
            </button>
          </div>
        </div>

        <!-- Bank Transfer -->
        <div v-else-if="form.paymentMethod === 'bank_transfer'" class="mt-6 space-y-4">
          <div class="space-y-1.5 rounded-2xl bg-resort-ivory border border-resort-line p-5 text-sm text-resort-ink">
            <p class="font-semibold text-resort-forest">Samlot Diamond Resort Bank Details</p>
            <p>Bank: <span class="font-medium">ABA Bank / ACLEDA Bank</span></p>
            <p>Account Name: <span class="font-medium">SAMLOT DIAMOND RESORT</span></p>
            <p>Reference Note: <span class="font-mono font-bold text-resort-forest">{{ bookingCode }}</span></p>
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
            class="w-full cursor-pointer rounded-full bg-resort-forest px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-resort-mountain disabled:opacity-50"
          >
            {{ isCheckingPayment ? 'Submitting...' : 'Submit Payment Reference' }}
          </button>
        </div>
      </div>

      <!-- Success State -->
      <div
        v-else-if="status === 'sent'"
        class="mx-auto max-w-2xl rounded-xl border border-resort-line bg-resort-surface p-4 lg:rounded-[2rem] lg:p-12 text-center shadow-[0_18px_48px_-20px_rgba(23,54,45,0.12)]"
      >
        <p class="text-xs font-semibold uppercase tracking-[0.25em] text-resort-forest">
          {{
            activeBooking?.payment_status === 'paid'
              ? 'Reservation & Payment Confirmed'
              : 'Reservation Request Received'
          }}
        </p>
        <h2 class="mt-2 font-['Cinzel'] text-2xl font-medium text-resort-forest sm:text-4xl">
          {{ form.firstName ? `Thank you, ${form.firstName}` : 'Thank you' }}
        </h2>
        <p class="mt-3 text-sm text-resort-muted">
          Your booking request has been received. Please save your reservation code below.
        </p>

        <div class="my-4 rounded-xl border border-resort-line bg-resort-ivory p-3 lg:my-7 lg:rounded-2xl lg:p-6">
          <p class="text-xs uppercase tracking-widest text-resort-muted">{{ msg('BookingCodeLink') }}</p>
          <p class="mt-2 break-all font-mono text-2xl font-bold text-resort-forest">
            {{ bookingCode }}
          </p>
          <p :lang="contentLanguage(activeBooking?.room_name)" class="mt-3 text-xs text-resort-muted sm:text-sm">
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
          <p v-else class="mt-2 font-['Cinzel'] text-xl font-semibold text-resort-forest">
            Total: ${{ activeBooking?.total_amount }}
          </p>
          <p class="mt-3 inline-block rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold capitalize text-emerald-900">
            Payment: {{ (activeBooking?.payment_status || form.paymentMethod).replace('_', ' ') }}
          </p>
        </div>

        <button
          type="button"
          class="w-full cursor-pointer rounded-full bg-resort-forest px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-resort-mountain sm:w-auto"
          @click="restart"
        >
          {{ msg('MakeAnotherReservation') }}
        </button>
      </div>

      <!-- Loading State -->
      <div
        v-else-if="status === 'sending'"
        class="mx-auto max-w-lg rounded-xl border border-resort-line bg-resort-surface p-4 lg:rounded-[2rem] lg:p-10 text-center shadow-sm"
      >
        <h2 class="font-['Cinzel'] text-2xl font-medium text-resort-forest">
          {{ msg('ProcessingReservation') }}
        </h2>
        <p class="mt-2.5 text-sm text-resort-muted">
          {{ msg('PleaseWaitWhileWePrepareYourReservatio') }}
        </p>
      </div>

      <!-- Error State -->
      <div
        v-else-if="status === 'error'"
        class="mx-auto max-w-lg rounded-xl border border-red-200 bg-resort-surface p-4 lg:rounded-[2rem] lg:p-10 text-center shadow-sm"
      >
        <h2 class="font-['Cinzel'] text-2xl font-medium text-resort-forest">
          {{ msg('ReservationCouldNotBeConfirmed') }}
        </h2>
        <p class="mt-2.5 text-sm text-red-600">
          {{ serverError }}
        </p>
        <button
          type="button"
          class="mt-6 w-full cursor-pointer rounded-full bg-resort-forest px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-resort-mountain sm:w-auto"
          @click="retryReservation"
        >
          {{ quote ? 'Retry reservation' : 'Review current availability' }}
        </button>
      </div>

      <div v-else id="booking-form" class="booking-workflow grid items-start gap-4 pb-28 lg:gap-8 lg:grid-cols-[minmax(0,1fr)_360px] lg:pb-0">
        <form id="stay-checkout-form" class="min-w-0 rounded-xl border border-resort-line bg-resort-surface p-3 lg:rounded-[2rem] lg:p-8 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)]" @submit.prevent="advance">
          <h2 ref="stepHeading" tabindex="-1" class="mb-3 font-['Cinzel'] text-xl lg:mb-5 lg:text-2xl text-resort-forest focus:outline-none">
            {{ [msg('ChooseYourAccommodation'), msg('WhoIsStaying'), msg('ReviewAndReserve')][step - 1] }}
          </h2>

          <div v-if="step === 1" class="space-y-3.5 lg:space-y-6">
            <p v-if="cartDatesChanged" class="rounded-xl bg-[#FAF4E6] p-3 text-sm">Cart stays had different dates. Review the shared date range below before requesting a quote.</p>
            <div class="booking-dates grid grid-cols-2 gap-2 sm:gap-4">
              <ResortDatePicker v-model="form.checkIn" :label="msg('CheckIn')" :min-date="today" />
              <ResortDatePicker v-model="form.checkOut" :label="msg('CheckOut')" :min-date="addStayDays(form.checkIn, 1) || today" />
            </div>
            <p v-if="nights > 0" class="text-sm font-medium lg:hidden">{{ nights }} {{ nights === 1 ? 'night' : 'nights' }}</p>
            <p v-if="roomsLoading" role="status" class="text-sm text-resort-muted">{{ msg('LoadingAccommodations') }}</p>
            <p v-else-if="roomsError" role="alert" class="text-sm text-red-800">{{ msg('AccommodationsCouldNotBeLoaded') }}
              <button type="button" class="min-h-11 underline" @click="reloadRooms()">{{ msg('TryAgain') }}</button>
            </p>
            <p v-else-if="!rooms.length" role="status" class="text-sm text-resort-muted">{{ msg('NoAccommodationsAreAvailableToSelect') }}</p>
            <p v-if="hasAvailabilityError" class="text-sm text-red-800 lg:hidden">Some room checks failed.
              <button type="button" class="min-h-11 underline" @click="availabilityRetry++">Retry availability</button>
            </p>
            <div class="grid gap-3 sm:grid-cols-2 lg:gap-4">
              <article v-for="room in rooms" :key="room.id" class="relative rounded-xl border lg:overflow-hidden lg:rounded-2xl"
                :class="selectedLine(room.id) ? 'border-resort-gold bg-[#FFFCF4]' : 'border-resort-line'">
                <ResponsiveImage :src="room.cover_image" :variants="room.image_variants" :alt="room.name" fallback="/picture/cam2.jpg"
                  sizes="(min-width: 768px) 30vw, 90vw" loading="lazy" class="h-28 w-full rounded-t-[inherit] object-cover lg:h-32" />
                <div class="min-w-0 space-y-2 p-3 lg:space-y-0 lg:p-4">
                  <div class="flex items-start justify-between gap-2 lg:hidden">
                    <h3 :lang="contentLanguage(room.name)" class="type-product min-w-0 break-words font-['Cinzel'] text-base font-semibold">{{ room.name }}</h3>
                    <span v-if="selectedLine(room.id)" class="shrink-0 rounded-full bg-[#EAE0C4] px-2 py-1 text-xs font-semibold">{{ msg('Selected') }}</span>
                  </div>
                  <div class="space-y-1 text-xs lg:hidden">
                    <p>Up to {{ room.max_adults }} adults<span v-if="room.max_children"> and {{ room.max_children }} children</span> {{ msg('perRoom') }}</p>
                    <p v-if="checkingRooms" role="status">{{ msg('CheckingAvailability') }}</p>
                    <p v-else-if="availability[room.id]?.available" class="text-[#235C40]">{{ availability[room.id]?.remaining_units }} available for these dates</p>
                    <NuxtLink v-else-if="needsInquiry(availability[room.id]?.inventory_status)" to="/contact" class="underline">{{ inquiryMessage }}</NuxtLink>
                    <p v-else-if="availability[room.id]" class="text-red-800">{{ availability[room.id]?.message || msg('UnavailableForTheseDates') }}</p>
                    <p v-else>{{ availability[room.id] === null ? msg('AvailabilityCouldNotBeChecked') : msg('ChooseDatesToCheckAvailability') }}</p>
                    <p v-if="availability[room.id]?.nightly_rate">{{ money(availability[room.id]!.nightly_rate!) }} / night</p>
                    <p v-for="price in quote?.lines.filter(item => item.accommodation_type === room.id)" :key="price.accommodation_type" class="font-semibold">{{ money(price.subtotal) }} for this stay</p>
                  </div>
                  <button type="button" :aria-pressed="!!selectedLine(room.id)"
                    :disabled="mobile && !selectedLine(room.id) && availability[room.id]?.available === false"
                    class="min-h-11 w-full rounded-md border border-resort-forest/20 px-2 text-sm font-semibold text-resort-forest disabled:opacity-50 lg:min-h-0 lg:rounded-none lg:border-0 lg:px-0 lg:text-left lg:font-normal" @click="toggleRoom(room)">
                    <span :lang="contentLanguage(room.name)" class="type-product hidden font-['Cinzel'] text-base lg:block">{{ room.name }}</span>
                    <span class="lg:underline">{{ selectedLine(room.id) ? msg('RemoveFromStay') : msg('SelectRoom') }}</span>
                  </button>
                  <template v-for="line in lines.filter(item => item.accommodation_type === room.id)" :key="line.accommodation_type">
                    <StayPartyPicker v-model:rooms="line.quantity" v-model:adults="line.adults" v-model:children="line.children"
                      :max-adults="room.max_adults" :max-children="room.max_children"
                      :max-rooms="Math.min(20, availability[room.id]?.remaining_units ?? 20)" inline class="lg:hidden" />
                    <div class="mt-3 hidden grid-cols-3 gap-2 lg:grid">
                      <label class="text-xs">{{ msg('Rooms') }}<input v-model.number="line.quantity" type="number" min="1" max="20" :required="!mobile" :class="inputClass"></label>
                      <label class="text-xs">{{ msg('AdultsRoom') }}<input v-model.number="line.adults" type="number" min="1" :max="room.max_adults" :required="!mobile" :class="inputClass"></label>
                      <label class="text-xs">{{ msg('ChildrenRoom') }}<input v-model.number="line.children" type="number" min="0" :max="room.max_children" :required="!mobile" :class="inputClass"></label>
                    </div>
                  </template>
                </div>
              </article>
            </div>
            <NuxtLink v-if="diningCount" to="/cart"
              class="flex min-h-11 items-center justify-between gap-3 border-t border-resort-line py-2 text-sm lg:hidden">
              <span class="min-w-0 font-medium">{{ msg('DiningInYourCart') }} <span class="ml-1 text-resort-forest/70">({{ diningCount }})</span></span>
              <span class="flex shrink-0 items-center gap-1 font-semibold">
                {{ msg('ViewCart') }}
                <svg aria-hidden="true" class="size-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m9 6 6 6-6 6" /></svg>
              </span>
            </NuxtLink>
            <details class="rounded-2xl bg-resort-ivory p-4 text-resort-forest" :open="form.addons.length > 0">
              <summary class="cursor-pointer font-medium">{{ msg('OptionalStayExtras') }}</summary>
              <div class="mt-3 grid gap-3 sm:grid-cols-2">
                <label v-for="extra in bookingAddOns" :key="extra.id" class="flex gap-2 text-sm">
                  <input type="checkbox" class="accent-resort-forest" :checked="form.addons.includes(extra.id)" @change="toggleAddOn(extra.id)">
                  {{ extra.label }}
                </label>
              </div>
            </details>
          </div>

          <div v-else-if="step === 2" class="guest-fields grid gap-4 sm:grid-cols-2">
            <label class="text-sm">{{ msg('FirstName') }}<input v-model="form.firstName" required autocomplete="given-name" :aria-invalid="!!errors.firstName" :class="inputClass"><span v-if="errors.firstName" class="text-red-700">{{ errors.firstName }}</span></label>
            <label class="text-sm">{{ msg('LastName') }}<input v-model="form.lastName" required autocomplete="family-name" :aria-invalid="!!errors.lastName" :class="inputClass"><span v-if="errors.lastName" class="text-red-700">{{ errors.lastName }}</span></label>
            <label class="text-sm">{{ msg('Phone') }}<input v-model="form.phone" required type="tel" autocomplete="tel" :aria-invalid="!!errors.phone" :class="inputClass"><span v-if="errors.phone" class="text-red-700">{{ errors.phone }}</span></label>
            <label class="text-sm">{{ msg('EmailOptional') }}<input v-model="form.email" type="email" autocomplete="email" :class="inputClass"></label>
            <label class="text-sm sm:col-span-2">{{ msg('SpecialRequests') }}<textarea v-model="form.notes" rows="3" maxlength="2000" :class="inputClass" /></label>
          </div>

          <fieldset v-else class="method-box grid gap-3">
            <legend class="mb-2 text-sm font-medium">{{ msg('PaymentMethod') }}</legend>
            <div class="flex flex-wrap gap-4 text-sm">
              <button type="button" class="underline" @click="goToStep(1)">{{ msg('EditDatesOrRooms') }}</button>
              <button type="button" class="underline" @click="goToStep(2)">{{ msg('EditGuestDetails') }}</button>
            </div>
            <label v-for="method in quotedMethods" :key="method.value" class="flex cursor-pointer gap-3 rounded-xl border p-4" :class="form.paymentMethod === method.value ? 'border-resort-gold bg-[#FAF4E6]' : 'border-resort-line'">
              <input v-model="form.paymentMethod" type="radio" name="payment" :value="method.value" class="accent-resort-forest">
              <span><strong class="block text-resort-forest">{{ method.label }}</strong><span class="text-sm text-resort-muted">{{ method.sub }}</span></span>
            </label>
          </fieldset>

          <p v-if="quoteError || (step === 3 && serverError)" role="alert" class="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-800">{{ quoteError || serverError }}
            <NuxtLink v-if="(quoteError || serverError) === inquiryMessage" to="/contact" class="underline">{{ msg('ContactTheResort') }}</NuxtLink>
          </p>
          <div class="mt-3 flex flex-wrap justify-between gap-3 lg:mt-6">
            <button v-if="step > 1" type="button" class="rounded-full px-4 py-3 text-sm text-resort-forest underline" @click="goToStep(step - 1)">{{ msg('Back') }}</button>
            <button v-if="step === 3 && !quote" type="button" class="hidden lg:block rounded-full bg-resort-forest px-5 py-3 text-sm text-white" @click="goToStep(1)">{{ msg('ReviewANewQuote') }}</button>
            <button v-else type="submit" :disabled="quoting || (step === 1 && (!lines.length || !form.checkIn || !form.checkOut))"
              class="ml-auto hidden rounded-full bg-resort-forest px-9 lg:block py-4 text-sm font-semibold tracking-wide text-white shadow-md motion-safe:transition hover:bg-resort-mountain disabled:opacity-50">
              {{ step === 1 ? (quoting ? msg('CheckingYourStay') : quote ? msg('ContinueToGuestDetails') : msg('CheckAvailabilityPrice')) : step === 2 ? msg('ContinueToPayment') : msg('ReserveThisStay') }}
            </button>
          </div>
          <CheckoutLinks v-if="step === 3" />
        </form>

        <div class="hidden rounded-[2rem] border border-resort-line bg-resort-surface p-2 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)] lg:sticky lg:top-28 lg:block">
          <RoomsReservationSummary :quote="quote" :dates="dateLabel" />
        </div>
        <div class="mobile-booking-summary fixed inset-x-0 bottom-0 z-40 border-t border-resort-line bg-resort-surface shadow-lg lg:hidden">
          <details ref="mobileSummary">
            <summary class="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2 text-sm font-semibold">
              <span>{{ msg('StayBreakdown') }}</span>
              <span>{{ quote ? money(quote.total) : msg('PricePending') }} <span aria-hidden="true">&uarr;</span></span>
            </summary>
            <div class="max-h-[38dvh] overflow-auto overscroll-contain">
              <RoomsReservationSummary :quote="quote" :dates="dateLabel" />
              <dl v-if="lines.length" class="flex flex-wrap gap-x-4 gap-y-1 px-5 pb-3 text-xs">
                <div><dt class="inline font-semibold">{{ msg('Rooms') }} </dt><dd class="inline">{{ lines.reduce((total, line) => total + line.quantity, 0) }}</dd></div>
                <div><dt class="inline font-semibold">{{ msg('Adults') }} </dt><dd class="inline">{{ lines.reduce((total, line) => total + line.adults * line.quantity, 0) }}</dd></div>
                <div><dt class="inline font-semibold">{{ msg('Children') }} </dt><dd class="inline">{{ lines.reduce((total, line) => total + line.children * line.quantity, 0) }}</dd></div>
              </dl>
            </div>
          </details>
          <div class="px-3 pb-2">
            <button v-if="step === 3 && !quote" type="button" class="min-h-11 w-full rounded-lg bg-resort-forest px-4 text-sm font-semibold text-white" @click="goToStep(1)">{{ mobileAction }}</button>
            <button v-else type="submit" form="stay-checkout-form" :disabled="!canContinue"
              class="min-h-11 w-full rounded-lg bg-resort-forest px-4 text-sm font-semibold text-white disabled:opacity-50">{{ mobileAction }}</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>


<style scoped>
.mobile-booking-summary {
  padding-bottom: env(safe-area-inset-bottom);
}

@media (max-width: 1023px) {
  .booking-dates :deep(button) {
    min-height: 44px;
  }

  .booking-dates :deep([role="group"]) {
    position: fixed;
    top: max(4rem, env(safe-area-inset-top));
    left: 50%;
    right: auto;
    width: min(100vw, 360px);
    max-height: calc(100dvh - 5rem);
    overflow-y: auto;
    padding-inline: 5px;
    translate: -50% 0;
  }

  .booking-dates :deep([role="group"] .grid) {
    gap: 0;
  }

  .booking-dates :deep([role="group"] button:not([data-day])) {
    min-width: 44px;
  }

  .booking-workflow {
    padding-bottom: calc(7rem + env(safe-area-inset-bottom));
  }

  .booking-workflow:has(input:not([type]):focus, input[type="tel"]:focus, input[type="email"]:focus, textarea:focus) .mobile-booking-summary {
    visibility: hidden;
  }
}
</style>
