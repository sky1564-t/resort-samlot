<script setup lang="ts">
import type { PaginatedResponse } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Checkout reconciliation' })
interface Attempt {
  reference: string
  method: string
  merchant: string
  amount: string
  currency: string
  status: string
  late_receipts: string[]
}
interface Total { attempt__currency: string; kind: string; total: string; accommodation: string; dining: string }
interface Ledger extends PaginatedResponse<Attempt> {
  financial_totals: Total[]
  net_revenue: { currency: string; accommodation: string; dining: string }[]
  legacy_paid: { currency: string; total: string }[]
  can_reconcile: boolean
  can_refund: boolean
}
const { getStaffSettlement, reconcileStaffPayment } = useApi()
const route = useRoute()
const linkedReference = computed(() => typeof route.query.reference === 'string' ? route.query.reference : '')
const reference = ref(linkedReference.value)
const page = ref(1)
const data = ref<Ledger>()
const busy = ref(false)
const notice = ref('')
const selected = ref<Attempt>()
const form = reactive({ action: '', transaction_id: '', receipt_id: '', merchant: '', amount: '', currency: '', accommodation: '0.00', dining: '0.00' })
const money = (value: string | number, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(value))

async function load() {
  if (busy.value) return
  busy.value = true
  notice.value = ''
  try {
    data.value = await getStaffSettlement<Ledger>({ page: page.value, reference: reference.value })
  } catch (cause) {
    notice.value = (cause as { data?: { detail?: string } }).data?.detail || 'Could not load checkout payments.'
  } finally { busy.value = false }
}

// enter evidence from a verified transfer or an externally executed return.
function choose(row: Attempt, action: string) {
  selected.value = row
  Object.assign(form, { action, transaction_id: '', receipt_id: '', merchant: '', amount: '', currency: row.currency, accommodation: '0.00', dining: '0.00' })
}

async function submit() {
  if (busy.value || !selected.value) return
  busy.value = true
  notice.value = ''
  try {
    await reconcileStaffPayment({ ...form, reference: selected.value.reference })
    selected.value = undefined
  } catch (cause) {
    const details = (cause as { data?: { detail?: string } }).data
    notice.value = details?.detail || 'Check the payment evidence and try again.'
    return
  } finally { busy.value = false }
  await load()
}

watch(linkedReference, value => { reference.value = value; page.value = 1; void load() })
onMounted(load)
</script>

<template>
  <div class="space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-3"><h1 class="font-['Cinzel'] text-3xl">Checkout reconciliation</h1><NuxtLink to="/admin/payments" class="underline">Legacy payments</NuxtLink></header>
    <p v-if="notice" role="alert" class="rounded-lg bg-white p-3 text-sm text-red-800">{{ notice }}</p>
    <section v-if="data" class="rounded-2xl bg-white p-5">
      <h2 class="font-semibold">Shared checkout totals by currency</h2>
      <p v-if="!data.financial_totals.length" class="mt-2 text-sm">No verified financial events.</p>
      <ul class="mt-2 space-y-2 text-sm">
        <li v-for="total in data.financial_totals" :key="total.attempt__currency + total.kind">
          <strong class="capitalize">{{ total.kind.replaceAll('_', ' ') }}</strong> {{ money(total.total, total.attempt__currency) }} &middot;
          Accommodation {{ money(total.accommodation, total.attempt__currency) }} &middot; Dining {{ money(total.dining, total.attempt__currency) }}
        </li>
      </ul>
      <p class="mt-3 text-sm">Net revenue is captures less refunds. Late receipts and their returns are held outside revenue.</p>
      <p v-for="net in data.net_revenue" :key="net.currency" class="mt-2 text-sm font-semibold">
        Net accommodation {{ money(net.accommodation, net.currency) }} &middot; Net dining {{ money(net.dining, net.currency) }}
      </p>
      <p v-for="legacy in data.legacy_paid" :key="legacy.currency" class="mt-2 text-sm">Legacy paid records {{ money(legacy.total, legacy.currency) }}</p>
    </section>
    <form class="flex flex-wrap items-end gap-3" @submit.prevent="page = 1; load()">
      <label class="text-sm">Checkout reference<input v-model.trim="reference" type="search" class="mt-1 block rounded-lg border p-2"></label>
      <button type="submit" :disabled="busy" class="rounded-full bg-[#17362D] px-4 py-2 text-white">Search</button>
    </form>
    <form v-if="selected" class="grid gap-3 rounded-2xl bg-white p-5 sm:grid-cols-2" @submit.prevent="submit">
      <h2 class="font-semibold sm:col-span-2">{{ selected.reference }} &middot; {{ form.action.replaceAll('_', ' ') }}</h2>
      <label v-if="form.action !== 'verify_provider'" class="text-sm">Verified transaction reference<input v-model.trim="form.transaction_id" required maxlength="160" class="mt-1 block w-full rounded-lg border p-2"></label>
      <template v-if="form.action === 'confirm_transfer'">
        <label class="text-sm">Receiving merchant (expected {{ selected.merchant }})<input v-model.trim="form.merchant" required class="mt-1 block w-full rounded-lg border p-2"></label>
        <label class="text-sm">Verified amount<input v-model="form.amount" type="number" min="0.01" step="0.01" required class="mt-1 block w-full rounded-lg border p-2"></label>
        <label class="text-sm">Currency<input v-model.trim="form.currency" required maxlength="3" class="mt-1 block w-full rounded-lg border p-2"></label>
      </template>
      <template v-else-if="form.action === 'refund'">
        <label class="text-sm">Accommodation refunded<input v-model="form.accommodation" type="number" min="0" step="0.01" required class="mt-1 block w-full rounded-lg border p-2"></label>
        <label class="text-sm">Dining refunded<input v-model="form.dining" type="number" min="0" step="0.01" required class="mt-1 block w-full rounded-lg border p-2"></label>
      </template>
      <label v-else-if="form.action === 'return_late'" class="text-sm">Original late receipt<select v-model="form.receipt_id" required class="mt-1 block w-full rounded-lg border p-2"><option value="">Select receipt</option><option v-for="id in selected.late_receipts" :key="id">{{ id }}</option></select></label>
      <div class="flex gap-4 sm:col-span-2"><button :disabled="busy" class="rounded-full bg-[#17362D] px-4 py-2 text-white">{{ form.action === 'verify_provider' ? 'Check provider' : 'Record verified evidence' }}</button><button type="button" class="underline" @click="selected = undefined">Cancel</button></div>
    </form>
    <p v-if="data && !data.results.length" class="rounded-xl bg-white p-4 text-sm">No matching checkout attempts.</p>
    <ul v-else-if="data" class="divide-y rounded-2xl bg-white">
      <li v-for="row in data.results" :key="row.reference" class="flex flex-wrap items-center justify-between gap-3 p-4">
        <div><strong>{{ row.reference }}</strong><p class="text-sm">{{ money(row.amount, row.currency) }} &middot; {{ row.method.replaceAll('_', ' ') }} &middot; {{ row.status.replaceAll('_', ' ') }}</p></div>
        <div v-if="data.can_reconcile" class="flex flex-wrap gap-3 text-sm">
          <button v-if="row.method === 'bank_transfer' && ['pending', 'expired', 'review'].includes(row.status)" type="button" class="underline" @click="choose(row, 'confirm_transfer')">Record transfer</button>
          <button v-if="row.method === 'bakong_khqr' && ['pending', 'expired', 'review'].includes(row.status)" type="button" class="underline" @click="choose(row, 'verify_provider')">Verify Bakong</button>
          <button v-if="data.can_refund && ['paid', 'partially_refunded'].includes(row.status)" type="button" class="underline" @click="choose(row, 'refund')">Record refund</button>
          <button v-if="data.can_refund && row.late_receipts.length" type="button" class="underline" @click="choose(row, 'return_late')">Record late return</button>
        </div>
      </li>
    </ul>
    <nav v-if="data?.next || data?.previous" class="flex justify-end gap-4 text-sm" aria-label="Payment pages">
      <button :disabled="busy || !data?.previous" type="button" @click="page--; load()">Previous</button><span>Page {{ page }}</span><button :disabled="busy || !data?.next" type="button" @click="page++; load()">Next</button>
    </nav>
  </div>
</template>
