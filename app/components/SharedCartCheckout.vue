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
const { msg } = useResortLanguage()
const invalid = reactive<Record<string, boolean>>({})
// use native constraints for inline feedback without changing submission rules
function checkField(event: Event) {
  const field = event.target
  if (field instanceof HTMLInputElement) invalid[field.name] = !field.validity.valid
}
</script>

<template>
  <section class="guest-fields rounded-2xl border border-resort-line bg-resort-surface p-5 sm:p-6">
    <h2 class="font-['Cinzel'] text-xl">{{ msg('GuestDetails') }}</h2>
    <p v-if="!quote?.payment_methods?.length" class="mt-2 text-sm text-resort-forest/75">{{ msg('OnlineUnavailable') }}</p>
    <p v-if="error" class="mt-3 text-sm text-red-800" role="alert">{{ error }}</p>
    <p v-else-if="stale" class="mt-3 text-sm" role="status">{{ msg('RefreshQuote') }}</p>
    <form @invalid.capture="checkField" @focusout="checkField" @input="checkField" class="mt-4" @submit.prevent="confirm">
      <fieldset :disabled="submitting" class="grid gap-4 sm:grid-cols-2">
        <label class="text-sm">{{ msg('FirstName') }} *<input name="first_name" :aria-invalid="!!invalid.first_name" aria-describedby="error-first_name" v-model.trim="guest.first_name" required maxlength="100" autocomplete="given-name" class="mt-1 w-full rounded-xl border border-resort-forest/20 p-2.5"><small id="error-first_name" role="alert" class="block text-red-800">{{ invalid.first_name ? msg('CheckField') : '' }}</small></label>
        <label class="text-sm">{{ msg('LastName') }} *<input name="last_name" :aria-invalid="!!invalid.last_name" aria-describedby="error-last_name" v-model.trim="guest.last_name" required maxlength="100" autocomplete="family-name" class="mt-1 w-full rounded-xl border border-resort-forest/20 p-2.5"><small id="error-last_name" role="alert" class="block text-red-800">{{ invalid.last_name ? msg('CheckField') : '' }}</small></label>
        <h3 class="sm:col-span-2">{{ msg('ContactDetails') }}</h3>
        <label class="text-sm">{{ msg('Phone') }} *<input name="phone" :aria-invalid="!!invalid.phone" aria-describedby="error-phone" v-model.trim="guest.phone" required type="tel" maxlength="30" autocomplete="tel" class="mt-1 w-full rounded-xl border border-resort-forest/20 p-2.5"><small id="error-phone" role="alert" class="block text-red-800">{{ invalid.phone ? msg('CheckField') : '' }}</small></label>
        <label class="text-sm">{{ msg('EmailOptional') }}<input name="email" :aria-invalid="!!invalid.email" aria-describedby="error-email" v-model.trim="guest.email" type="email" maxlength="254" autocomplete="email" class="mt-1 w-full rounded-xl border border-resort-forest/20 p-2.5"><small id="error-email" role="alert" class="block text-red-800">{{ invalid.email ? msg('CheckField') : '' }}</small></label>
        <label v-if="quote?.payment_methods?.length" class="text-sm sm:col-span-2">{{ msg('PaymentMethod') }}
          <select v-model="paymentMethod" :disabled="!!attemptedToken" class="mt-1 block w-full rounded-xl border p-2">
            <option v-for="method in quote.payment_methods" :key="method" :value="method">{{ method === 'test_payment' ? msg('DemoPay') : method === 'bank_transfer' ? msg('BankTransfer') : method === 'bakong_khqr' ? 'Bakong KHQR' : method }}</option>
          </select>
        </label>
        <p v-if="paymentMethod === 'test_payment'" class="sm:col-span-2 text-sm">{{ msg('DemoNotice') }}</p>
        <div v-if="quote" class="flex justify-between sm:col-span-2 font-semibold"><span>{{ msg('Total') }}</span><span>{{ quote.currency }} {{ quote.total }}</span></div>
        <CheckoutLinks class="sm:col-span-2" />
        <button type="submit"  :disabled="!quote || rejected || (stale && !retrying)" class="rounded-full bg-resort-forest px-5 py-3 text-sm font-semibold text-white disabled:opacity-50 sm:col-span-2">{{ submitting ? msg('Confirming') : paymentMethod === 'test_payment' ? msg('ContinueToPayment') : quote?.lines.length ? msg('ConfirmReservation') : msg('ConfirmOrder') }}</button>
      </fieldset>
    </form>
  </section>
</template>
