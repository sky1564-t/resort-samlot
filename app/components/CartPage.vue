<script setup lang="ts">
import { getCartItemTotal, type CartItem } from '~/composables/useCart'
import type { CheckoutConfirmation, MealSchedule, StaySelection } from '~/types/quote'
import { addStayDays, resortToday, stayNights } from '~/utils/stayDates'
import ResponsiveImage from './common/ResponsiveImage.vue'
import SharedPaymentStatus from './SharedPaymentStatus.vue'
import SharedCartCheckout from './SharedCartCheckout.vue'
import CartPriceBreakdown from './CartPriceBreakdown.vue'

useHead({ title: 'Your Cart | Samlot Diamond Resort' })

const router = useRouter()
const { items, stayItems, foodAndAddonItems, initCart, updateQty, removeItem, replaceStays } = useCart()
const { getGuestCheckout, getMealSlots } = useApi()
const receipt = ref<CheckoutConfirmation>()
const checkingStatus = ref(false)
const statusError = ref('')
const submitting = ref(false)
const hydrated = ref(false)
const reviewing = ref(false)
const meal = reactive({ date: '', time: '', method: 'dine_in' as MealSchedule['method'] })
const scheduling = ref(false)
const slots = ref<string[]>([])
const roomService = ref(false)
const slotError = ref('')
const slotsLoading = ref(false)
let slotsVersion = 0
const editingDates = ref(false)
const checkoutPanel = ref<HTMLElement>()
const dateTrigger = ref<HTMLButtonElement>()
const today = ref(resortToday())
const edit = reactive({ start: '', end: '' })
const dateError = ref('')
const stay = computed(() => stayItems.value[0])
const hasDining = computed(() => foodAndAddonItems.value.length > 0)
const estimate = computed(() => ({
  accommodation: stayItems.value.reduce((total, item) => total + getCartItemTotal(item), 0),
  dining: foodAndAddonItems.value.reduce((total, item) => total + getCartItemTotal(item), 0),
}))
const groups = computed(() => [
  { label: 'Accommodation', rows: stayItems.value, stay: true },
  { label: 'Dining', rows: foodAndAddonItems.value, stay: false },
].filter(group => group.rows.length))

const unsupported = computed(() => foodAndAddonItems.value.some(item => item.itemType !== 'food'))
const mixedDates = computed(() => stayItems.value.some(item => item.checkIn !== stay.value?.checkIn || item.checkOut !== stay.value?.checkOut))
const stayDatesValid = (start: string, end: string) => {
  const nights = stayNights(start, end)
  return start >= today.value && nights >= 1 && nights <= 90
}
const cartProblem = computed(() => {
  if (unsupported.value) return 'Remove unsupported extras to continue with accommodation and menu items.'
  if (mixedDates.value) return 'Choose the same stay dates for every room.'
  if (stay.value && !stayDatesValid(stay.value.checkIn || '', stay.value.checkOut || '')) return 'Choose valid stay dates before checking out.'
  if (scheduling.value && hasDining.value && (!meal.date || !meal.time || slotsLoading.value
    || !slots.value.includes(meal.time) || (meal.method === 'room_service' && !roomService.value))) {
    return 'Choose an available meal date and serving time.'
  }
  return ''
})
const foodSelection = computed(() => foodAndAddonItems.value.filter(item => item.itemType === 'food').map(item => ({
  item: Number(item.id), quantity: item.quantity,
})))
const selection = computed<StaySelection>(() => ({
  check_in: stay.value?.checkIn || null,
  check_out: stay.value?.checkOut || null,
  lines: stayItems.value.map(item => ({
    accommodation_type: Number(String(item.id).replace(/^stay-/, '')),
    quantity: item.quantity,
    adults: item.adults ?? 1,
    children: item.children ?? 0,
  })),
  extras: [],
  food: foodSelection.value,
  ...(scheduling.value && hasDining.value ? { meal: { ...meal } } : {}),
}))
const { quote, quoting, quoteError, unavailableFoodItem, refreshQuote } = useLiveStayQuote(selection, { enabled: () => !cartProblem.value })
// refresh slot choices when the date or selected menu items change.
watch([() => meal.date, foodSelection, scheduling], async () => {
  const request = ++slotsVersion
  slots.value = []
  slotsLoading.value = false
  roomService.value = false
  slotError.value = ''
  meal.time = ''
  meal.method = 'dine_in'
  if (!scheduling.value || !meal.date || !foodSelection.value.length) return
  slotsLoading.value = true
  try {
    const result = await getMealSlots(meal.date, foodSelection.value)
    if (request !== slotsVersion) return
    slots.value = result.times
    roomService.value = result.room_service
    if (!result.enabled) slotError.value = 'Meal scheduling is not configured.'
    else if (!result.times.length) slotError.value = 'No serving times are available on this date.'
  } catch (cause) {
    if (request === slotsVersion) slotError.value = (cause as { data?: { data?: { detail?: string } } }).data?.data?.detail || 'Serving times could not be loaded.'
  } finally {
    if (request === slotsVersion) slotsLoading.value = false
  }
}, { flush: 'sync' })

const stale = ref(false)
let expiry: ReturnType<typeof setTimeout> | undefined
// stop displaying a quote before its server acceptance window ends.
watch(quote, () => {
  clearTimeout(expiry)
  stale.value = false
  if (quote.value) expiry = setTimeout(() => { stale.value = true }, 14 * 60 * 1000)
})
onScopeDispose(() => clearTimeout(expiry))
const currentQuote = computed(() => !stale.value && !cartProblem.value && !quoting.value ? quote.value : null)
const pendingPrice = computed(() => !currentQuote.value && !stale.value && !quoteError.value && !cartProblem.value)
const displayMoney = (amount?: string | number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: currentQuote.value?.currency || 'USD' }).format(Number(amount || 0))
const dateFormatter = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

function dateLabel(value?: string) {
  return value && Number.isFinite(Date.parse(value)) ? dateFormatter.format(new Date(value)) : 'Date needed'
}

function rowSubtotal(item: CartItem) {
  const price = currentQuote.value
  if (item.itemType === 'stay') return price?.lines.find(line => String(item.id) === `stay-${line.accommodation_type}`)?.subtotal
  return price?.food?.find(line => Number(item.id) === line.item)?.subtotal
}

const isUnavailableFood = (item: CartItem) => item.itemType === 'food' && Number(item.id) === unavailableFoodItem.value

// apply one date range to the rooms while preserving the rest of the cart.
function toggleDateEditor() {
  if (!editingDates.value) {
    today.value = resortToday()
    edit.start = stay.value?.checkIn || today.value
    edit.end = stay.value?.checkOut || addStayDays(edit.start, 1)
    dateError.value = ''
  }
  editingDates.value = !editingDates.value
}

function setDateTrigger(element: unknown) {
  if (element instanceof HTMLButtonElement) dateTrigger.value = element
}

function saveDates() {
  today.value = resortToday()
  if (!stayDatesValid(edit.start, edit.end)) {
    dateError.value = 'Choose a check-in from today in Cambodia and a stay of 1 to 90 nights.'
    return
  }
  const nights = stayNights(edit.start, edit.end)
  replaceStays(stayItems.value.map(item => ({ ...item, checkIn: edit.start, checkOut: edit.end, nights })))
  editingDates.value = false
  dateTrigger.value?.focus()
}

watch(() => edit.start, (start) => {
  const nights = stayNights(start, edit.end)
  if (start && !(nights >= 1 && nights <= 90)) edit.end = addStayDays(start, 1)
})
watch(hasDining, (present) => { if (!present) reviewing.value = false })
watch(stay, (room) => { if (!room) editingDates.value = false })

// keep dining selections in the cart when the guest explicitly books rooms only.
async function continueCheckout(roomsOnly = false) {
  if (!currentQuote.value || submitting.value || editingDates.value) return
  if (!hasDining.value || roomsOnly) {
    await router.push({ path: '/booking', query: { fromCartOrder: '1', checkIn: stay.value?.checkIn, checkOut: stay.value?.checkOut } })
    return
  }
  reviewing.value = true
  await nextTick()
  checkoutPanel.value?.focus()
}

let trackingTimer: ReturnType<typeof setInterval>
let trackingExpired = false

// show updates only for the checkout authorized by the browser's session cookie.
async function refreshStatus() {
  if (checkingStatus.value) return
  statusError.value = ''
  checkingStatus.value = true
  try {
    const result = await getGuestCheckout()
    if (result.dining_status && (!receipt.value || result.booking_code === receipt.value.booking_code)) {
      receipt.value = result
    } else if (receipt.value) {
      statusError.value = 'This checkout session is no longer active.'
    }
  } catch (cause) {
    trackingExpired = (cause as { statusCode?: number }).statusCode === 404
    if (receipt.value) statusError.value = 'Order status could not be refreshed.'
  } finally {
    checkingStatus.value = false
  }
}

onMounted(() => {
  initCart()
  hydrated.value = true
  if (items.value.length) void refreshQuote()
  else void refreshStatus()
  trackingTimer = setInterval(() => {
    if (!document.hidden && !trackingExpired && receipt.value?.dining_status && receipt.value.dining_status !== 'completed') {
      void refreshStatus()
    }
  }, 20000)
})
onBeforeUnmount(() => clearInterval(trackingTimer))

function showReceipt(result: CheckoutConfirmation) {
  trackingExpired = false
  receipt.value = result
}
</script>

<template>
  <main class="min-h-screen bg-[#F7F5F0] px-4 pt-28 text-[#17362D] sm:px-6 lg:px-10 lg:pt-32" :class="receipt ? 'grid place-items-center pb-10' : 'pb-56 lg:pb-16'">
    <div class="mx-auto w-full" :class="receipt ? 'max-w-xl' : 'max-w-7xl'">
      <header v-if="!receipt" class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 class="font-['Cinzel'] text-3xl sm:text-4xl">Your cart</h1>
        <nav aria-label="Continue browsing" class="flex flex-wrap gap-5 text-sm font-semibold">
          <NuxtLink to="/rooms#accommodations" class="underline decoration-[#C8A45D] underline-offset-4">Browse rooms</NuxtLink>
          <NuxtLink to="/rooms#full-menu" class="underline decoration-[#C8A45D] underline-offset-4">Browse food</NuxtLink>
        </nav>
      </header>

      <nav v-if="items.length || receipt" aria-label="Checkout progress" class="mb-7 border-y border-[#17362D]/10 py-3">
        <ol class="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm" :class="{ 'justify-center': receipt }">
          <li v-for="(step, index) in ['Cart', 'Guest details', receipt?.payment_attempt && receipt?.settlement_status !== 'paid' ? 'Payment status' : 'Confirmation']" :key="index" :aria-current="index === (receipt ? 2 : reviewing ? 1 : 0) ? 'step' : undefined" class="flex items-center gap-2 text-[#17362D]/75" :class="{ 'font-semibold !text-[#17362D]': index === (receipt ? 2 : reviewing ? 1 : 0) }">
            <span class="grid size-6 place-items-center rounded-full bg-[#EDE4CE] text-xs">{{ index + 1 }}</span>{{ step }}
          </li>
        </ol>
      </nav>

      <p v-if="!hydrated || checkingStatus && !items.length && !receipt" role="status" class="rounded-2xl bg-white p-6 text-sm">Loading your cart...</p>
      <section v-else-if="receipt" class="rounded-2xl border border-[#17362D]/10 bg-white p-5 shadow-sm sm:p-8">
        <header class="text-center">
          <h1 class="font-['Cinzel'] text-2xl sm:text-3xl">{{ receipt.status === 'confirmed' ? 'Reservation confirmed' : receipt.status ? 'Reservation received' : 'Order received' }}</h1>
          <p class="mt-2 text-sm text-[#486359]">Order reference <strong class="block break-all font-semibold text-[#17362D] sm:inline">{{ receipt.booking_code }}</strong></p>
        </header>
        <SharedPaymentStatus v-if="receipt.payment_attempt" :receipt="receipt" @updated="showReceipt" />
        <p v-else-if="receipt.dining_status" class="mt-4 text-sm text-[#486359]">The kitchen starts preparation after dining payment is verified.</p>
        <div v-if="receipt.dining_status || receipt.status" class="mt-5 flex flex-wrap gap-2 text-xs">
          <p v-if="receipt.status" class="rounded-md bg-[#F4F3EF] px-2.5 py-1.5">Stay <span class="ml-1 font-semibold capitalize">{{ receipt.status }}</span></p>
          <p v-if="receipt.dining_status" class="rounded-md bg-[#F4F3EF] px-2.5 py-1.5">Dining <span class="ml-1 font-semibold capitalize">{{ receipt.dining_status }}</span></p>
        </div>
        <dl class="mt-4 space-y-2 border-y border-[#17362D]/10 py-4 text-sm tabular-nums">
          <div class="flex justify-between gap-3"><dt>Accommodation</dt><dd>{{ displayMoney(receipt.accommodation_subtotal) }}</dd></div>
          <div class="flex justify-between gap-3"><dt>Dining</dt><dd>{{ displayMoney(receipt.dining_subtotal) }}</dd></div>
          <div class="flex justify-between gap-3 pt-1 font-semibold"><dt>Total</dt><dd>{{ displayMoney(receipt.total_amount) }}</dd></div>
        </dl>
        <p v-if="receipt.meal" class="mt-3 text-sm">{{ receipt.meal.method === 'room_service' ? 'Room service' : 'Dine-in' }} &middot; {{ dateLabel(receipt.meal.date) }} at {{ receipt.meal.time }} (Cambodia time)</p>
        <footer class="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-semibold">
          <NuxtLink to="/rooms" class="inline-flex min-h-11 items-center underline decoration-[#C8A45D] underline-offset-4">Browse stays and dining</NuxtLink>
          <button type="button" :disabled="checkingStatus" class="min-h-11 underline underline-offset-4 disabled:opacity-50" @click="refreshStatus">
            {{ checkingStatus ? 'Checking status' : 'Refresh order status' }}
          </button>
        </footer>
        <p v-if="statusError" role="alert" class="mt-2 text-sm">{{ statusError }}</p>
      </section>


      <section v-else-if="!items.length" class="max-w-xl rounded-2xl border border-[#17362D]/10 bg-white p-8">
        <h2 class="font-['Cinzel'] text-2xl">Your cart is empty</h2>
        <p class="mt-2 text-sm text-[#17362D]/75">Choose a room or add something from the menu to get started.</p>
      </section>

      <div v-else class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
        <div class="min-w-0 space-y-5">
          <p v-if="cartProblem || quoteError" role="alert" class="rounded-xl border border-red-900/15 bg-white px-4 py-3 text-sm text-red-800">{{ cartProblem || quoteError }}</p>
          <section v-for="group in groups" :key="group.label" class="rounded-2xl border border-[#17362D]/10 bg-white">
            <header class="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
              <h2 class="font-['Cinzel'] text-lg">{{ group.label }}</h2>
              <button v-if="group.stay" :ref="setDateTrigger" type="button" :disabled="submitting" :aria-expanded="editingDates" class="text-sm font-semibold underline underline-offset-4 disabled:opacity-50" @click="toggleDateEditor">
                {{ editingDates ? 'Cancel date edit' : 'Edit stay dates' }}
              </button>
            </header>
            <form v-if="group.stay && editingDates" class="grid items-end gap-3 border-t border-[#17362D]/10 bg-[#FAF9F6] px-4 py-4 sm:grid-cols-2 sm:px-5" @submit.prevent="saveDates">
              <div><p class="mb-1 text-sm font-medium">Check-in</p><ResortDatePicker v-model="edit.start" label="Cart check-in" :reference-date="today" :min-date="today" :range-start="edit.start" :range-end="edit.end" /></div>
              <div><p class="mb-1 text-sm font-medium">Check-out</p><ResortDatePicker v-model="edit.end" label="Cart check-out" :reference-date="today" :min-date="addStayDays(edit.start, 1)" :max-date="addStayDays(edit.start, 90)" :range-start="edit.start" :range-end="edit.end" /></div>
              <p v-if="dateError" role="alert" class="text-sm text-red-800 sm:col-span-2">{{ dateError }}</p>
              <button type="submit" :disabled="submitting" class="justify-self-start rounded-full bg-[#17362D] px-4 py-2 text-sm font-semibold text-white sm:col-span-2">Apply dates</button>
            </form>
            <ul class="divide-y divide-[#17362D]/10 border-t border-[#17362D]/10">
              <li v-for="item in group.rows" :key="item.id" class="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:items-center sm:px-5">
                <ResponsiveImage :src="item.image" :fallback="group.stay ? '/picture/cam2.jpg' : '/picture/f1.jpg'" alt="" sizes="(min-width: 640px) 72px, 56px" :width="72" :height="60" loading="lazy" class="row-span-2 h-14 w-full rounded-lg bg-[#F3EDE0] object-cover" />
                <div class="min-w-0">
                  <h3 class="break-words text-sm font-semibold sm:text-base">{{ item.name }}</h3>
                  <p v-if="isUnavailableFood(item)" class="mt-1 text-xs text-red-800">Unavailable online</p>
                  <div v-if="group.stay" class="mt-1 space-y-1 text-xs leading-snug text-[#17362D]/80 sm:text-sm">
                    <p class="flex flex-wrap items-baseline gap-x-1.5">
                      <time :datetime="item.checkIn" class="whitespace-nowrap">{{ dateLabel(item.checkIn) }}</time>
                      <span aria-hidden="true">&ndash;</span><span class="sr-only">to</span>
                      <time :datetime="item.checkOut" class="whitespace-nowrap">{{ dateLabel(item.checkOut) }}</time>
                    </p>
                    <p class="flex flex-wrap gap-x-1.5 gap-y-0.5">
                      <span>{{ item.nights || 1 }} {{ (item.nights || 1) === 1 ? 'night' : 'nights' }}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{{ item.adults ?? 1 }} {{ (item.adults ?? 1) === 1 ? 'adult' : 'adults' }}<template v-if="item.children">, {{ item.children }} {{ item.children === 1 ? 'child' : 'children' }}</template><template v-if="item.quantity > 1"> per room</template></span>
                    </p>
                  </div>
                </div>
                <strong v-if="rowSubtotal(item) !== undefined" class="text-sm tabular-nums">{{ displayMoney(rowSubtotal(item)) }}</strong>
                <span v-else class="text-right text-sm tabular-nums">{{ displayMoney(getCartItemTotal(item)) }}<small class="block text-xs text-[#17362D]/75">Est.</small></span>
                <div class="col-span-2 flex flex-wrap items-center justify-between gap-2">
                  <div class="inline-flex items-center gap-2 rounded-full border border-[#17362D]/15 bg-[#FAF9F6] p-0.5">
                    <button type="button" :aria-label="`Decrease ${item.name}`" :disabled="submitting || item.quantity <= 1" class="size-8 rounded-full hover:bg-white disabled:opacity-40" @click="updateQty(item.id, -1)">&minus;</button>
                    <output :aria-label="`${item.name} quantity`" class="min-w-7 text-center text-xs font-semibold tabular-nums">{{ item.quantity }}<span v-if="group.stay" class="sr-only"> {{ item.quantity === 1 ? 'room' : 'rooms' }}</span></output>
                    <button type="button" :aria-label="`Increase ${item.name}`" :disabled="submitting || isUnavailableFood(item) || item.quantity >= (group.stay ? 20 : 99)" class="size-8 rounded-full hover:bg-white disabled:opacity-40" @click="updateQty(item.id, 1)">+</button>
                  </div>
                  <button type="button" :aria-label="`Remove ${item.name}`" :disabled="submitting" class="min-h-8 px-1 text-xs font-medium underline underline-offset-4 hover:text-red-800 disabled:opacity-40" @click="removeItem(item.id)">Remove</button>
                </div>
              </li>
            </ul>
          </section>

          <section v-if="hasDining" class="rounded-2xl border border-[#17362D]/10 bg-white p-5">
            <label class="flex items-center gap-2 font-semibold"><input v-model="scheduling" type="checkbox" :disabled="submitting"> Schedule a meal</label>
            <fieldset v-if="scheduling" :disabled="submitting" class="mt-3 grid gap-3 sm:grid-cols-3">
              <label class="text-sm">Meal date<input v-model="meal.date" type="date" :min="stay?.checkIn || today" :max="stay?.checkOut ? addStayDays(stay.checkOut, -1) : undefined" class="mt-1 block w-full rounded-lg border p-2"></label>
              <label class="text-sm">Serving time (Cambodia)<select v-model="meal.time" :disabled="slotsLoading || !slots.length" class="mt-1 block w-full rounded-lg border p-2"><option value="">Select a time</option><option v-for="time in slots" :key="time">{{ time }}</option></select></label>
              <label class="text-sm">Fulfillment<select v-model="meal.method" class="mt-1 block w-full rounded-lg border p-2"><option value="dine_in">Dine-in</option><option v-if="!stay && roomService" value="room_service">Room service</option></select></label>
              <p v-if="slotsLoading || slotError" role="status" class="text-sm sm:col-span-3">{{ slotError || 'Loading serving times...' }}</p>
              <p v-else-if="!roomService || stay" class="text-sm sm:col-span-3">Room service requires a confirmed eligible room in your current booking session.</p>
            </fieldset>
          </section>

          <div v-if="reviewing && hasDining" ref="checkoutPanel" tabindex="-1" class="scroll-mt-28">
            <SharedCartCheckout v-model:submitting="submitting" :quote="editingDates ? null : quote" :stale="!currentQuote || editingDates" @confirmed="showReceipt" @rejected="stale = true" />
          </div>
        </div>

        <aside aria-label="Booking summary" class="hidden rounded-2xl border border-[#17362D]/10 bg-white p-6 shadow-sm lg:sticky lg:top-28 lg:block">
          <h2 class="mb-4 font-['Cinzel'] text-lg">Booking summary</h2>
          <CartPriceBreakdown :quote="currentQuote" :estimate="estimate" />
          <p v-if="!currentQuote" class="mt-2 text-xs text-[#17362D]/75">Estimates use saved cart prices.</p>
          <p v-if="editingDates" role="status" class="mt-3 text-sm">Apply or cancel your date edits to continue.</p>
          <p v-else-if="pendingPrice" role="status" class="mt-3 text-sm">Checking current prices...</p>
          <p v-else-if="stale" role="status" class="mt-3 text-sm">Refresh prices before continuing.</p>
          <p v-if="hasDining && currentQuote && !currentQuote.payment_methods?.length" class="mt-3 text-sm text-[#17362D]/75">Online payment is unavailable for orders with dining.</p>
          <button v-if="!currentQuote && !pendingPrice && !cartProblem" type="button" :disabled="submitting" class="mt-4 w-full rounded-full border border-[#17362D]/30 px-4 py-2 text-sm font-semibold" @click="refreshQuote()">Refresh prices</button>
          <button v-else type="button" :disabled="!currentQuote || submitting || editingDates" class="mt-4 w-full rounded-full bg-[#17362D] px-5 py-3 text-sm font-semibold text-white motion-safe:transition-colors hover:bg-[#23493e] disabled:opacity-50" @click="continueCheckout()">{{ reviewing ? 'Go to guest details' : 'Continue to checkout' }}</button>
          <div v-if="hasDining && stay && currentQuote" class="mt-4 border-t border-[#17362D]/10 pt-3 text-xs">
            <button type="button" :disabled="submitting || editingDates" class="font-semibold underline disabled:opacity-50" @click="continueCheckout(true)">Book rooms only</button>
            <p class="mt-1 text-[#17362D]/75">Your dining items will stay in the cart.</p>
          </div>
        </aside>

        <aside aria-label="Mobile booking summary" class="fixed inset-x-0 bottom-0 z-30 border-t border-[#17362D]/15 bg-white px-4 pt-3 shadow-lg lg:hidden" style="padding-bottom: max(0.75rem, env(safe-area-inset-bottom))">
          <details>
            <summary class="cursor-pointer rounded py-1.5 text-sm font-semibold">
              <span class="ml-1">Price breakdown</span>
              <span class="float-right">{{ currentQuote ? displayMoney(currentQuote.total) : `Est. ${displayMoney(estimate.accommodation + estimate.dining)}` }}</span>
            </summary>
            <div class="max-h-[35dvh] overflow-auto py-2">
              <CartPriceBreakdown :quote="currentQuote" :estimate="estimate" />
              <p v-if="!currentQuote" class="mt-2 text-xs text-[#17362D]/75">Estimates use saved cart prices.</p>
              <p v-if="hasDining && currentQuote && !currentQuote.payment_methods?.length" class="mt-3 text-xs text-[#17362D]/75">Online payment is unavailable for orders with dining.</p>
              <div v-if="hasDining && stay && currentQuote" class="mt-3 text-xs">
                <button type="button" :disabled="submitting || editingDates" class="font-semibold underline disabled:opacity-50" @click="continueCheckout(true)">Book rooms only</button>
                <p class="mt-1">Your dining items will stay in the cart.</p>
              </div>
            </div>
          </details>
          <button v-if="!currentQuote && !pendingPrice && !cartProblem" type="button" :disabled="submitting" class="mt-2 w-full rounded-full border border-[#17362D]/30 px-4 py-2 text-sm font-semibold" @click="refreshQuote()">Refresh prices</button>
          <button v-else type="button" :disabled="!currentQuote || submitting || editingDates" class="mt-2 w-full rounded-full bg-[#17362D] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50" @click="continueCheckout()">{{ reviewing ? 'Go to guest details' : 'Continue to checkout' }}</button>
        </aside>
      </div>
    </div>
  </main>
</template>
