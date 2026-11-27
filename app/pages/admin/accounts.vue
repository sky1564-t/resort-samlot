<!-- app/pages/admin/accounts/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Accounts & Staff',
})

const { client } = useApi()

const { data: user, pending, refresh } = await useAsyncData<Record<string, any> | null>(
  'admin-current-user',
  async () => {
    try {
      return await client('/accounts/me/')
    } catch {
      return null
    }
  },
  { default: () => null }
)
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-center justify-between">
      <div>
        <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Accounts & Staff</h2>
        <p class="text-sm text-slate-500">Current authenticated administrator profile.</p>
      </div>
      <button
        type="button"
        @click="refresh()"
        class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-50"
      >
        Refresh
      </button>
    </div>

    <div v-if="pending" class="h-40 animate-pulse rounded-2xl bg-slate-200" />

    <div v-else-if="user" class="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
      <div class="flex justify-between border-b border-slate-100 pb-3 text-sm">
        <span class="text-slate-500">Username</span>
        <span class="font-semibold text-slate-900">{{ user.username }}</span>
      </div>
      <div class="flex justify-between border-b border-slate-100 pb-3 text-sm">
        <span class="text-slate-500">Email</span>
        <span class="text-slate-900">{{ user.email || '-' }}</span>
      </div>
      <div class="flex justify-between text-sm">
        <span class="text-slate-500">Role</span>
        <span class="rounded-full bg-emerald-100 px-3 py-0.5 text-xs font-semibold text-emerald-800">
          {{ user.is_superuser ? 'Superuser' : 'Staff' }}
        </span>
      </div>
    </div>

    <div v-else class="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
      Unable to load current account details.
    </div>
  </div>
</template>