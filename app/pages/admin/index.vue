<!-- app/pages/admin/index.vue -->
<script setup lang="ts">
import type { Booking } from '~/types/booking'
import type { CustomerOrderRecord } from '~/composables/useApi'

definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Dashboard Overview',
})

useHead({
  title: 'Dashboard Overview | Samlot Diamond Admin',
})

interface DashboardStatsResponse {
  occupancy_rate?: number
  today_checkins?: number
  active_bookings?: number
  monthly_revenue?: number
  total_bookings?: number
  pending_bookings?: number
  checked_in?: number
  total_revenue?: number
  total_rooms?: number
  unread_inquiries?: number
  rooms_status?: {
    available: number
    occupied: number
    cleaning: number
    maintenance: number
  }
  recent_bookings?: Array<{
    id: number
    booking_code: string
    guest_name: string
    room_name: string
    check_in: string
    check_out: string
    total_amount: number
    status: 'pending' | 'confirmed' | 'checked_in' | 'checked_out' | 'cancelled'
  }>
}

const { useApiFetch, getBookings, getCartOrders } = useApi()

const { data: rawStats, pending, error, refresh } = await useApiFetch<DashboardStatsResponse>(
  '/reports/stats/',
  {
    default: () => ({}),
  }
)

const { data: recentBookingRows, refresh: refreshBookings } = await useAsyncData<Booking[]>(
  'admin-dashboard-recent-bookings',
  async () => {
    try {
      const list = await getBookings()
      return Array.isArray(list) ? list.slice(0, 8) : []
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const { data: recentOrders, refresh: refreshOrders } = await useAsyncData<CustomerOrderRecord[]>(
  'admin-dashboard-recent-orders',
  async () => {
    try {
      const list = await getCartOrders()
      return Array.isArray(list) ? list.slice(0, 8) : []
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const summary = computed(() => {
  const s = rawStats.value || {}
  const activeBookings = s.active_bookings ?? s.total_bookings ?? 0
  const todayCheckins = s.today_checkins ?? s.checked_in ?? 0
  const monthlyRevenue = s.monthly_revenue ?? s.total_revenue ?? 0
  const roomsStatus = s.rooms_status ?? {
    available: s.total_rooms ?? 0,
    occupied: todayCheckins,
    cleaning: 0,
    maintenance: 0,
  }
  const recentBookings =
    s.recent_bookings && s.recent_bookings.length
      ? s.recent_bookings
      : recentBookingRows.value.map((b) => ({
          id: b.id,
          booking_code: b.booking_code,
          guest_name: b.guest_name || `${b.first_name || ''} ${b.last_name || ''}`.trim() || 'Guest',
          room_name: b.accommodation_name || b.room_name || b.accommodation_type_name || '-',
          check_in: b.check_in,
          check_out: b.check_out,
          total_amount: Number(b.total_amount || 0),
          status: b.status,
        }))

  return {
    occupancy_rate: s.occupancy_rate ?? 0,
    today_checkins: todayCheckins,
    active_bookings: activeBookings,
    monthly_revenue: monthlyRevenue,
    rooms_status: roomsStatus,
    recent_bookings: recentBookings,
  }
})

const getOrderCustomerName = (order: CustomerOrderRecord) =>
  order.name || order.guest_name || 'Guest Customer'

const getOrderContact = (order: CustomerOrderRecord) =>
  order.phone || order.email || '-'

const getOrderItemsSummary = (order: CustomerOrderRecord) => {
  if (Array.isArray(order.items) && order.items.length > 0) {
    return order.items
      .map((i) => `${i.name} (x${i.quantity || 1})`)
      .join(', ')
  }
  return order.message || order.inquiry || 'Dining / Orchard Order'
}

const getOrderTotal = (order: CustomerOrderRecord) => {
  if (order.total_amount !== undefined && order.total_amount !== null) {
    return Number(order.total_amount) || 0
  }
  if (Array.isArray(order.items)) {
    return order.items.reduce(
      (sum, i) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 1),
      0
    )
  }
  return 0
}

const handleRefreshAll = async () => {
  await Promise.all([refresh(), refreshBookings(), refreshOrders()])
}

const statusBadge = (status: string) => {
  const styles: Record<string, string> = {
    pending: 'bg-amber-100 text-amber-800',
    new: 'bg-amber-100 text-amber-800',
    confirmed: 'bg-sky-100 text-sky-800',
    replied: 'bg-sky-100 text-sky-800',
    checked_in: 'bg-emerald-900/10 text-[#17362D]',
    resolved: 'bg-emerald-900/10 text-[#17362D]',
    checked_out: 'bg-neutral-100 text-neutral-700',
    cancelled: 'bg-red-100 text-red-700',
  }
  return styles[status] || 'bg-neutral-100 text-neutral-700'
}
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] px-4 py-8 sm:px-6 lg:px-8 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-7xl space-y-6">
      <!-- Header Banner -->
      <header class="flex flex-col gap-4 rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-xs sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div>
          <div class="mb-1.5 flex items-center gap-2.5">
            <span class="h-px w-7 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.28em] text-[#9E7C38]">
              Samlot Diamond Resort Admin
            </p>
          </div>
          <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
            Dashboard Overview
          </h2>
          <p class="mt-1 text-xs text-neutral-500">
            Live operational summary for rooms, check-ins, bookings, customer orders, and revenue.
          </p>
        </div>

        <div class="flex flex-wrap items-center gap-3">
          <button
            type="button"
            @click="handleRefreshAll"
            class="cursor-pointer rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:border-[#17362D] hover:bg-white"
          >
            Refresh
          </button>
          <NuxtLink
            to="/admin/bookings"
            class="rounded-full bg-[#17362D] px-5 py-2.5 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] shadow-sm transition hover:bg-[#1f473b]"
          >
            + Manage Bookings
          </NuxtLink>
        </div>
      </header>

      <!-- Error Banner -->
      <div
        v-if="error"
        class="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
      >
        Unable to load dashboard summary. Verify your API endpoint <code class="font-mono text-xs">/reports/stats/</code> is running.
      </div>

      <!-- KPI Cards -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Occupancy Rate
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
            {{ pending ? '...' : `${summary.occupancy_rate}%` }}
          </p>
        </div>

        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Today's Check-ins
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
            {{ pending ? '...' : summary.today_checkins }}
          </p>
        </div>

        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Active Bookings
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#17362D]">
            {{ pending ? '...' : summary.active_bookings }}
          </p>
        </div>

        <div class="rounded-3xl border border-[#17362D]/10 bg-white p-6 shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.2em] text-neutral-500">
            Monthly Revenue
          </p>
          <p class="mt-2 font-['Cinzel'] text-3xl font-semibold text-[#C8A45D]">
            {{ pending ? '...' : `$${Number(summary.monthly_revenue).toLocaleString()}` }}
          </p>
        </div>
      </div>

      <!-- Room Status Breakdown -->
      <div class="grid grid-cols-2 gap-4 md:grid-cols-4">
        <div class="rounded-2xl border border-[#17362D]/15 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-[#17362D]">Available</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
            {{ summary.rooms_status.available }}
          </p>
        </div>
        <div class="rounded-2xl border border-[#17362D]/15 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-[#9E7C38]">Occupied</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
            {{ summary.rooms_status.occupied }}
          </p>
        </div>
        <div class="rounded-2xl border border-[#17362D]/15 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-neutral-600">Cleaning</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
            {{ summary.rooms_status.cleaning }}
          </p>
        </div>
        <div class="rounded-2xl border border-[#17362D]/15 bg-white p-4 shadow-xs">
          <p class="text-[11px] font-semibold uppercase tracking-wider text-red-700">Maintenance</p>
          <p class="mt-1 font-['Cinzel'] text-2xl font-semibold text-[#17362D]">
            {{ summary.rooms_status.maintenance }}
          </p>
        </div>
      </div>

      <!-- Recent Bookings Table -->
      <div class="overflow-hidden rounded-[2rem] border border-[#17362D]/10 bg-white shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
        <div class="flex items-center justify-between border-b border-neutral-100 px-6 py-5">
          <div>
            <p class="font-['Cinzel'] text-[10px] uppercase tracking-[0.25em] text-[#9E7C38]">
              Reservations
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
              Recent Bookings
            </h3>
          </div>
          <NuxtLink
            to="/admin/bookings"
            class="text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:text-[#C8A45D]"
          >
            View all →
          </NuxtLink>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-neutral-200/80 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th class="px-6 py-3.5">Code</th>
                <th class="px-6 py-3.5">Guest</th>
                <th class="px-6 py-3.5">Room / Villa</th>
                <th class="px-6 py-3.5">Dates</th>
                <th class="px-6 py-3.5">Total</th>
                <th class="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100">
              <tr v-if="!summary.recent_bookings.length">
                <td colspan="6" class="px-6 py-10 text-center text-sm text-neutral-400">
                  No recent bookings found.
                </td>
              </tr>
              <tr
                v-for="b in summary.recent_bookings"
                :key="b.id"
                class="transition hover:bg-[#FAF9F6]/70"
              >
                <td class="px-6 py-3.5 font-mono text-xs font-semibold text-[#17362D]">
                  {{ b.booking_code }}
                </td>
                <td class="px-6 py-3.5 font-medium text-neutral-900">
                  {{ b.guest_name }}
                </td>
                <td class="px-6 py-3.5 text-neutral-600">
                  {{ b.room_name }}
                </td>
                <td class="px-6 py-3.5 text-neutral-600">
                  {{ b.check_in }} → {{ b.check_out }}
                </td>
                <td class="px-6 py-3.5 font-semibold text-[#C8A45D]">
                  ${{ Number(b.total_amount).toLocaleString() }}
                </td>
                <td class="px-6 py-3.5">
                  <span :class="['inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize', statusBadge(b.status)]">
                    {{ b.status.replace('_', ' ') }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Customer Orders Table -->
      <div class="overflow-hidden rounded-[2rem] border border-[#17362D]/10 bg-white shadow-[0_10px_30px_-15px_rgba(23,54,45,0.10)]">
        <div class="flex items-center justify-between border-b border-neutral-100 px-6 py-5">
          <div>
            <p class="font-['Cinzel'] text-[10px] uppercase tracking-[0.25em] text-[#9E7C38]">
              Dining &amp; Orchard Orders
            </p>
            <h3 class="mt-0.5 font-['Cinzel'] text-lg font-medium text-[#17362D]">
              Customer Order Information
            </h3>
          </div>
          <NuxtLink
            to="/admin/contacts"
            class="text-xs font-semibold uppercase tracking-wider text-[#17362D] transition hover:text-[#C8A45D]"
          >
            View inquiries →
          </NuxtLink>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left text-sm">
            <thead class="border-b border-neutral-200/80 bg-[#FAF9F6] text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              <tr>
                <th class="px-6 py-3.5">Customer</th>
                <th class="px-6 py-3.5">Contact</th>
                <th class="px-6 py-3.5">Order Details</th>
                <th class="px-6 py-3.5">Total</th>
                <th class="px-6 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-neutral-100">
              <tr v-if="!recentOrders.length">
                <td colspan="5" class="px-6 py-10 text-center text-sm text-neutral-400">
                  No customer orders found.
                </td>
              </tr>
              <tr
                v-for="order in recentOrders"
                :key="order.id"
                class="transition hover:bg-[#FAF9F6]/70"
              >
                <td class="px-6 py-3.5 font-medium text-neutral-900">
                  {{ getOrderCustomerName(order) }}
                </td>
                <td class="px-6 py-3.5 text-xs text-neutral-600">
                  {{ getOrderContact(order) }}
                </td>
                <td class="px-6 py-3.5 max-w-md text-xs text-neutral-600">
                  <p class="line-clamp-2">{{ getOrderItemsSummary(order) }}</p>
                </td>
                <td class="px-6 py-3.5 font-semibold text-[#C8A45D]">
                  ${{ getOrderTotal(order).toFixed(2) }}
                </td>
                <td class="px-6 py-3.5">
                  <span :class="['inline-block rounded-full px-3 py-1 text-xs font-semibold capitalize', statusBadge(String(order.status || 'new'))]">
                    {{ String(order.status || 'new').replace('_', ' ') }}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </div>
</template>