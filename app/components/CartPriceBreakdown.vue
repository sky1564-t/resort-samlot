<script setup lang="ts">
import type { StayQuote } from '~/types/quote'

defineProps<{ quote: StayQuote | null; estimate: { accommodation: number; dining: number } }>()
const money = (amount: string, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(amount))
</script>

<template>
  <dl class="space-y-3 text-sm">
    <div class="flex justify-between gap-4"><dt>Accommodation</dt><dd>{{ money(quote?.accommodation_subtotal ?? quote?.total ?? String(estimate.accommodation), quote?.currency ?? 'USD') }}</dd></div>
    <div class="flex justify-between gap-4"><dt>Dining</dt><dd>{{ money(quote?.dining_subtotal ?? (quote ? '0' : String(estimate.dining)), quote?.currency ?? 'USD') }}</dd></div>
    <div class="flex justify-between gap-4 border-t border-[#17362D]/15 pt-3 text-base font-semibold"><dt>{{ quote ? 'Total' : 'Estimated total' }}</dt><dd>{{ money(quote?.total ?? String(estimate.accommodation + estimate.dining), quote?.currency ?? 'USD') }}</dd></div>
  </dl>
</template>
