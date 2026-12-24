<script setup lang="ts">
import type { StayQuote } from '~/types/quote'

import type { CartItem } from '~/composables/useCart'
import { getCartItemTotal } from '~/composables/useCart'

const props = defineProps<{ groups: { label: string; rows: CartItem[]; stay: boolean }[]; quote: StayQuote | null; estimate: { accommodation: number; dining: number } }>()
const money = (amount: string, currency: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(Number(amount))
const { msg } = useResortLanguage()
// split food only when every quoted line matches and the cents reconcile
const breakdown = computed(() => {
  const { groups, quote, estimate } = props
  const food = groups.filter(group => !group.stay)
  const rows = groups.filter(group => group.stay).map(group => ({
    label: group.label, value: quote?.accommodation_subtotal ?? quote?.total ?? String(estimate.accommodation),
  }))
  if (!food.length) return rows
  const totals = food.map(group => ({
    label: group.label,
    cents: group.rows.reduce((sum, item) => {
      const amount = quote ? quote.food?.find(line => line.item === Number(item.id))?.subtotal : getCartItemTotal(item)
      return sum + Math.round(Number(amount) * 100)
    }, 0),
  }))
  const combined = quote ? quote.dining_subtotal ?? (rows.length ? undefined : quote.total) : String(estimate.dining)
  if (combined === undefined) return rows
  if (totals.reduce((sum, line) => sum + line.cents, 0) !== Math.round(Number(combined) * 100)) {
    return [...rows, { label: msg('MenuTotal'), value: combined }]
  }
  return [...rows, ...totals.map(line => ({ label: line.label, value: String(line.cents / 100) }))]
})
</script>

<template>
  <dl class="space-y-3 text-sm">
    <div v-for="line in breakdown" :key="line.label" class="flex justify-between gap-4">
      <dt>{{ line.label }}</dt><dd>{{ money(line.value, quote?.currency ?? 'USD') }}</dd>
    </div>
    <div class="flex justify-between gap-4 border-t border-resort-line pt-3 text-base font-semibold"><dt>{{ quote ? msg('Total') : msg('EstimatedTotal') }}</dt><dd class="type-price">{{ money(quote?.total ?? String(estimate.accommodation + estimate.dining), quote?.currency ?? 'USD') }}</dd></div>
  </dl>
</template>
