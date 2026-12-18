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
    <h2 class="font-semibold">Payment for {{ receipt.booking_code }}</h2>
    <p class="mt-2 text-sm">Total USD {{ receipt.total_amount }} &middot; {{ attempt.status.replaceAll('_', ' ') }}</p>
    <p v-if="attempt.status === 'pending'" class="mt-2 text-sm">Payment window ends {{ new Date(attempt.expires_at).toLocaleString('en-GB', { timeZone: 'Asia/Phnom_Penh' }) }} Cambodia time.</p>
    <svg v-if="qr" :viewBox="`0 0 ${qr.size} ${qr.size}`" class="mx-auto mt-4 w-52 bg-white" role="img" aria-label="Bakong payment QR code" shape-rendering="crispEdges"><path :d="path" fill="#111" /></svg>
    <p v-if="attempt.method === 'bank_transfer' && attempt.status === 'pending'" class="mt-2 text-sm">Contact the resort for transfer instructions and provide your checkout reference for confirmation.</p>
    <p v-if="attempt.status === 'expired'" class="mt-2 text-sm">The payment window ended. If you already paid, refresh the status and keep your receipt for staff review.</p>
    <p v-if="attempt.status === 'review'" class="mt-2 text-sm">A payment needs staff review. Keep your transaction receipt.</p>
    <p v-if="error" role="alert" class="mt-2 text-sm text-red-800">{{ error }}</p>
    <button type="button" :disabled="loading" class="mt-3 text-sm font-semibold underline disabled:opacity-50" @click="refresh">{{ loading ? 'Checking payment...' : 'Refresh payment status' }}</button>
  </section>
</template>
