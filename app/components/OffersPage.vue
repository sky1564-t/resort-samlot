<script setup lang="ts">
const { kh, t } = useResortLanguage()
import { resortToday } from '~/utils/stayDates'

const { getOffers } = useHomeCatalog()

// keep unpublished content out of the public nuxt payload
const { data: offers, error } = await useAsyncData('public-editorial-offers', async () => {
  const rows = await getOffers()
  return publicOffers(rows, resortToday())
})
</script>

<template>
  <section v-if="!error && offers?.length" id="offers-list"
    class="mx-auto max-w-6xl px-4 py-10 text-resort-forest sm:px-6 lg:px-8" aria-labelledby="offers-heading">
    <h2 id="offers-heading">{{ t('Special offers','ការផ្តល់ជូនពិសេស') }}</h2>
    <article v-for="offer in offers" :key="offer.id" class="mt-5 border-t border-resort-line pt-5">
      <h3 :lang="contentLanguage(offer.title)">{{ offer.title }}</h3>
      <p :lang="contentLanguage(offer.description)" class="mt-2">{{ offer.description }}</p>
    </article>
  </section>
</template>
