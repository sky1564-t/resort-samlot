<script setup lang="ts">
import type { StaffNotification } from '~/composables/useNotifications'
import { alertDay, alertTime, categoryStyle } from '~/utils/notificationPresentation'

const route = useRoute()
const { unread, total, list, read } = useNotifications()
const recent = ref<StaffNotification[]>([])
const panel = ref<HTMLDetailsElement>()
const button = ref<HTMLElement>()
const error = ref('')
const loading = ref(false)
let timer: ReturnType<typeof setInterval>
let disposed = false

// poll recent alerts only while the admin tab is visible.
async function refresh() {
  if (loading.value) return
  loading.value = true
  try {
    const result = await list({ page_size: 5 })
    if (!disposed) { recent.value = result.results; error.value = '' }
  } catch {
    if (!disposed) error.value = 'Notifications could not be refreshed.'
  } finally { loading.value = false }
}

async function openAlert(item: StaffNotification) {
  try {
    if (!item.is_read) await read(item.id)
    if (panel.value) panel.value.open = false
    void refresh()
    await navigateTo(item.link || '/admin/notifications')
  } catch {
    error.value = 'Could not mark this alert as read.'
  }
}

watch(() => route.fullPath, () => { if (panel.value) panel.value.open = false })
onMounted(() => {
  void refresh()
  timer = setInterval(() => { if (!document.hidden) void refresh() }, 20000)
})
onBeforeUnmount(() => { disposed = true; clearInterval(timer); unread.value = null; total.value = null })
</script>

<template>
  <details ref="panel" class="relative shrink-0 text-[#17362D]" @toggle="panel?.open && refresh()" @keydown.esc.stop="panel?.removeAttribute('open'); button?.focus()">
    <summary ref="button" :aria-label="`Notifications${unread ? ', ' + unread + ' unread' : ''}`" class="relative grid size-10 cursor-pointer list-none place-items-center rounded-full border border-[#17362D]/20 bg-white [&::-webkit-details-marker]:hidden">
      <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 8h18c0-1-3-2-3-8m-8 11a2 2 0 0 0 4 0"/></svg>
      <span v-if="unread" aria-hidden="true" class="absolute -right-1 -top-1 min-w-5 rounded-full bg-[#D4AF37] px-1 text-center text-xs font-bold">{{ unread > 99 ? '99+' : unread }}</span>
    </summary>
    <section class="fixed inset-x-3 top-16 z-50 rounded-xl border border-[#17362D]/15 bg-white p-3 shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96" aria-label="Recent notifications">
      <div class="flex items-center justify-between gap-3 border-b border-[#17362D]/10 pb-2 text-sm">
        <strong>Recent notifications</strong><NuxtLink to="/admin/notifications" class="underline">View inbox</NuxtLink>
      </div>
      <p v-if="error" role="alert" class="py-2 text-xs text-red-800">{{ error }} <button type="button" class="underline" @click="refresh">Retry</button></p>
      <p v-if="!recent.length && !error" class="py-3 text-sm">{{ loading ? 'Loading...' : 'No notifications yet.' }}</p>
      <ul v-if="recent.length" class="max-h-[50dvh] divide-y divide-[#17362D]/10 overflow-auto">
        <li v-for="item in recent" :key="item.id">
          <button type="button" class="flex w-full items-start gap-3 rounded-lg p-3 text-left hover:bg-[#F7F5EE] focus-visible:outline-[#9e782b]" :class="{ 'bg-[#F7F5EE]': !item.is_read }" @click="openAlert(item)">
            <span class="grid size-8 shrink-0 place-items-center rounded-lg" :class="categoryStyle(item.category).tone">
              <svg aria-hidden="true" viewBox="0 0 24 24" class="size-4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="categoryStyle(item.category).icon" /></svg>
            </span>
            <span class="min-w-0 flex-1">
              <span class="block break-words text-sm" :class="{ 'font-semibold': !item.is_read }">{{ item.title }}</span>
              <time :datetime="item.created_at" class="mt-1 block text-xs text-[#17362D]/75">{{ alertDay(item.created_at) }} &middot; {{ alertTime(item.created_at) }}</time>
            </span>
            <span v-if="!item.is_read" class="mt-2 size-2 shrink-0 rounded-full bg-[#9e782b]"><span class="sr-only">Unread</span></span>
          </button>
        </li>
      </ul>
    </section>
  </details>
</template>
