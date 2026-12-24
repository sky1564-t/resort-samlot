<script setup lang="ts">
import { encode } from 'uqr'
import type { CheckoutConfirmation } from '~/types/quote'

const { receipt } = defineProps<{ receipt: CheckoutConfirmation }>()
const emit = defineEmits<{ updated: [receipt: CheckoutConfirmation] }>()
const { getGuestCheckout, verifySharedPayment } = useApi()
const loading = ref(false)
const error = ref('')
const attempt = computed(() => receipt.payment_attempt)
const qr = computed(() => attempt.value?.status === 'pending' && attempt.value.qr_payload ? encode(attempt.value.qr_payload, { border: 4 }) : null)
const path = computed(() => qr.value?.data.flatMap((row, y) =>
  row.flatMap((dark, x) => dark ? [`M${x} ${y}h1v1h-1z`] : [])).join(' '))

// request settlement through the scoped session and wait for the server result
async function confirmDemo() {
  if (loading.value || attempt.value?.method !== 'test_payment' || attempt.value.status !== 'pending') return
  loading.value = true
  error.value = ''
  try {
    const result = await $fetch<CheckoutConfirmation>('/api/checkout', {
      method: 'POST', headers: { 'X-Checkout-Request': '1' },
      body: { action: 'test-payment-confirm', bookingCode: receipt.booking_code },
    })
    if (result.booking_code === receipt.booking_code && result.payment_attempt?.method === 'test_payment') {
      emit('updated', result)
    } else error.value = msg('PaymentHelp')
  } catch {
    error.value = msg('PaymentHelp')
  } finally {
    loading.value = false
  }
}

// only verify with the existing scoped checkout session.
async function refresh() {
  if (loading.value) return
  loading.value = true
  error.value = ''
  try {
    const result = attempt.value?.method === 'bakong_khqr' && ['pending', 'expired'].includes(attempt.value.status)
      ? await verifySharedPayment(receipt.booking_code) : await getGuestCheckout()
    if (result.booking_code === receipt.booking_code) emit('updated', result)
  } catch {
    error.value = 'Payment status could not be refreshed.'
  } finally {
    loading.value = false
  }
}
const { msg } = useResortLanguage()
// keep the payment label tied to the server attempt
const stateLabel = computed(() => {
  switch (attempt.value?.status) {
    case 'pending': return msg('PaymentPending')
    case 'review': return msg('PaymentReview')
    case 'expired': return msg('PaymentExpired')
    case 'failed': return msg('PaymentFailed')
    case 'cancelled': return msg('PaymentCancelled')
    default: return attempt.value?.status.replaceAll('_', ' ')
  }
})
</script>

<template>
  <section v-if="attempt" :aria-busy="loading" class="payment-box mx-auto mt-5 max-w-xl rounded-2xl border border-resort-line bg-resort-surface p-5 text-resort-forest">
    <div v-if="attempt.status === 'paid'" class="flex items-center gap-4" role="status">
      <span class="payment-success-mark grid size-12 shrink-0 place-items-center rounded-full bg-resort-forest text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" class="size-6">
          <path class="payment-success-check" d="m5 12 4 4L19 6" pathLength="1" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <div>
        <h2 class="font-semibold">{{ attempt.method === 'test_payment' ? msg('DemoDone') : msg('PaymentConfirmed') }}</h2>
        <p class="mt-0.5 text-sm text-resort-ink"><span class="type-price">{{ receipt.total_amount }} USD</span> <span v-if="attempt.method === 'test_payment'">{{ msg('DemoComplete') }}</span></p>
      </div>
    </div>
    <template v-else>
      <h2 class="font-semibold">{{ attempt.method === 'test_payment' ? msg('DemoPay') : attempt.method === 'bank_transfer' ? msg('BankTransfer') : attempt.method === 'bakong_khqr' ? 'Bakong KHQR' : msg('Payment') }} · {{ receipt.booking_code }}</h2>
      <p class="mt-2 text-sm">{{ msg('Total') }} <span class="type-price">USD {{ receipt.total_amount }}</span> &middot; {{ stateLabel }}</p>
      <p v-if="attempt.status === 'pending'" class="mt-2 text-sm">{{ msg('PaymentEnds') }} {{ new Date(attempt.expires_at).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' }) }} · {{ msg('CambodiaLocal') }}</p>
      <svg v-if="qr" :viewBox="`0 0 ${qr.size} ${qr.size}`" class="mx-auto mt-4 w-52 bg-resort-surface" role="img" aria-label="Bakong payment QR code" shape-rendering="crispEdges"><path :d="path" fill="#111" /></svg>
      <p v-if="attempt.method === 'bank_transfer' && attempt.status === 'pending'" class="mt-2 text-sm">{{ msg('TransferHelp') }}</p>
      <p v-if="attempt.status === 'expired'" class="mt-2 text-sm">{{ msg('PaymentHelp') }}</p>
      <p v-if="attempt.status === 'review'" class="mt-2 text-sm">{{ msg('PaymentHelp') }}</p>
      <p v-if="['failed','cancelled'].includes(attempt.status)" class="mt-2 text-sm">{{ msg('PaymentHelp') }}</p>
      <p v-if="error"  role="alert" class="mt-2 text-sm text-red-800">{{ error }}</p>
      <div v-if="attempt.method === 'test_payment' && attempt.status === 'pending'" class="mt-3">
        <p class="text-sm">{{ msg('DemoNotice') }}</p>
        <button type="button" class="mt-3 w-full bg-resort-forest px-4 py-3 font-semibold disabled:opacity-50" :disabled="loading" @click="confirmDemo">
          {{ loading ? msg('DemoBusy') : msg('DemoSubmit') }} · USD {{ receipt.total_amount }}
        </button>
      </div>
      <button type="button" :disabled="loading"  class="mt-3 text-sm font-semibold underline disabled:opacity-50" @click="refresh">{{ loading ? msg('CheckingPayment') : msg('RefreshPaymentStatus') }}</button>
    </template>
  </section>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .payment-success-mark {
    animation: payment-mark-in 280ms ease-out both;
  }

  .payment-success-check {
    stroke-dasharray: 1;
    animation: payment-check-in 360ms ease-out 120ms both;
  }
}

@keyframes payment-mark-in {
  from { opacity: 0; transform: scale(0.8); }
  to { opacity: 1; transform: scale(1); }
}

@keyframes payment-check-in {
  from { stroke-dashoffset: 1; }
  to { stroke-dashoffset: 0; }
}
</style>
