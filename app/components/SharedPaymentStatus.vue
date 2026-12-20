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
</script>

<template>
  <section v-if="attempt" class="mx-auto mt-5 max-w-xl rounded-2xl border border-[#17362D]/15 bg-white p-5 text-[#17362D]">
    <div v-if="attempt.status === 'paid'" class="flex items-center gap-4" role="status">
      <span class="payment-success-mark grid size-12 shrink-0 place-items-center rounded-full bg-[#17362D] text-white" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" class="size-6">
          <path class="payment-success-check" d="m5 12 4 4L19 6" pathLength="1" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
        </svg>
      </span>
      <div>
        <h2 class="font-semibold">Payment confirmed</h2>
        <p class="mt-0.5 text-sm text-[#486359]">{{ receipt.total_amount }} USD paid.</p>
      </div>
    </div>
    <template v-else>
      <h2 class="font-semibold">Payment for {{ receipt.booking_code }}</h2>
      <p class="mt-2 text-sm">Total USD {{ receipt.total_amount }} &middot; {{ attempt.status.replaceAll('_', ' ') }}</p>
      <p v-if="attempt.status === 'pending'" class="mt-2 text-sm">Payment window ends {{ new Date(attempt.expires_at).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' }) }} Cambodia time.</p>
      <svg v-if="qr" :viewBox="`0 0 ${qr.size} ${qr.size}`" class="mx-auto mt-4 w-52 bg-white" role="img" aria-label="Bakong payment QR code" shape-rendering="crispEdges"><path :d="path" fill="#111" /></svg>
      <p v-if="attempt.method === 'bank_transfer' && attempt.status === 'pending'" class="mt-2 text-sm">Contact the resort for transfer instructions and provide your checkout reference for confirmation.</p>
      <p v-if="attempt.status === 'expired'" class="mt-2 text-sm">The payment window ended. If you already paid, refresh the status and keep your receipt for staff review.</p>
      <p v-if="attempt.status === 'review'" class="mt-2 text-sm">A payment needs staff review. Keep your transaction receipt.</p>
      <p v-if="error" role="alert" class="mt-2 text-sm text-red-800">{{ error }}</p>
      <button type="button" :disabled="loading" class="mt-3 text-sm font-semibold underline disabled:opacity-50" @click="refresh">{{ loading ? 'Checking payment...' : 'Refresh payment status' }}</button>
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
