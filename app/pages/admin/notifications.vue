<!-- app/pages/admin/notifications/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Notifications',
})

interface NotificationItem {
  id: number
  title: string
  message: string
  is_read: boolean
  created_at: string
}

const { client } = useApi()

const { data: notifications, pending, refresh } = await useAsyncData<NotificationItem[]>(
  'admin-notifications',
  async () => {
    try {
      const res: any = await client('/notifications/')
      return Array.isArray(res) ? res : (res?.results || [])
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const markAsRead = async (item: NotificationItem) => {
  if (item.is_read) return
  try {
    await client(`/notifications/${item.id}/`, {
      method: 'PATCH',
      body: { is_read: true },
    })
    await refresh()
  } catch {
    // Ignore if read-only
  }
}
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Notifications</h2>
        <p class="text-sm text-slate-500">System alerts, new bookings, and payment updates.</p>
      </div>
      <button
        type="button"
        @click="refresh()"
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
      >
        Refresh
      </button>
    </div>

    <div v-if="pending" class="rounded-xl bg-white p-8 text-center text-slate-400">
      Loading notifications...
    </div>

    <div v-else-if="!notifications.length" class="rounded-xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
      No notifications yet.
    </div>

    <div v-else class="space-y-3">
      <div
        v-for="item in notifications"
        :key="item.id"
        @click="markAsRead(item)"
        :class="[
          'rounded-2xl border p-5 transition cursor-pointer',
          item.is_read ? 'border-slate-200 bg-white' : 'border-amber-300 bg-amber-50/40'
        ]"
      >
        <div class="flex items-center justify-between gap-4">
          <h3 class="font-semibold text-slate-900">{{ item.title }}</h3>
          <span class="text-xs text-slate-400">{{ item.created_at }}</span>
        </div>
        <p class="mt-2 text-sm text-slate-600">{{ item.message }}</p>
      </div>
    </div>
  </div>
</template>