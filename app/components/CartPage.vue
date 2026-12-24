<script setup lang="ts">
import { getCartItemTotal, type CartItem } from '~/composables/useCart'
import '~/assets/transaction.css'
import { isOrchardCategory } from '~/utils/menuCollections'
import type { CheckoutConfirmation, MealSchedule, StaySelection } from '~/types/quote'
import { addStayDays, resortToday, stayNights } from '~/utils/stayDates'
import ResponsiveImage from './common/ResponsiveImage.vue'
import SharedPaymentStatus from './SharedPaymentStatus.vue'
import CartDemoFlow from './CartDemoFlow.vue'
import SharedCartCheckout from './SharedCartCheckout.vue'
import CartPriceBreakdown from './CartPriceBreakdown.vue'

useHead({ title: 'Your Cart | Samlot Diamond Resort' })

const router = useRouter()
const catalogPreview = import.meta.dev && useRuntimeConfig().public.hostedCatalog
const demoEnabled = catalogPreview || String(useRuntimeConfig().public.checkoutDemo) === 'true'
const demo = ref<InstanceType<typeof CartDemoFlow>>()

const { items, removedInvalid, stayItems, foodAndAddonItems, initCart, updateQty, removeItem, replaceStays } = useCart()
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
const { msg, translated } = useResortLanguage()
// use saved categories for presentation only, leaving older selections unclassified
const groups = computed(() => [
  { label: msg('Accommodation'), rows: stayItems.value, stay: true },
  { label: msg('Dining'), rows: foodAndAddonItems.value.filter(item => item.category && !isOrchardCategory(item.category)), stay: false },
  { label: msg('Orchard'), rows: foodAndAddonItems.value.filter(item => isOrchardCategory(item.category || '')), stay: false },
  { label: msg('MenuTotal'), rows: foodAndAddonItems.value.filter(item => !item.category), stay: false },
].filter(group => group.rows.length))
// show scheduling for meals and previously saved items without a category
const canSchedule = computed(() => foodAndAddonItems.value.some(item => !isOrchardCategory(item.category || '')))
// clear an obsolete meal selection when only fruit remains
watch(canSchedule, allowed => { if (!allowed) scheduling.value = false })

const unsupported = computed(() => foodAndAddonItems.value.some(item => item.itemType !== 'food'))
const mixedDates = computed(() => stayItems.value.some(item => item.checkIn !== stay.value?.checkIn || item.checkOut !== stay.value?.checkOut))
const stayDatesValid = (start: string, end: string) => {
  const nights = stayNights(start, end)
  return start >= today.value && nights >= 1 && nights <= 90
}
// explain why the current selections cannot be quoted
const cartProblem = computed(() => {
  if (unsupported.value) return 'Remove unsupported extras to continue with accommodation and menu items.'
  if (mixedDates.value) return 'Choose the same stay dates for every room.'
  if (stay.value && !stayDatesValid(stay.value.checkIn || '', stay.value.checkOut || '')) return 'Choose valid stay dates before checking out.'
  if (scheduling.value && hasDining.value && (!meal.date || !meal.time || slotsLoading.value
    || !slots.value.includes(meal.time) || (meal.method === 'room_service' && !roomService.value))) {
    return msg('MealError')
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
const { quote, quoting, quoteError, unavailableFoodItem, refreshQuote } = useLiveStayQuote(selection, { enabled: () => !catalogPreview && !cartProblem.value })
// refresh slot choices when the date or selected menu items change.
// request slots only for the current meal selection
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
    if (!result.enabled) slotError.value = msg('MealClosed')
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
// require a current quote outside the read-only catalogue
const canDemo = computed(() => demoEnabled && !cartProblem.value && !editingDates.value && !reviewing.value &&
  !submitting.value && (catalogPreview || !!currentQuote.value))
const pendingPrice = computed(() => !catalogPreview && !currentQuote.value && !stale.value && !quoteError.value && !cartProblem.value)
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
  // keep the hosted catalogue read-only
  if (catalogPreview) return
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
// show only the payment stage supported by the current quote or order
const paymentStep = computed(() => receipt.value ? !!receipt.value.payment_attempt : !!currentQuote.value?.payment_methods?.length)
// follow the verified status when returning to an existing order
const stage = computed(() => {
  if (!receipt.value) return reviewing.value ? 1 : 0
  return receipt.value.payment_attempt?.status === 'paid' ? 3 : 2
})
// keep preview diagnostics out of the live pricing message
const pricingIssue = computed(() => !import.meta.dev && quoteError.value.includes('hosted catalog') ? msg('CheckoutIssue') : quoteError.value)
// show saved rates only while the server price is unavailable
function unitRate(item: CartItem) {
  return item.itemType === 'stay'
    ? currentQuote.value?.lines.find(line => item.id === 'stay-' + line.accommodation_type)?.nightly_rate
    : currentQuote.value?.food?.find(line => line.item === Number(item.id))?.unit_price
}
// reuse cart pricing for the demo summary without mixing quotes and estimates
const demoItems = computed(() => items.value.map(item => {
  const rate = catalogPreview ? item.price : unitRate(item)
  const subtotal = catalogPreview ? getCartItemTotal(item) : rowSubtotal(item)
  return {
    ...item,
    rateLabel: rate == null ? '' : displayMoney(rate),
    subtotalLabel: subtotal == null ? '' : displayMoney(subtotal),
  }
}))
</script>

<template>
  <div class="transaction cart-page min-h-screen bg-resort-ivory px-4 pt-28 text-resort-ink sm:px-6 lg:px-10 lg:pt-32" :class="receipt ? 'grid place-items-center pb-10' : 'pb-56 lg:pb-16'">
    <div class="mx-auto w-full" :class="receipt ? 'max-w-xl' : 'max-w-6xl'">
      <header v-if="!receipt" class="mb-6 flex flex-wrap items-end justify-between gap-4">
        <h1 class="font-['Cinzel'] text-3xl sm:text-4xl">{{ msg('YourCart') }}</h1>
        <nav :aria-label="msg('ContinueBrowsing')" class="flex flex-wrap gap-5 text-sm font-semibold">
          <NuxtLink to="/rooms#accommodations" class="underline decoration-resort-gold underline-offset-4">{{ msg('BrowseRooms') }}</NuxtLink>
          <NuxtLink to="/rooms#full-menu" class="underline decoration-resort-gold underline-offset-4">{{ msg('BrowseFood') }}</NuxtLink>
        </nav>
      </header>

      <p v-if="removedInvalid && !receipt" role="status" class="mb-4 text-sm">
        Unsupported items were removed from your saved cart. Please review your selections.
        <button class="ml-2 min-h-11 underline" @click="removedInvalid = false">{{ msg('Dismiss') }}</button>
      </p>
      <CheckoutSteps v-if="items.length || receipt" :active="stage"
        :labels="[msg('Cart'), msg('GuestDetails'), ...(paymentStep || catalogPreview ? [msg('Payment')] : []), msg('Confirmation')]" />


      <p v-if="!hydrated || checkingStatus && !items.length && !receipt" role="status" class="rounded-2xl bg-resort-surface p-6 text-sm">{{ msg('LoadingYourCart') }}</p>
      <section v-else-if="receipt" class="rounded-2xl border border-resort-line bg-resort-surface p-5 shadow-sm sm:p-8">
        <header class="text-center">
          <h1 class="font-['Cinzel'] text-2xl sm:text-3xl">{{ receipt.status === 'confirmed' ? msg('ReservationConfirmed') : receipt.status ? msg('ReservationReceived') : msg('OrderReceived') }}</h1>
          <p class="mt-2 text-sm text-resort-ink">{{ msg('OrderReference') }} <strong class="block break-all font-semibold text-resort-forest sm:inline">{{ receipt.booking_code }}</strong></p>
        </header>
        <div v-if="receipt.price_snapshot" class="receipt-lines">
          <p v-if="receipt.price_snapshot.check_in">{{ dateLabel(receipt.price_snapshot.check_in) }} – {{ dateLabel(receipt.price_snapshot.check_out || undefined) }}</p>
          <p v-for="(line,i) in [...(receipt.price_snapshot.lines || []), ...(receipt.price_snapshot.food || [])]" :key="i">
            <span>{{ line.quantity }} × {{ line.name }}</span><strong>{{ displayMoney(line.subtotal) }}</strong>
          </p>
        </div>
        <SharedPaymentStatus v-if="receipt.payment_attempt" :receipt="receipt" @updated="showReceipt" />
        <p v-else-if="receipt.dining_status" class="mt-4 text-sm text-resort-ink">{{ receipt.settlement_status === 'paid' ? msg('PaymentConfirmed') : msg('NoPayment') }}</p>
        <div v-if="receipt.dining_status || receipt.status" class="mt-5 flex flex-wrap gap-2 text-xs">
          <p v-if="receipt.status" class="rounded-md bg-resort-sage px-2.5 py-1.5">{{ msg('Stay') }} <span class="ml-1 font-semibold capitalize">{{ receipt.status }}</span></p>
          <p v-if="receipt.dining_status" class="rounded-md bg-resort-sage px-2.5 py-1.5">{{ msg('Dining') }} <span class="ml-1 font-semibold capitalize">{{ receipt.dining_status }}</span></p>
        </div>
        <dl class="mt-4 space-y-2 border-y border-resort-line py-4 text-sm tabular-nums">
          <div v-if="receipt.status" class="flex justify-between gap-3"><dt>{{ msg('Accommodation') }}</dt><dd>{{ displayMoney(receipt.accommodation_subtotal) }}</dd></div>
          <div class="flex justify-between gap-3"><dt>{{ msg('MenuTotal') }}</dt><dd>{{ displayMoney(receipt.dining_subtotal) }}</dd></div>
          <div class="flex justify-between gap-3 pt-1 font-semibold"><dt>{{ msg('Total') }}</dt><dd>{{ displayMoney(receipt.total_amount) }}</dd></div>
        </dl>
        <p v-if="receipt.meal" class="mt-3 text-sm">{{ receipt.meal.method === 'room_service' ? msg('RoomService') : msg('DineIn') }} &middot; {{ dateLabel(receipt.meal.date) }} at {{ receipt.meal.time }} (Cambodia time)</p>
        <footer class="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-semibold">
          <NuxtLink to="/rooms" class="inline-flex min-h-11 items-center underline decoration-resort-gold underline-offset-4">{{ msg('BrowseStaysAndDining') }}</NuxtLink>
          <button type="button" :disabled="checkingStatus" class="min-h-11 underline underline-offset-4 disabled:opacity-50" @click="refreshStatus">
            {{ checkingStatus ? msg('CheckingStatus') : msg('RefreshOrderStatus') }}
          </button>
        </footer>
        <CheckoutLinks />
        <p v-if="statusError" role="alert" class="mt-2 text-sm">{{ statusError }}</p>
      </section>


      <section v-else-if="!items.length" class="max-w-xl rounded-2xl border border-resort-line bg-resort-surface p-8">
        <h2 class="font-['Cinzel'] text-2xl">{{ msg('YourCartIsEmpty') }}</h2>
        <p class="mt-2 text-sm text-resort-forest/75">{{ msg('ChooseARoomOrAddSomethingFromTheMenuTo') }}</p>
      </section>

      <div v-else class="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8">
        <div class="min-w-0 space-y-5">
          <p v-if="catalogPreview" role="status" class="rounded-xl border border-resort-line bg-white px-4 py-3 text-sm">{{ msg('PreviewCartHelp') }}</p>
          <p v-else-if="cartProblem || quoteError"  role="alert" class="rounded-xl border border-red-900/15 bg-resort-surface px-4 py-3 text-sm text-red-800">{{ cartProblem || pricingIssue }}</p>
          <section v-for="group in groups" :key="group.label" class="selection rounded-2xl border border-resort-line bg-resort-surface">
            <header class="flex flex-wrap items-center justify-between gap-2 px-4 py-4 sm:px-5">
              <h2 class="font-['Cinzel'] text-lg">{{ group.label }}</h2>
              <button v-if="group.stay" :ref="setDateTrigger" type="button" :disabled="submitting" :aria-expanded="editingDates" class="text-sm font-semibold underline underline-offset-4 disabled:opacity-50" @click="toggleDateEditor">
                {{ editingDates ? msg('CancelDateEdit') : msg('EditStayDates') }}
              </button>
            </header>
            <form v-if="group.stay && editingDates" class="grid items-end gap-3 border-t border-resort-line bg-resort-surface px-4 py-4 sm:grid-cols-2 sm:px-5" @submit.prevent="saveDates">
              <div><p class="mb-1 text-sm font-medium">{{ msg('CheckIn') }}</p><ResortDatePicker v-model="edit.start" label="Cart check-in" :reference-date="today" :min-date="today" :range-start="edit.start" :range-end="edit.end" /></div>
              <div><p class="mb-1 text-sm font-medium">{{ msg('CheckOut') }}</p><ResortDatePicker v-model="edit.end" label="Cart check-out" :reference-date="today" :min-date="addStayDays(edit.start, 1)" :max-date="addStayDays(edit.start, 90)" :range-start="edit.start" :range-end="edit.end" /></div>
              <p v-if="dateError" role="alert" class="text-sm text-red-800 sm:col-span-2">{{ dateError }}</p>
              <button type="submit" :disabled="submitting" class="justify-self-start rounded-full bg-resort-forest px-4 py-2 text-sm font-semibold text-white sm:col-span-2">{{ msg('ApplyDates') }}</button>
            </form>
            <TransitionGroup tag="ul" name="row" class="divide-y divide-resort-forest/10 border-t border-resort-line">
              <li v-for="item in group.rows" :key="item.id" class="grid grid-cols-[3.5rem_minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 px-4 py-3 sm:grid-cols-[4.5rem_minmax(0,1fr)_auto] sm:items-center sm:px-5">
                <ResponsiveImage :src="item.image" :fallback="group.stay ? '/picture/cam2.jpg' : '/picture/f1.jpg'" alt="" sizes="(min-width: 640px) 72px, 56px" :width="72" :height="60" loading="lazy" class="row-span-2 h-14 w-full rounded-lg bg-[#F3EDE0] object-cover" />
                <div class="min-w-0">
                  <h3 :lang="contentLanguage(item.name)" class="type-product break-words text-sm font-semibold sm:text-base">{{ item.name }}</h3>
                  <p v-if="unitRate(item) != null || !currentQuote" class="rate">{{ displayMoney(unitRate(item) ?? item.price) }} {{ group.stay ? msg('PerNightRate') : msg('EachRate') }}<span v-if="unitRate(item) == null"> · {{ msg('EstimateLabel') }}</span></p>
                  <p v-if="isUnavailableFood(item)"  class="mt-1 text-xs text-red-800">{{ msg('UnavailableOnline') }}</p>
                  <div v-if="group.stay" class="mt-1 space-y-1 text-xs leading-snug text-resort-forest/80 sm:text-sm">
                    <p class="flex flex-wrap items-baseline gap-x-1.5">
                      <time :datetime="item.checkIn" class="whitespace-nowrap">{{ dateLabel(item.checkIn) }}</time>
                      <span aria-hidden="true">&ndash;</span><span class="sr-only">to</span>
                      <time :datetime="item.checkOut" class="whitespace-nowrap">{{ dateLabel(item.checkOut) }}</time>
                    </p>
                    <p class="flex flex-wrap gap-x-1.5 gap-y-0.5">
                      <span>{{ item.nights || 1 }} {{ (item.nights || 1) === 1 ? msg('Night') : msg('Nights') }}</span>
                      <span aria-hidden="true">&middot;</span>
                      <span>{{ item.adults ?? 1 }} {{ (item.adults ?? 1) === 1 ? msg('Adult') : msg('AdultPlural') }}<template v-if="item.children">, {{ item.children }} {{ item.children === 1 ? msg('Child') : msg('ChildPlural') }}</template><template v-if="item.quantity > 1"> {{ msg('perRoom') }}</template></span>
                    </p>
                  </div>
                </div>
                <strong v-if="rowSubtotal(item) !== undefined" class="type-price text-sm tabular-nums">{{ displayMoney(rowSubtotal(item)) }}</strong>
                <span v-else class="type-price text-right text-sm tabular-nums">{{ displayMoney(getCartItemTotal(item)) }}<small class="block text-xs text-resort-forest/75">Est.</small></span>
                <div class="col-span-2 flex flex-wrap items-center justify-between gap-2">
                  <div class="inline-flex items-center gap-2 rounded-full border border-resort-line bg-resort-surface p-0.5">
                    <button type="button" :aria-label="`Decrease ${item.name}`" :disabled="submitting || item.quantity <= 1" class="size-11 rounded-full hover:bg-white disabled:opacity-40" @click="updateQty(item.id, -1)">&minus;</button>
                    <output :key="item.quantity" :aria-label="`${item.name} quantity`" class="min-w-7 text-center text-xs font-semibold tabular-nums">{{ item.quantity }}<span v-if="group.stay" class="sr-only"> {{ item.quantity === 1 ? msg('Room') : msg('RoomPlural') }}</span></output>
                    <button type="button" :aria-label="`Increase ${item.name}`" :disabled="submitting || isUnavailableFood(item) || item.quantity >= (group.stay ? 20 : 99)" class="size-11 rounded-full hover:bg-white disabled:opacity-40" @click="updateQty(item.id, 1)">+</button>
                  </div>
                  <button type="button" :aria-label="`Remove ${item.name}`" :disabled="submitting" class="min-h-11 px-1 text-xs font-medium underline underline-offset-4 hover:text-red-800 disabled:opacity-40" @click="removeItem(item.id)">{{ msg('Remove') }}</button>
                </div>
              </li>
            </TransitionGroup>
          </section>

          <section v-if="canSchedule && !catalogPreview" class="meal-box rounded-2xl border border-resort-line bg-resort-surface p-5">
            <label class="flex items-center gap-2 font-semibold"><input v-model="scheduling" type="checkbox" :disabled="submitting"> <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 6v6l4 2"/></svg>{{ msg('ScheduleAMeal') }}</label>
            <p class="rate">{{ msg('MealHint') }}</p>
            <fieldset v-if="scheduling" :disabled="submitting" class="mt-3 grid gap-3 sm:grid-cols-3">
              <label class="text-sm">{{ msg('MealDate') }}<input v-model="meal.date" type="date" :min="stay?.checkIn || today" :max="stay?.checkOut ? addStayDays(stay.checkOut, -1) : undefined" class="mt-1 block w-full rounded-lg border p-2"></label>
              <label class="text-sm">{{ msg('ServingTimeCambodia') }}<select v-model="meal.time" :disabled="slotsLoading || !slots.length" class="mt-1 block w-full rounded-lg border p-2"><option value="">{{ msg('SelectATime') }}</option><option v-for="time in slots" :key="time">{{ time }}</option></select></label>
              <label class="text-sm">{{ msg('Fulfillment') }}<select v-model="meal.method" class="mt-1 block w-full rounded-lg border p-2"><option value="dine_in">{{ msg('DineIn') }}</option><option v-if="!stay && roomService" value="room_service">{{ msg('RoomService') }}</option></select></label>
              <p v-if="slotsLoading || slotError" role="status" class="text-sm sm:col-span-3">{{ slotError || msg('MealLoading') }}</p>
              <p v-else-if="!roomService || stay" class="text-sm sm:col-span-3">{{ msg('RoomServiceHelp') }}</p>
            </fieldset>
          </section>

          <div v-if="reviewing && hasDining" ref="checkoutPanel" tabindex="-1" class="scroll-mt-28">
            <SharedCartCheckout v-model:submitting="submitting" :quote="editingDates ? null : quote" :stale="!currentQuote || editingDates" @confirmed="showReceipt" @rejected="stale = true" />
          </div>
        </div>

        <CartDemoFlow v-if="canDemo" ref="demo" :key="JSON.stringify(selection)"
          :items="demoItems" :preview="!!catalogPreview" :total="displayMoney(currentQuote?.total ?? estimate.accommodation + estimate.dining)" />
        <aside :aria-label="hasDining ? msg('OrderSummary') : msg('BookingSummary')" class="hidden rounded-2xl border border-resort-line bg-resort-surface p-6 shadow-sm lg:sticky lg:top-32 lg:block">
          <h2 class="mb-4 font-['Cinzel'] text-lg">{{ hasDining ? msg('OrderSummary') : msg('BookingSummary') }}</h2>
          <CartPriceBreakdown :quote="currentQuote" :estimate="estimate" :groups="groups" />
          <p v-if="currentQuote" class="verified">✓ {{ msg('PriceChecked') }}</p>
          <p v-else class="mt-2 text-xs text-resort-forest/75">{{ msg('EstimatesUseSavedCartPrices') }}</p>
          <p v-if="editingDates" role="status" class="mt-3 text-sm">Apply or cancel your date edits to continue.</p>
          <p v-else-if="pendingPrice" aria-busy="true" role="status" class="mt-3 text-sm">{{ msg('CheckingCurrentPrices') }}</p>
          <p v-else-if="stale" role="status" class="mt-3 text-sm">Refresh prices before continuing.</p>
          <p v-if="hasDining && currentQuote && !currentQuote.payment_methods?.length" class="mt-3 text-sm text-resort-forest/75">{{ msg('OnlinePaymentIsUnavailableForOrdersWit') }}</p>
          <button v-if="demoEnabled && !reviewing" type="button" :disabled="!canDemo" @click="demo?.open()"
            class="mt-3 min-h-12 w-full rounded-lg border border-resort-forest px-3 font-semibold disabled:opacity-50"
            :class="{ 'bg-resort-forest text-white': catalogPreview }">{{ msg('OpenPaymentDemo') }} →</button>
          <button v-if="!catalogPreview && !currentQuote && !pendingPrice && !cartProblem" type="button" :disabled="submitting" class="mt-4 w-full rounded-full border border-resort-forest/30 px-4 py-2 text-sm font-semibold" @click="refreshQuote()">{{ msg('RefreshPrices') }}</button>
          <button v-else-if="!catalogPreview && (!reviewing || !currentQuote || editingDates)" type="button" :disabled="!currentQuote || submitting || editingDates" class="mt-4 w-full rounded-full bg-resort-forest px-5 py-3 text-sm font-semibold text-white motion-safe:transition-colors hover:bg-resort-mountain disabled:opacity-50" @click="continueCheckout()">{{ reviewing ? msg('GoToGuestDetails') : msg('ContinueToCheckout') }}</button>
          <div v-if="hasDining && stay && currentQuote" class="mt-4 border-t border-resort-line pt-3 text-xs">
            <button type="button" :disabled="submitting || editingDates" class="font-semibold underline disabled:opacity-50" @click="continueCheckout(true)">{{ msg('BookRoomsOnly') }}</button>
            <p class="mt-1 text-resort-forest/75">{{ msg('YourDiningItemsWillStayInTheCart') }}</p>
          </div>
          <CheckoutLinks />
        </aside>

        <aside v-if="!reviewing || !currentQuote || editingDates" :aria-label="msg('PriceBreakdown')" class="fixed inset-x-0 bottom-0 z-30 border-t border-resort-line bg-resort-surface px-4 pt-3 shadow-lg lg:hidden" :style="{ paddingBottom: catalogPreview ? 'max(48px, env(safe-area-inset-bottom))' : 'max(0.75rem, env(safe-area-inset-bottom))' }" >
          <details>
            <summary class="cursor-pointer rounded py-1.5 text-sm font-semibold">
              <span class="ml-1">{{ msg('PriceBreakdown') }}</span>
              <span class="float-right">{{ currentQuote ? displayMoney(currentQuote.total) : `Est. ${displayMoney(estimate.accommodation + estimate.dining)}` }}</span>
            </summary>
            <div class="max-h-[35dvh] overflow-auto py-2">
              <CartPriceBreakdown :quote="currentQuote" :estimate="estimate" :groups="groups" />
              <p v-if="currentQuote" class="verified">✓ {{ msg('PriceChecked') }}</p>
          <p v-else class="mt-2 text-xs text-resort-forest/75">{{ msg('EstimatesUseSavedCartPrices') }}</p>
              <p v-if="hasDining && currentQuote && !currentQuote.payment_methods?.length" class="mt-3 text-xs text-resort-forest/75">{{ msg('OnlinePaymentIsUnavailableForOrdersWit') }}</p>
              <div v-if="hasDining && stay && currentQuote" class="mt-3 text-xs">
                <button type="button" :disabled="submitting || editingDates" class="font-semibold underline disabled:opacity-50" @click="continueCheckout(true)">{{ msg('BookRoomsOnly') }}</button>
                <p class="mt-1">{{ msg('YourDiningItemsWillStayInTheCart') }}</p>
              </div>
            </div>
          </details>
          <button v-if="demoEnabled && !reviewing" type="button" :disabled="!canDemo" @click="demo?.open()"
            class="mt-3 min-h-12 w-full rounded-lg border border-resort-forest px-3 font-semibold disabled:opacity-50"
            :class="{ 'bg-resort-forest text-white': catalogPreview }">{{ msg('OpenPaymentDemo') }} →</button>
          <button v-if="!catalogPreview && !currentQuote && !pendingPrice && !cartProblem" type="button" :disabled="submitting" class="mt-2 w-full rounded-full border border-resort-forest/30 px-4 py-2 text-sm font-semibold" @click="refreshQuote()">{{ msg('RefreshPrices') }}</button>
          <button v-else-if="!catalogPreview && (!reviewing || !currentQuote || editingDates)" type="button" :disabled="!currentQuote || submitting || editingDates" class="mt-2 w-full rounded-full bg-resort-forest px-5 py-3 text-sm font-semibold text-white disabled:opacity-50" @click="continueCheckout()">{{ reviewing ? msg('GoToGuestDetails') : msg('ContinueToCheckout') }}</button>
        </aside>
      </div>
    </div>
  </div>
</template>
