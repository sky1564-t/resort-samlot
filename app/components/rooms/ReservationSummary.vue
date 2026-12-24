<script setup lang="ts">
import type { StayQuote } from '~/types/quote'

defineProps<{ quote: StayQuote | Omit<StayQuote, 'quote_token'> | null; dates?: string }>()
const money = (amount: string) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(Number(amount))
const { msg } = useResortLanguage()
</script>

<template>
  <section class="rounded-3xl bg-resort-surface p-5 text-resort-forest sm:p-6" :aria-label="msg('ReservationSummary')">
    <h3 class="font-['Cinzel'] text-lg">{{ msg('YourReservation') }}</h3>
    <p v-if="dates || quote" class="mt-2 text-sm text-resort-ink">{{ quote ? `${quote.check_in} – ${quote.check_out}` : dates }}</p>
    <template v-if="quote">
      <ul class="mt-4 divide-y divide-resort-forest/10">
        <li v-for="line in quote.lines" :key="line.accommodation_type" class="flex justify-between gap-4 py-3 text-sm">
          <div><p :lang="contentLanguage(line.name)" class="font-medium">{{ line.name }}</p><p class="text-xs text-resort-ink">{{ line.quantity }} × {{ quote.nights }} nights × {{ money(line.nightly_rate) }}</p></div>
          <span class="shrink-0 font-medium">{{ money(line.subtotal) }}</span>
        </li>
        <li v-for="extra in quote.extras" :key="extra.id" class="flex justify-between gap-4 py-3 text-sm">
          <span>{{ extra.name }}</span><span class="shrink-0">{{ money(extra.subtotal) }}</span>
        </li>
      </ul>
      <div class="mt-3 flex items-baseline justify-between rounded-2xl bg-resort-forest px-4 py-3 text-white">
        <span>Total · {{ quote.currency }}</span><strong class="type-price text-xl text-resort-gold">{{ money(quote.total) }}</strong>
      </div>
    </template>
    <p v-else class="mt-4 text-sm text-resort-ink">{{ msg('CheckAvailabilityToSeeTheConfirmedPric') }}</p>
  </section>
</template>
