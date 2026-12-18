<script setup lang="ts">
import { alertContent, alertDay, alertTime, categoryStyle, deliveryLabel, deliveryTone, notificationCategories } from '~/utils/notificationPresentation'
import type { StaffNotification } from '~/composables/useNotifications'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Notifications' })
const api = useNotifications()
const { unread, total } = api
const inbox = shallowRef<Awaited<ReturnType<typeof api.list>>>()
const telegram = ref<Awaited<ReturnType<typeof api.settings>>>()
const category = ref('')
const unreadOnly = ref(false)
const page = ref(1)
const loading = ref(false)
const saving = ref(false)
const error = ref('')
const settingsError = ref('')
const notice = ref('')
const botLink = ref('')
const disconnectDialog = ref<HTMLDialogElement>()
const lastUpdated = ref('')
const visible = ref(true)
const refreshingTest = ref(false)
const testStatus = ref('')
const testId = ref<number>()
let previousTestId: number | undefined
let testLookupUntil = 0
const preferenceDescriptions: Record<string, string> = {
  booking: 'Reservations and reception updates.',
  payment: 'Payment and reconciliation updates.',
  dining: 'Restaurant orders and kitchen updates.',
  refund: 'Refund and settlement updates.',
}
let version = 0
let timer: ReturnType<typeof setInterval>
const categories = Object.entries(notificationCategories)
const preferenceCategories = categories.filter(([key]) => key !== 'system')
const groups = computed(() => {
  const days = new Map<string, { item: StaffNotification; content: ReturnType<typeof alertContent> }[]>()
  for (const item of inbox.value?.results || []) {
    const day = alertDay(item.created_at)
    if (!days.has(day)) days.set(day, [])
    days.get(day)?.push({ item, content: alertContent(item.message) })
  }
  return [...days]
})
const updating = ref<number | 'all' | null>(null)
const telegramLabel = computed(() => {
  if (!telegram.value) return settingsError.value ? 'Unavailable' : 'Checking'
  if (!telegram.value.enabled) return 'Disabled'
  return telegram.value.connected ? 'Connected' : 'Disconnected'
})

async function load() {
  const request = ++version
  loading.value = true
  try {
    const result = await api.list({ page: page.value, ...(unreadOnly.value ? { is_read: 'false' } : {}),
      ...(category.value ? { category: category.value } : {}) })
    if (request !== version) return
    inbox.value = result
    lastUpdated.value = new Date().toISOString()
    error.value = ''
  } catch (cause) {
    if (request !== version) return
    if ((cause as { statusCode?: number }).statusCode === 404 && page.value > 1) {
      page.value = 1
      return
    }
    error.value = 'Notifications could not be refreshed.'
  } finally {
    if (request === version) loading.value = false
  }
}

watch([category, unreadOnly], () => {
  if (page.value !== 1) page.value = 1
  else void load()
})
watch(page, load)

async function markRead(item?: StaffNotification) {
  if (updating.value !== null) return
  updating.value = item ? item.id : 'all'
  try {
    if (item) await api.read(item.id)
    else await api.readAll()
    await load()
  } catch { error.value = 'Could not update read status.' }
  finally { updating.value = null }
}

async function openAlert(item: StaffNotification) {
  if (!item.is_read) await markRead(item)
  if (item.link) await navigateTo(item.link)
}

async function loadSettings() {
  try { telegram.value = await api.settings(); settingsError.value = '' }
  catch { settingsError.value = 'Telegram settings could not be loaded.' }
}

// keep the one-time deep link in memory while the user completes Telegram Start.
async function changeLink(action: 'start' | 'confirm' | 'cancel') {
  if (saving.value) return
  saving.value = true
  settingsError.value = ''
  notice.value = ''
  try {
    if (action === 'start') {
      botLink.value = ''
      botLink.value = (await api.startLink()).url
      await loadSettings()
    } else if (action === 'confirm' && telegram.value?.pending) {
      telegram.value = await api.confirmLink(telegram.value.pending.request_id)
      botLink.value = ''
      notice.value = 'Telegram account connected.'
    } else if (action === 'cancel') {
      await api.cancelLink()
      botLink.value = ''
      await loadSettings()
    }
  } catch (cause) {
    settingsError.value = (cause as { data?: { detail?: string } }).data?.detail || 'Could not update the Telegram connection.'
  } finally {
    saving.value = false
  }
}

async function saveSettings(connected: boolean) {
  if (!telegram.value || saving.value) return
  saving.value = true
  settingsError.value = ''
  notice.value = ''
  try {
    telegram.value = await api.saveSettings({ connected, categories: telegram.value.categories })
    if (!connected) {
      botLink.value = ''
      disconnectDialog.value?.close()
    }
    notice.value = connected ? 'Telegram preferences saved.' : 'Telegram account disconnected.'
  } catch (cause) {
    settingsError.value = (cause as { data?: { detail?: string } }).data?.detail || 'Could not save Telegram preferences.'
  } finally { saving.value = false }
}

// track the test record separately from the current inbox filter.
async function recentTests() {
  const result = await api.list({ category: 'system', page_size: 50 })
  return result.results.filter(item => item.title === 'Telegram delivery test')
}

async function refreshTest() {
  if (refreshingTest.value) return
  refreshingTest.value = true
  try {
    const tests = await recentTests()
    const match = testId.value === undefined
      ? tests.find(item => previousTestId === undefined || item.id > previousTestId)
      : tests.find(item => item.id === testId.value)
    if (match) {
      testId.value = match.id
      testStatus.value = match.delivery_status || 'unavailable'
    } else if (testId.value === undefined) {
      testStatus.value = 'unconfirmed'
    }
  } catch {
    if (testId.value === undefined) testStatus.value = 'unconfirmed'
  } finally {
    refreshingTest.value = false
  }
}

const testFeedback: Record<string, string> = {
  checking: 'Test request accepted. Checking the inbox for a new delivery.',
  unconfirmed: 'No new test record found yet. Telegram tests are limited to one per minute. Check the inbox for the latest result.',
  pending: 'Test notification queued.',
  processing: 'Test notification is being sent.',
  sent: 'Test notification sent to Telegram.',
  failed: 'Telegram delivery failed. Check the inbox for the delivery status.',
  cancelled: 'Test delivery was cancelled.',
  unavailable: 'The test appears in the inbox. Delivery status is unavailable.',
}

async function sendTest() {
  if (saving.value || refreshingTest.value) return
  saving.value = true
  settingsError.value = ''
  notice.value = ''
  try {
    testStatus.value = ''
    previousTestId = (await recentTests())[0]?.id
    await api.test()
    testLookupUntil = Date.now() + 40_000
    testId.value = undefined
    testStatus.value = 'checking'
    await Promise.all([load(), refreshTest()])
  } catch { settingsError.value = 'Could not submit the test notification.' }
  finally { saving.value = false }
}

function syncVisibility() {
  visible.value = !document.hidden
}

onMounted(() => {
  syncVisibility()
  document.addEventListener('visibilitychange', syncVisibility)
  void load()
  void loadSettings()
  timer = setInterval(() => {
    if (!visible.value) return
    if (!loading.value && updating.value === null) void load()
    const lookingForTest = ['checking', 'unconfirmed'].includes(testStatus.value) && Date.now() < testLookupUntil
    if (!saving.value && (lookingForTest || ['pending', 'processing'].includes(testStatus.value))) void refreshTest()
  }, 20000)
})
onBeforeUnmount(() => {
  version++
  clearInterval(timer)
  document.removeEventListener('visibilitychange', syncVisibility)
})
</script>

<template>
  <div class="mx-auto max-w-[88rem] space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Notification inbox</h1>
      <div class="flex flex-wrap items-center gap-3">
        <div class="space-y-0.5 text-xs leading-4 text-[#17362D]/75">
          <div class="flex items-center gap-1.5"><span aria-hidden="true" class="size-1.5 rounded-full" :class="visible ? 'bg-emerald-600' : 'bg-slate-400'" /><span class="font-medium">{{ visible ? 'Auto-refresh on' : 'Auto-refresh paused' }}</span></div>
          <div v-if="lastUpdated">Updated <time :datetime="lastUpdated">{{ alertDay(lastUpdated).toLowerCase() }} at {{ alertTime(lastUpdated) }}</time></div>
        </div>
        <button type="button" :disabled="loading" class="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#17362D]/20 bg-white px-3 text-sm font-semibold hover:bg-[#F7F5EE] disabled:opacity-50" @click="load">
          <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 7v5h-5M4 17v-5h5m-4-2a7 7 0 0 1 12-4l3 6M4 12l3 6a7 7 0 0 0 12-4" /></svg>
          {{ loading ? 'Refreshing...' : 'Refresh' }}
        </button>
      </div>
    </header>

    <div class="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_21rem]">
      <section aria-label="Notification inbox" class="min-w-0 overflow-hidden rounded-xl border border-[#17362D]/15 bg-white">
        <div class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#17362D]/10 px-3 py-2 text-sm sm:px-4">
          <div class="inline-flex gap-1 rounded-lg bg-[#F2F0EA] p-1" role="group" aria-label="Read status">
            <button type="button" :aria-pressed="!unreadOnly" class="flex min-h-8 items-center gap-1.5 rounded-md px-2.5 font-semibold" :class="!unreadOnly ? 'bg-white shadow-sm' : 'text-[#17362D]/75'" @click="unreadOnly = false">All <span v-if="total !== null" class="text-xs tabular-nums">{{ total }}</span></button>
            <button type="button" :aria-pressed="unreadOnly" class="flex min-h-8 items-center gap-1.5 rounded-md px-2.5 font-semibold" :class="unreadOnly ? 'bg-white shadow-sm' : 'text-[#17362D]/75'" @click="unreadOnly = true">Unread <span v-if="unread !== null" class="rounded bg-[#EDE1BF] px-1.5 text-xs tabular-nums">{{ unread }}</span></button>
          </div>
          <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
            <select v-model="category" aria-label="Filter by category" class="min-h-9 rounded-md border border-[#17362D]/20 bg-white px-2.5"><option value="">All categories</option><option v-for="([key, meta]) in categories" :key="key" :value="key">{{ meta.label }}</option></select>
            <button type="button" :disabled="!unread || updating !== null" class="min-h-9 rounded-md px-1 font-semibold hover:underline disabled:opacity-40" @click="markRead()">Mark all as read</button>
          </div>
        </div>
        <p v-if="error" role="alert" class="m-3 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">{{ error }} <button type="button" :disabled="loading" class="ml-2 font-semibold underline" @click="load">Retry</button></p>
        <div v-if="!inbox && !error" role="status" class="space-y-2 p-4"><span class="sr-only">Loading notifications</span><div v-for="n in 3" :key="n" aria-hidden="true" class="h-16 rounded-md bg-[#EAE6DC] motion-safe:animate-pulse" /></div>
        <div v-else-if="inbox && !groups.length && !error" class="px-4 py-12 text-center">
          <h2 class="font-semibold">{{ unreadOnly ? 'No unread alerts here' : category ? 'No alerts in this category' : 'No notifications yet' }}</h2>
          <button v-if="unreadOnly || category" type="button" class="mt-2 text-sm underline" @click="unreadOnly = false; category = ''">Show all alerts</button>
        </div>

        <section v-for="[day, alerts] in groups" :key="day" class="border-b border-[#17362D]/10 last:border-b-0">
          <h2 class="border-b border-[#17362D]/10 bg-[#F7F5EE] px-4 py-2 text-xs font-semibold text-[#17362D]/80">{{ day }}</h2>
          <ul class="divide-y divide-[#17362D]/10">
            <li v-for="{ item, content } in alerts" :key="item.id" class="grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 border-l-2 px-3 py-3.5 sm:px-4" :class="item.is_read ? 'border-transparent' : 'border-[#B89946] bg-[#FFFCF4]'">
              <span :class="categoryStyle(item.category).tone" class="grid size-9 shrink-0 place-items-center rounded-lg">
                <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="categoryStyle(item.category).icon" /></svg>
              </span>
              <div class="min-w-0 space-y-2">
                <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                  <div class="min-w-0">
                    <h3 class="break-words text-sm font-semibold leading-snug sm:text-base">{{ item.title }}</h3>
                    <p class="mt-0.5 text-xs text-[#17362D]/75">{{ categoryStyle(item.category).label }} &middot; <time :datetime="item.created_at">{{ alertTime(item.created_at) }}</time></p>
                  </div>
                  <div v-if="!item.is_read || item.delivery_status" class="flex flex-wrap items-center gap-1.5 text-xs">
                    <span v-if="!item.is_read" class="rounded-md bg-[#EDE1BF] px-2 py-0.5 font-semibold">Unread</span>
                    <span v-if="item.delivery_status" class="rounded-md px-2 py-0.5 font-medium" :class="deliveryTone(item.delivery_status)">Telegram &middot; {{ deliveryLabel(item.delivery_status) }}</span>
                  </div>
                </div>
                <details v-if="content.paragraphs.length || content.fields.length" class="group text-sm">
                  <summary class="flex min-h-8 w-fit cursor-pointer list-none items-center gap-1.5 rounded-md px-1 text-xs font-semibold text-[#17362D]/85 hover:underline [&::-webkit-details-marker]:hidden">
                    <svg aria-hidden="true" class="size-3 motion-safe:transition-transform group-open:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m9 18 6-6-6-6" /></svg>
                    <span class="group-open:hidden">View details</span><span class="hidden group-open:inline">Hide details</span>
                  </summary>
                  <div class="space-y-2 rounded-md border border-[#17362D]/10 bg-white p-3">
                    <p v-for="(paragraph, index) in content.paragraphs" :key="index" class="break-words">{{ paragraph }}</p>
                    <dl v-if="content.fields.length" class="grid grid-cols-1 gap-x-3 gap-y-1 text-xs sm:grid-cols-[auto_minmax(0,1fr)]">
                      <template v-for="({ label, value }, index) in content.fields" :key="index"><dt class="font-semibold">{{ label }}</dt><dd class="mb-1 break-words sm:mb-0">{{ value }}</dd></template>
                    </dl>
                  </div>
                </details>
                <div v-if="item.link || !item.is_read" class="flex flex-wrap items-center gap-2 text-xs">
                  <button v-if="item.link" type="button" class="min-h-8 rounded-md border border-[#17362D]/20 bg-white px-2.5 font-semibold hover:bg-[#F2F5F0]" @click="openAlert(item)">Open record</button>
                  <button v-if="!item.is_read" type="button" :disabled="updating !== null" class="min-h-8 rounded-md px-2 font-medium text-[#17362D]/85 hover:bg-[#F2F0EA] disabled:opacity-40" @click="markRead(item)">{{ updating === item.id ? 'Updating...' : 'Mark as read' }}</button>
                </div>
              </div>
            </li>
          </ul>
        </section>
        <nav v-if="inbox?.next || inbox?.previous" aria-label="Inbox pages" class="flex items-center justify-end gap-3 px-3 py-3 text-sm sm:px-4">
          <button type="button" :disabled="loading || !inbox?.previous" class="rounded-lg border px-3 py-2 disabled:opacity-40" @click="page--">Previous</button><span>Page {{ page }}</span><button type="button" :disabled="loading || !inbox?.next" class="rounded-lg border px-3 py-2 disabled:opacity-40" @click="page++">Next</button>
        </nav>
      </section>

      <section aria-labelledby="telegram-settings" class="space-y-4 rounded-xl border border-[#17362D]/15 bg-white p-4">
        <header class="flex flex-wrap items-center justify-between gap-2 border-b border-[#17362D]/10 pb-3"><h2 id="telegram-settings" class="text-base font-semibold">Telegram settings</h2><span class="rounded-md px-2 py-1 text-xs font-semibold" :class="telegramLabel === 'Connected' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-800'">{{ telegramLabel }}</span></header>
        <p v-if="settingsError" role="alert" class="text-sm text-red-800">{{ settingsError }} <button v-if="!telegram" type="button" class="underline" @click="loadSettings">Retry</button></p>
        <p v-if="notice" role="status" class="text-sm">{{ notice }}</p>
        <p v-if="testStatus" role="status" class="rounded-lg px-3 py-2 text-sm" :class="deliveryTone(testStatus)">{{ testFeedback[testStatus] }}</p>
        <template v-if="telegram">
          <div v-if="telegram.connected" class="flex items-center gap-2.5">
            <span class="grid size-9 shrink-0 place-items-center rounded-lg bg-[#F2F5F0] text-[#17362D]">
              <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4 4L19 6" /></svg>
            </span>
            <div class="min-w-0">
              <p class="break-words text-sm font-semibold">{{ telegram.account_label || 'Verified Telegram account' }}</p>
              <p class="text-xs text-[#17362D]/75">{{ telegram.account_label ? 'Verified account' : 'Verified by an administrator' }}</p>
            </div>
          </div>
          <p v-if="!telegram.enabled" class="text-sm">Telegram delivery is disabled for this environment.</p>
          <p v-else-if="!telegram.connected && !telegram.pending" class="text-sm text-[#17362D]/80">{{ telegram.linking_enabled ? 'Connect your private Telegram account to receive staff alerts.' : 'Self-service linking is unavailable. Ask your system administrator to configure the bot username.' }}</p>

          <div v-if="telegram.linking_enabled" class="text-sm">
            <div v-if="telegram.pending" class="space-y-3 rounded-lg border border-[#17362D]/15 bg-[#F7F5EE] p-3">
              <div class="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                <h3 class="font-semibold">{{ telegram.pending.account_label ? 'Confirm account' : telegram.connected ? 'Reconnect Telegram' : 'Connect Telegram' }}</h3>
                <button type="button" aria-label="Cancel connection request" class="min-h-8 rounded px-1.5 text-xs font-medium text-[#17362D]/80 hover:bg-white disabled:opacity-50" :disabled="saving" @click="changeLink('cancel')">Cancel</button>
              </div>

              <template v-if="telegram.pending.account_label">
                <p class="break-words text-[#17362D]/85"><strong>{{ telegram.pending.account_label }}</strong> &middot; Account ending in {{ telegram.pending.account_suffix }}. Confirm only if this is your account.</p>
                <button type="button" class="min-h-10 w-full rounded-md bg-[#17362D] px-3 font-semibold text-white disabled:opacity-50" :disabled="saving" @click="changeLink('confirm')">Confirm Telegram account</button>
              </template>
              <template v-else-if="botLink">
                <p class="leading-relaxed text-[#17362D]/85">Tap <strong>Start</strong> in Telegram, then check your connection here.</p>
                <div class="grid grid-cols-[repeat(auto-fit,minmax(min(100%,7rem),1fr))] gap-2">
                  <a :href="botLink" target="_blank" rel="noopener noreferrer" class="flex min-h-10 items-center justify-center rounded-md bg-[#17362D] px-2 py-1.5 text-center font-semibold text-white">Open Telegram</a>
                  <button type="button" class="min-h-10 rounded-md border border-[#17362D]/20 bg-white px-2 py-1.5 font-semibold hover:bg-[#F2F5F0] disabled:opacity-50" :disabled="saving" @click="loadSettings">Check connection</button>
                </div>
                <p class="space-y-0.5 text-xs leading-4 text-[#17362D]/75">Link expires in 5 minutes.<template v-if="telegram.connected"> Your current account stays connected until you confirm.</template></p>
              </template>
              <template v-else>
                <p class="text-[#17362D]/85">Open a fresh link or check whether Telegram has already received your request.</p>
                <div class="flex flex-wrap gap-2">
                  <button type="button" class="min-h-10 rounded-md bg-[#17362D] px-3 font-semibold text-white disabled:opacity-50" :disabled="saving" @click="changeLink('start')">Create new link</button>
                  <button type="button" class="min-h-10 rounded-md border border-[#17362D]/20 bg-white px-3 font-semibold disabled:opacity-50" :disabled="saving" @click="loadSettings">Check connection</button>
                </div>
              </template>
            </div>
            <button v-else type="button" class="min-h-10 rounded-md border border-[#17362D]/25 px-3 font-semibold disabled:opacity-50" :class="telegram.connected ? 'bg-white' : 'bg-[#17362D] text-white'" :disabled="saving" @click="changeLink('start')">{{ telegram.connected ? 'Reconnect Telegram' : 'Connect Telegram' }}</button>
          </div>

          <fieldset v-if="telegram.connected" :disabled="saving" class="space-y-2 border-t border-[#17362D]/10 pt-4">
            <legend class="text-sm font-semibold">Alert preferences</legend>
            <label v-for="([key, meta]) in preferenceCategories" :key="key" class="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#17362D]/10 p-2 text-sm hover:bg-[#F7F5EE]">
              <span :class="meta.tone" class="grid size-8 shrink-0 place-items-center rounded-md">
                <svg aria-hidden="true" class="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path :d="meta.icon" /></svg>
              </span>
              <span class="min-w-0 flex-1"><span class="block font-semibold">{{ meta.label }}</span><span class="block text-xs text-[#17362D]/75">{{ preferenceDescriptions[key] }}</span></span>
              <input v-model="telegram.categories" type="checkbox" :value="key" class="size-4 shrink-0 accent-[#17362D]">
            </label>
            <div class="grid gap-2 pt-2 text-sm">
              <button type="button" class="min-h-10 rounded-md bg-[#17362D] px-3 font-semibold text-white disabled:opacity-50" @click="saveSettings(true)">Save preferences</button>
              <button v-if="telegram.enabled" type="button" class="min-h-10 rounded-md border border-[#17362D]/20 px-3 font-semibold hover:bg-[#F7F5EE]" :disabled="refreshingTest" @click="sendTest">Send test notification</button>
              <button type="button" class="min-h-9 justify-self-start rounded-md px-1 text-red-800 hover:underline" @click="disconnectDialog?.showModal()">Disconnect</button>
            </div>
          </fieldset>
        </template>
        <dialog ref="disconnectDialog" aria-labelledby="disconnect-title" class="m-auto w-[min(90vw,24rem)] rounded-xl border border-[#17362D]/15 bg-white p-5 text-[#17362D] shadow-lg backdrop:bg-[#17362D]/50">
          <h3 id="disconnect-title" class="font-semibold">Disconnect Telegram?</h3>
          <p class="mt-2 text-sm">Telegram alerts will stop for this account. Your dashboard notifications and category preferences will stay available.</p>
          <p v-if="settingsError" role="alert" class="mt-2 text-sm text-red-800">{{ settingsError }}</p>
          <div class="mt-4 flex flex-wrap justify-end gap-2 text-sm">
            <button type="button" autofocus class="min-h-10 rounded-lg border px-3" @click="disconnectDialog?.close()">Cancel</button>
            <button type="button" :disabled="saving" class="min-h-10 rounded-lg bg-red-800 px-3 text-white disabled:opacity-50" @click="saveSettings(false)">Disconnect Telegram</button>
          </div>
        </dialog>
      </section>
    </div>
  </div>
</template>
