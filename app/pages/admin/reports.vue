<!-- app/pages/admin/reports/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Reports & Analytics',
})

const { useApiFetch } = useApi()

const { data: stats, pending, refresh } = await useApiFetch<Record<string, any>>(
  '/reports/stats/',
  { default: () => ({}) }
)
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Resort Performance Reports</h2>
        <p class="text-sm text-slate-500">Live operational and revenue metrics.</p>
      </div>
      <button
        type="button"
        @click="refresh()"
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
      >
        Refresh
      </button>
    </div>

    <div v-if="pending" class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div v-for="n in 4" :key="n" class="h-28 animate-pulse rounded-xl bg-slate-200" />
    </div>

    <div v-else class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-xs font-medium uppercase tracking-wider text-slate-500">Total Bookings</p>
        <p class="mt-2 text-3xl font-bold text-[#1D3527]">{{ stats.total_bookings ?? stats.active_bookings ?? 0 }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-xs font-medium uppercase tracking-wider text-slate-500">Pending Bookings</p>
        <p class="mt-2 text-3xl font-bold text-amber-600">{{ stats.pending_bookings ?? 0 }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-xs font-medium uppercase tracking-wider text-slate-500">Checked In</p>
        <p class="mt-2 text-3xl font-bold text-emerald-700">{{ stats.checked_in ?? stats.today_checkins ?? 0 }}</p>
      </div>
      <div class="rounded-xl border border-slate-200 bg-white p-5">
        <p class="text-xs font-medium uppercase tracking-wider text-slate-500">Total Revenue</p>
        <p class="mt-2 text-3xl font-bold text-[#1D3527]">
          ${{ Number(stats.total_revenue ?? stats.monthly_revenue ?? 0).toLocaleString() }}
        </p>
      </div>
    </div>
  </div>
</template>