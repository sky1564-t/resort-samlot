<script setup lang="ts">
import type { StayQuote } from '~/types/quote'

defineProps<{ quote: StayQuote | Omit<StayQuote, 'quote_token'> | null; dates?: string }>()
const money = (amount: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))
</script>

<template>
  <section class="rounded-3xl bg-[#FAF9F6] p-5 text-[#17362D] sm:p-6" aria-label="Reservation summary">
    <h3 class="font-['Cinzel'] text-lg">Your reservation</h3>
    <p v-if="dates || quote" class="mt-2 text-sm text-neutral-700">{{ quote ? `${quote.check_in} – ${quote.check_out}` : dates }}</p>
    <template v-if="quote">
      <ul class="mt-4 divide-y divide-[#17362D]/10">
        <li v-for="line in quote.lines" :key="line.accommodation_type" class="flex justify-between gap-4 py-3 text-sm">
          <div><p class="font-medium">{{ line.name }}</p><p class="text-xs text-neutral-700">{{ line.quantity }} × {{ quote.nights }} nights × {{ money(line.nightly_rate) }}</p></div>
          <span class="shrink-0 font-medium">{{ money(line.subtotal) }}</span>
        </li>
        <li v-for="extra in quote.extras" :key="extra.id" class="flex justify-between gap-4 py-3 text-sm">
          <span>{{ extra.name }}</span><span class="shrink-0">{{ money(extra.subtotal) }}</span>
        </li>
      </ul>
      <div class="mt-3 flex items-baseline justify-between rounded-2xl bg-[#17362D] px-4 py-3 text-white">
        <span>Total · {{ quote.currency }}</span><strong class="text-xl text-[#E5C67F]">{{ money(quote.total) }}</strong>
      </div>
    </template>
    <p v-else class="mt-4 text-sm text-neutral-700">Check availability to see the confirmed price for your dates and selections.</p>
  </section>
</template>
