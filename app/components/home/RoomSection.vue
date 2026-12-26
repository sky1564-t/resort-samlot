<!-- app/components/home/RoomSection.vue -->
<script setup lang="ts">
import { vHomeReveal } from '~/utils/homeReveal'
const { t } = useResortLanguage()
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'

import RoomFeatures from '~/components/rooms/RoomFeatures.vue'
import type { Room } from '~/types/room'

const { getRooms } = useHomeCatalog()

// use a local photo only when a room has no usable cover
const fallbackImage = '/picture/cam2.jpg'

const { data: rooms, pending, error, refresh } = await useLazyAsyncData(
  'home-featured-rooms',
  // keep the homepage selection in catalogue order
  async () => (await getRooms()).filter(room => room.is_active !== false).slice(0, 3),
  { default: () => [] }
)

// keep missing rates blank
const formatNightlyRate = (rate: unknown) => {
  const num = Number(rate)
  return rate != null && rate !== '' && Number.isFinite(num) ? `$${num}` : ''
}

const sizes = '(min-width:1420px) 410px, (min-width:1024px) 29vw, (min-width:680px) 44vw, 92vw'
// preserve original names for routing and change only lowercase initials on display
function displayName(name: string) {
  // leave acronyms and khmer spelling intact
  return name.replace(/\b[a-z]/g, letter => letter.toUpperCase())
}

// both the cover and the primary action lead to the same listing
function stayPath(room: Room) {
  return room.slug ? '/rooms/' + room.slug : '/rooms#accommodations'
}
</script>

<template>
  <section class="resort-wrap showcase stays" aria-labelledby="stays-title">
    <div class="collection-heading">
      <div>
        <p>{{ t('Accommodation','កន្លែងស្នាក់នៅ') }}</p>
        <h2 id="stays-title">{{ t('Stay in Samlot','ស្នាក់នៅសំឡូត') }}</h2>
      </div>
      <NuxtLink to="/rooms#accommodations">{{ t('All stays','មើលទាំងអស់') }} &rarr;</NuxtLink>
    </div>
    <button v-if="error" class="resort-link" @click="refresh()">{{ t('Couldn’t load stays. Try again','មិនអាចបង្ហាញកន្លែងស្នាក់នៅបានទេ។ សាកល្បងម្តងទៀត') }}</button>
    <p v-else-if="pending" role="status">{{ t('Loading stays…','កំពុងផ្ទុក…') }}</p>
    <p v-else-if="!rooms.length">{{ t('No stays to show right now.','មិនទាន់មានកន្លែងស្នាក់នៅក្នុងបញ្ជីទេ។') }}</p>
    <div v-else class="stays-grid">
      <article v-home-reveal v-for="room in rooms" :key="room.id" class="resort-card">
        <NuxtLink :to="stayPath(room)" class="resort-media">
          <ResponsiveImage :src="room.cover_image || fallbackImage" :variants="room.image_variants"
            :alt="displayName(room.name)" :sizes="sizes" :fallback="fallbackImage" loading="lazy" decoding="async" />
          <span v-if="formatNightlyRate(room.price_per_night)" class="rate">
            <strong>{{ formatNightlyRate(room.price_per_night) }}</strong>{{ t('/ night','/ យប់') }}
          </span>
        </NuxtLink>
        <div class="details">
          <h3 :lang="contentLanguage(room.name)">{{ displayName(room.name) }}</h3>
          <RoomFeatures :room="room" />
          <p v-if="room.description" :lang="contentLanguage(room.description)" class="line-clamp-2">{{ room.description }}</p>
          <div class="actions">
            <NuxtLink :to="stayPath(room)" class="resort-action">
              {{ t('Explore Stay','មើលព័ត៌មានបន្ថែម') }}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6" /></svg>
            </NuxtLink>
            <NuxtLink v-if="room.inventory_reconciled === true" :to="{ path: '/booking', query: { room: room.name } }" class="resort-link">
              {{ t('Check dates','ពិនិត្យថ្ងៃ') }}
            </NuxtLink>
            <NuxtLink v-else to="/contact" class="resort-link">{{ t('Ask About Availability','សួរអំពីបន្ទប់ទំនេរ') }}</NuxtLink>
          </div>
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped>
.stays-grid { display:grid; gap:var(--card-gap); grid-auto-rows:1fr }
.resort-card { display:flex; flex-direction:column; min-width:0; container-type:inline-size }
.resort-media { position:relative; flex:none; aspect-ratio: 3 / 2 }
.resort-media img { object-position:center 60% }
.rate { position:absolute; left:14px; bottom:14px; display:flex; align-items:center; gap:5px; padding:7px 12px; border-radius:99px; background:var(--resort-surface) ; color:var(--resort-forest);background: color-mix(in srgb, var(--resort-surface) 75%, transparent); font-size:13px; line-height:1.4; font-variant-numeric:tabular-nums }
.rate strong { font-size:19px; font-weight:650 }
.details { padding:clamp(16px,5.5cqw,24px); display:flex; flex:1; flex-direction:column; overflow-wrap:anywhere }
.details h3 {
  font-family:"Cinzel";
  font-size:clamp(18px,5cqw,21px);
  font-weight:600;
  line-height:1.35;
  letter-spacing:-.01em;
  
}

.details :lang(km) { line-height:1.85; letter-spacing:0 }
.details p { font-size:14px; color:var(--resort-muted); margin-bottom:16px; }
svg { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.65; stroke-linecap:round; stroke-linejoin:round }
.actions { margin-top:auto; padding-top:16px; border-top:1px solid var(--resort-line); display:flex; align-items:center; justify-content:space-between; gap:14px }
.actions a { min-height:44px; display:flex; align-items:center; justify-content:center; text-align:center }
.actions .resort-action { gap:10px; padding-inline:15px; white-space:nowrap;border-radius: 999px; font-family: 'playfair display'; }
.actions .resort-link { font-size:14px }
@container (max-width:390px) {
  .actions { flex-direction:column; align-items:stretch; gap:2px; padding-top:12px }
  .details { padding-bottom:8px }
}
@media(min-width:680px) { .stays-grid { grid-template-columns:repeat(2,minmax(0,1fr)) } }
@media(min-width:1024px) { .stays-grid { grid-template-columns:repeat(3,minmax(0,1fr)) } }
.resort-media:focus-visible { outline-offset:-5px }
@media(prefers-reduced-motion:no-preference) {
  .resort-card { transition:box-shadow 360ms ease, transform 360ms var(--settle) }
}
@media(hover:hover) and (prefers-reduced-motion:no-preference) {
  .resort-card:hover { transform:translateY(-2px) }
  .resort-card img { transition:transform 900ms var(--settle) }
  .resort-card:hover img { transform:scale(1.03) }
}
</style>
