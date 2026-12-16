<script setup lang="ts">
import type { CheckoutConfirmation, StayQuote } from '~/types/quote'

const { quote, stale } = defineProps<{ quote: StayQuote | null; stale: boolean }>()
const submitting = defineModel<boolean>('submitting', { required: true })
const emit = defineEmits<{ confirmed: [receipt: CheckoutConfirmation]; rejected: [] }>()
const { clearCart } = useCart()
const { createGuestBooking } = useApi()
const guest = reactive({ first_name: '', last_name: '', phone: '', email: '', notes: '' })
const paymentMethod = ref(quote?.payment_methods?.[0] || 'pay_at_resort')
const error = ref('')
const rejected = ref(false)
const attemptedToken = ref('')

watch(() => quote?.quote_token, () => {
  error.value = ''
  rejected.value = false
  attemptedToken.value = ''
  paymentMethod.value = quote?.payment_methods?.[0] || 'pay_at_resort'
})
const retrying = computed(() => !!quote && quote.quote_token === attemptedToken.value && !!error.value && !rejected.value)

// accept the quote as displayed and keep the same token on a network retry.
async function confirm() {
  if (submitting.value || !quote || rejected.value || (stale && !retrying.value)) return
  attemptedToken.value = quote.quote_token
  submitting.value = true
  error.value = ''
  try {
    const result = await createGuestBooking({
      ...guest, quote_token: quote.quote_token, payment_method: paymentMethod.value,
    })
    clearCart()
    emit('confirmed', result)
  } catch (cause: unknown) {
    const response = cause as { data?: { data?: { detail?: string; non_field_errors?: string[] } } }
    const details = response.data?.data
    const detail = typeof details?.detail === 'string' ? details.detail : ''
    rejected.value = !!(details && 'unavailable_food_item' in details)
      || ['The price or menu changed.', 'This quote expired or is invalid.', 'A menu item is no longer available.',
        'This meal slot is unavailable', 'Meal scheduling is currently unavailable', 'Room service eligibility changed',
        'Room service requires', 'A menu item needs a configured preparation time']
      .some(message => detail.startsWith(message)) || detail.endsWith('Too few rooms remain for this stay.')
    if (rejected.value) emit('rejected')
    error.value = details?.detail || details?.non_field_errors?.[0]
      || 'Confirmation could not be retrieved. Retry with this same quote if you did not receive a confirmation.'
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <section class="rounded-2xl border border-[#17362D]/10 bg-white p-5 sm:p-6">
    <h2 class="font-['Cinzel'] text-xl">Guest details</h2>
    <p v-if="!quote?.payment_methods?.length" class="mt-2 text-sm text-[#17362D]/75">Online payment is unavailable. Dining preparation requires verified payment.</p>
    <p v-if="error" class="mt-3 text-sm text-red-800" role="alert">{{ error }}</p>
    <p v-else-if="stale" class="mt-3 text-sm" role="status">Refresh pricing in the summary before confirming.</p>
    <form class="mt-4" @submit.prevent="confirm">
      <fieldset :disabled="submitting" class="grid gap-4 sm:grid-cols-2">
        <label class="text-sm">First name<input v-model.trim="guest.first_name" required maxlength="100" autocomplete="given-name" class="mt-1 w-full rounded-xl border border-[#17362D]/20 p-2.5"></label>
        <label class="text-sm">Last name<input v-model.trim="guest.last_name" required maxlength="100" autocomplete="family-name" class="mt-1 w-full rounded-xl border border-[#17362D]/20 p-2.5"></label>
        <label class="text-sm">Phone<input v-model.trim="guest.phone" required type="tel" maxlength="30" autocomplete="tel" class="mt-1 w-full rounded-xl border border-[#17362D]/20 p-2.5"></label>
        <label class="text-sm">Email (optional)<input v-model.trim="guest.email" type="email" maxlength="254" autocomplete="email" class="mt-1 w-full rounded-xl border border-[#17362D]/20 p-2.5"></label>
        <label v-if="quote?.payment_methods?.length" class="text-sm sm:col-span-2">Payment method
          <select v-model="paymentMethod" :disabled="!!attemptedToken" class="mt-1 block w-full rounded-xl border p-2">
            <option v-for="method in quote.payment_methods" :key="method" :value="method">{{ method === 'bank_transfer' ? 'Bank transfer' : 'Bakong KHQR' }}</option>
          </select>
        </label>
        <button type="submit" :disabled="!quote || rejected || (stale && !retrying)" class="rounded-full bg-[#17362D] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{{ submitting ? 'Confirming...' : 'Confirm reservation' }}</button>
      </fieldset>
    </form>
  </section>
</template>
