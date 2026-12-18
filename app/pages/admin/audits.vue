<script setup lang="ts">
import type { PaginatedResponse } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Audit logs' })

interface Entry {
  id: number
  actor: string | null
  action: string
  object_type: string
  object_id: number | null
  description: string
  created_at: string
}

const { client } = useApi()
const page = ref(1)
const { data, pending, error, refresh } = await useAsyncData('admin-audit-entries',
  () => client<PaginatedResponse<Entry>>('/audits/', { query: { page: page.value } }), { watch: [page] })
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Phnom_Penh' })
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-4">
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="font-['Cinzel'] text-2xl font-semibold">Audit logs</h1>
      <button type="button" :disabled="pending" class="rounded-md border bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50" @click="refresh()">Refresh</button>
    </header>
    <section class="overflow-hidden rounded-xl border bg-white" aria-label="Audit entries">
      <p v-if="error" role="alert" class="p-4 text-sm text-red-800">Audit logs could not be loaded.</p>
      <p v-else-if="pending" role="status" class="p-4 text-sm">Loading audit logs...</p>
      <p v-else-if="!data?.results.length" class="p-4 text-sm">No audit entries have been recorded.</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full min-w-[38rem] text-left text-sm">
          <thead class="border-b bg-[#FAF9F6]"><tr><th scope="col" class="p-3">Cambodia time</th><th scope="col" class="p-3">Actor</th><th scope="col" class="p-3">Action</th><th scope="col" class="p-3">Record</th></tr></thead>
          <tbody class="divide-y">
            <tr v-for="entry in data.results" :key="entry.id">
              <td class="p-3"><time :datetime="entry.created_at">{{ dateFormat.format(new Date(entry.created_at)) }}</time></td>
              <td class="p-3">{{ entry.actor || 'System' }}</td>
              <td class="p-3"><p class="font-semibold">{{ entry.action.replace(/[._]/g, ' ') }}</p><p v-if="entry.description" class="max-w-md break-words text-xs text-[#17362D]/75">{{ entry.description }}</p></td>
              <td class="p-3">{{ entry.object_type }}<template v-if="entry.object_id"> #{{ entry.object_id }}</template></td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="data?.previous || data?.next" aria-label="Audit pages" class="flex items-center justify-end gap-3 border-t p-3 text-sm">
        <button type="button" :disabled="pending || !data.previous" class="rounded-md border px-3 py-2 disabled:opacity-40" @click="page--">Previous</button>
        <span>Page {{ page }}</span>
        <button type="button" :disabled="pending || !data.next" class="rounded-md border px-3 py-2 disabled:opacity-40" @click="page++">Next</button>
      </nav>
    </section>
  </div>
</template>
