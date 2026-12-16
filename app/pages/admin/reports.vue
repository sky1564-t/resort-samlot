<script setup lang="ts">
definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Reports & Analytics' })

interface CurrencyTotal { currency: string; total: string }
interface PerformanceReport {
  total_bookings: number
  pending_bookings: number
  checked_in: number
  booked_value: string
  finance: null | {
    net_collected: (CurrencyTotal & { accommodation: string; dining: string })[]
    legacy_paid: CurrencyTotal[]
    late_under_review: CurrencyTotal[]
  }
}

const { client } = useApi()
const dates = reactive({ start: '', end: '' })
const applied = ref({ ...dates })
const dateError = ref('')
const { data: report, pending, error, refresh } = await useAsyncData('admin-performance-report', () =>
  client<PerformanceReport>('/reports/performance/', {
    query: { start: applied.value.start || undefined, end: applied.value.end || undefined },
  }),
)
const money = (amount: string, currency = 'USD') => new Intl.NumberFormat('en-US', {
  style: 'currency', currency,
}).format(Number(amount))
const period = computed(() => {
  const { start, end } = applied.value
  if (start && end) return `${start} to ${end}`
  if (start) return `From ${start}`
  if (end) return `Through ${end}`
  return 'All time'
})

function applyPeriod() {
  dateError.value = ''
  if (dates.start && dates.end && dates.end < dates.start) {
    dateError.value = 'End date must be on or after start date.'
    return
  }
  applied.value = { ...dates }
  void refresh()
}

function resetPeriod() {
  dates.start = ''
  dates.end = ''
  applyPeriod()
}
</script>

<template>
  <div class="space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Resort performance</h1>
      <button type="button" :disabled="pending" class="rounded-lg border border-[#17362D]/20 bg-white px-4 py-2 text-sm font-semibold disabled:opacity-50" @click="refresh()">{{ pending ? 'Refreshing...' : 'Refresh' }}</button>
    </header>

    <form aria-label="Report date range" class="flex flex-wrap items-end gap-3 rounded-xl border border-[#17362D]/10 bg-[#F7F5EE] p-4 text-sm" @submit.prevent="applyPeriod">
      <label>From<input v-model="dates.start" type="date" :max="dates.end || undefined" class="mt-1 block rounded-lg border border-[#17362D]/20 bg-white px-3 py-2"></label>
      <label>Through<input v-model="dates.end" type="date" :min="dates.start || undefined" class="mt-1 block rounded-lg border border-[#17362D]/20 bg-white px-3 py-2"></label>
      <button type="submit" :disabled="pending" class="rounded-lg bg-[#17362D] px-4 py-2.5 font-semibold text-white disabled:opacity-50">Apply dates</button>
      <button v-if="dates.start || dates.end || applied.start || applied.end" type="button" :disabled="pending" class="px-2 py-2.5 underline" @click="resetPeriod">Clear</button>
      <p v-if="dateError" role="alert" class="w-full text-red-800">{{ dateError }}</p>
      <p class="w-full text-xs text-[#17362D]/75">{{ period }} &middot; Cambodia time</p>
    </form>

    <p v-if="error" role="alert" class="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">The report could not be loaded. <button type="button" class="font-semibold underline" @click="refresh()">Retry</button></p>
    <div v-else-if="pending" role="status" class="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <span class="sr-only">Loading report</span>
      <div v-for="item in 4" :key="item" aria-hidden="true" class="h-24 rounded-xl bg-[#EBE7DB] motion-safe:animate-pulse" />
    </div>
    <template v-else-if="report">
      <section aria-labelledby="booking-report">
        <h2 id="booking-report" class="mb-1 font-semibold">Reservations</h2>
        <p class="mb-3 text-sm text-[#17362D]/75">Counts are based on when the booking was created and reflect its current status.</p>
        <dl class="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div class="rounded-xl border border-[#17362D]/10 bg-white p-4"><dt class="text-sm">Bookings</dt><dd class="mt-1 text-2xl font-semibold tabular-nums">{{ report.total_bookings }}</dd></div>
          <div class="rounded-xl border border-[#17362D]/10 bg-white p-4"><dt class="text-sm">Pending</dt><dd class="mt-1 text-2xl font-semibold tabular-nums">{{ report.pending_bookings }}</dd></div>
          <div class="rounded-xl border border-[#17362D]/10 bg-white p-4"><dt class="text-sm">Checked in</dt><dd class="mt-1 text-2xl font-semibold tabular-nums">{{ report.checked_in }}</dd></div>
          <div class="rounded-xl border border-[#17362D]/10 bg-white p-4"><dt class="text-sm">Booked value</dt><dd class="mt-1 text-2xl font-semibold tabular-nums">{{ money(report.booked_value) }}</dd><dd class="mt-1 text-xs text-[#17362D]/75">Includes unpaid stays. Excludes cancelled stays.</dd></div>
        </dl>
      </section>

      <section v-if="report.finance" aria-labelledby="financial-report" class="space-y-4 rounded-xl border border-[#17362D]/10 bg-white p-4 sm:p-5">
        <header class="flex flex-wrap items-start justify-between gap-2">
          <div><h2 id="financial-report" class="font-semibold">Net collected payments</h2><p class="mt-1 text-sm text-[#17362D]/75">Verified shared checkout captures less refunds, based on when each transaction was recorded.</p></div>
          <NuxtLink to="/admin/settlement" class="text-sm font-semibold underline underline-offset-4">Checkout reconciliation</NuxtLink>
        </header>
        <p v-if="!report.finance.net_collected.length" class="rounded-lg bg-[#F7F5EE] p-3 text-sm">No verified shared payments or refunds in this period.</p>
        <div v-else class="overflow-x-auto">
          <table class="w-full min-w-[440px] text-left text-sm">
            <thead class="border-y border-[#17362D]/10 bg-[#F7F5EE]"><tr><th scope="col" class="p-3">Currency</th><th scope="col" class="p-3 text-right">Accommodation</th><th scope="col" class="p-3 text-right">Dining</th><th scope="col" class="p-3 text-right">Net total</th></tr></thead>
            <tbody class="divide-y divide-[#17362D]/10"><tr v-for="row in report.finance.net_collected" :key="row.currency"><th scope="row" class="p-3">{{ row.currency }}</th><td class="p-3 text-right tabular-nums">{{ money(row.accommodation, row.currency) }}</td><td class="p-3 text-right tabular-nums">{{ money(row.dining, row.currency) }}</td><td class="p-3 text-right font-semibold tabular-nums">{{ money(row.total, row.currency) }}</td></tr></tbody>
          </table>
        </div>
        <div class="grid gap-4 border-t border-[#17362D]/10 pt-4 sm:grid-cols-2">
          <div><h3 class="text-sm font-semibold">Legacy paid records</h3><p class="my-1 text-xs text-[#17362D]/75">Grouped by record creation date and shown separately from the shared ledger.</p><p v-if="!report.finance.legacy_paid.length" class="text-sm">No legacy paid records.</p><p v-for="row in report.finance.legacy_paid" :key="row.currency" class="text-sm">{{ row.currency }} {{ money(row.total, row.currency) }}</p></div>
          <div><h3 class="text-sm font-semibold">Late receipts under review</h3><p class="my-1 text-xs text-[#17362D]/75">Excluded from net collected payments.</p><p v-if="!report.finance.late_under_review.length" class="text-sm">No outstanding late receipts in this period.</p><p v-for="row in report.finance.late_under_review" :key="row.currency" class="text-sm">{{ row.currency }} {{ money(row.total, row.currency) }}</p></div>
        </div>
      </section>
    </template>
  </div>
</template>
