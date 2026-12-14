<script setup lang="ts">
import type { StaySelection } from '~/types/quote'

const submitting = defineModel<boolean>('submitting', { required: true })
const emit = defineEmits<{ confirmed: [reference: string] }>()
const { items, stayItems, foodAndAddonItems, clearCart } = useCart()
const { createGuestBooking } = useApi()
const guest = reactive({ first_name: '', last_name: '', phone: '', email: '', notes: '' })
const error = ref('')
const canRequote = ref(false)
const unsupported = computed(() => foodAndAddonItems.value.some(item => item.itemType !== 'food'))
const stay = computed(() => stayItems.value[0])
const mixedDates = computed(() => stayItems.value.some(item => item.checkIn !== stay.value?.checkIn || item.checkOut !== stay.value?.checkOut))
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
  food: foodAndAddonItems.value.filter(item => item.itemType === 'food').map(item => ({
    item: Number(item.id), quantity: item.quantity,
  })),
}))
const { quote, quoting, quoteError, refreshQuote } = useLiveStayQuote(selection)
const money = (amount: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))

// accept the quote as displayed and keep the same token on a network retry.
async function confirm() {
  if (submitting.value || !quote.value || unsupported.value || mixedDates.value) return
  submitting.value = true
  error.value = ''
  canRequote.value = false
  try {
    const result = await createGuestBooking({
      ...guest, quote_token: quote.value.quote_token, payment_method: 'pay_at_resort',
    })
    clearCart()
    emit('confirmed', result.booking_code)
  } catch (cause: unknown) {
    const response = cause as { data?: { data?: { detail?: string; non_field_errors?: string[] } } }
    const details = response.data?.data
    canRequote.value = ['The price or menu changed.', 'This quote expired or is invalid.']
      .some(message => details?.detail?.startsWith(message))
    error.value = details?.detail || details?.non_field_errors?.[0]
      || 'Confirmation could not be retrieved. Retry with this same quote if you did not receive a confirmation.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section v-if="items.length" class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 text-[#17362D] sm:p-10">
    <h2 class="font-['Cinzel'] text-2xl">Review and checkout</h2>
    <p v-if="unsupported" class="mt-4">Remove unsupported extras to continue with rooms and menu items.</p>
    <p v-else-if="mixedDates" class="mt-4">Choose the same stay dates for all rooms. <NuxtLink to="/rooms#accommodations" class="underline">Edit stay</NuxtLink></p>
    <NuxtLink v-else-if="!foodAndAddonItems.length" :to="{ path: '/booking', query: { fromCartOrder: '1', checkIn: stay?.checkIn, checkOut: stay?.checkOut } }" class="mt-5 inline-block rounded-full bg-[#17362D] px-6 py-3 text-white">
      Review stay and pricing
    </NuxtLink>
    <template v-else>
      <p class="mt-3 text-sm">Online payment is unavailable for reservations with dining. No payment is collected here.</p>
      <p v-if="quoteError || error" role="alert" class="mt-4 text-sm text-red-800">{{ error || quoteError }}</p>
      <button v-if="!quote || canRequote" type="button" :disabled="quoting || submitting" class="mt-4 rounded-full border border-[#17362D] px-5 py-2 disabled:opacity-50" @click="error = ''; refreshQuote()">
        {{ quoting ? 'Checking prices?' : 'Get current prices' }}
      </button>
      <template v-if="quote">
        <ul class="mt-5 space-y-2 text-sm">
          <li v-for="line in [...quote.lines, ...(quote.food || [])]" :key="line.name + line.subtotal" class="flex justify-between gap-3">
            <span>{{ line.name }} ? {{ line.quantity }}</span><strong>{{ money(line.subtotal) }}</strong>
          </li>
        </ul>
        <dl class="mt-4 space-y-2 border-t pt-4 text-sm">
          <div class="flex justify-between"><dt>Accommodation</dt><dd>{{ money(quote.accommodation_subtotal || '0') }}</dd></div>
          <div class="flex justify-between"><dt>Dining</dt><dd>{{ money(quote.dining_subtotal || '0') }}</dd></div>
          <div class="flex justify-between font-semibold"><dt>Total</dt><dd>{{ money(quote.total) }}</dd></div>
        </dl>
        <form class="mt-6" @submit.prevent="confirm">
          <fieldset :disabled="submitting" class="grid gap-4 sm:grid-cols-2">
            <label>First name<input v-model.trim="guest.first_name" required maxlength="100" autocomplete="given-name" class="mt-1 w-full rounded-xl border p-2"></label>
            <label>Last name<input v-model.trim="guest.last_name" required maxlength="100" autocomplete="family-name" class="mt-1 w-full rounded-xl border p-2"></label>
            <label>Phone<input v-model.trim="guest.phone" required type="tel" maxlength="30" autocomplete="tel" class="mt-1 w-full rounded-xl border p-2"></label>
            <label>Email (optional)<input v-model.trim="guest.email" type="email" maxlength="254" autocomplete="email" class="mt-1 w-full rounded-xl border p-2"></label>
            <button type="submit" class="rounded-full bg-[#17362D] px-6 py-3 text-white disabled:opacity-50">{{ submitting ? 'Confirming?' : 'Confirm reservation' }}</button>
          </fieldset>
        </form>
      </template>
    </template>
  </section>
</template>
