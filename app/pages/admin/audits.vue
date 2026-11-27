<!-- app/pages/admin/audits/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'Audit Logs',
})
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Audit Logs</h2>
      <p class="text-sm text-slate-500">Administrative activity and system change history.</p>
    </div>

    <div class="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center text-slate-500">
      No audit log entries recorded yet.
    </div>
  </div>
</template>