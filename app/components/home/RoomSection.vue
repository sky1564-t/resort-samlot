<!-- app/components/home/RoomSection.vue -->
<script setup lang="ts">
import { vHomeReveal } from '~/utils/homeReveal'
const { t } = useResortLanguage()
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'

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
const icons = {
  guests: 'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M16 4a4 4 0 0 1 0 7.5M17 14a5 5 0 0 1 5 5v2',
  bed: 'M3 6v14m18 0v-7a4 4 0 0 0-4-4h-4v6M3 15h18M8 8a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5',
  area: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6M8 16l8-8m-4 0h4v4m-4 4H8v-4',
  wifi: 'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8 16a6 6 0 0 1 8 0M12 20h.01',
  view: 'M2 19 10 5l5 9 3-5 5 10zM7 10l3 2 2-2',
  breakfast: 'M4 7h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 8h2a3 3 0 0 1 0 6h-2M2 21h18M8 2v2m5-2v2',
  other: 'm4 12 5 5L20 6',
}

// preserve original names for routing and change only lowercase initials on display
function displayName(name: string) {
  // leave acronyms and khmer spelling intact
  return name.replace(/\b[a-z]/g, letter => letter.toUpperCase())
}

// keep adult and child limits distinct and show only amenities supplied by the listing
function features(room: Room) {
  const facts: { icon: keyof typeof icons, text: string }[] = []
  const { max_adults: adults, max_children: children } = room
  const capacity = []
  if (adults) capacity.push(t(adults + (adults === 1 ? ' adult' : ' adults'), 'មនុស្សធំ ' + adults))
  if (children) capacity.push(t(children + (children === 1 ? ' child' : ' kids'), 'កុមារ ' + children))
  if (capacity.length) facts.push({ icon: 'guests', text: capacity.join(' + ') })
  if (room.bed_type) facts.push({ icon: 'bed', text: room.bed_type.toLowerCase() === 'king bed' ? t('King bed', 'គ្រែធំ King') : room.bed_type })
  if (room.size_sqm) facts.push({ icon: 'area', text: room.size_sqm + ' m²' })
  for (const text of Array.isArray(room.amenities) ? room.amenities : []) {
    if (!text?.trim()) continue
    switch (text.trim().toLowerCase()) {
      case 'free wifi': facts.push({ icon: 'wifi', text: t('Free WiFi', 'វ៉ាយហ្វាយឥតគិតថ្លៃ') }); break
      case 'wifi': facts.push({ icon: 'wifi', text: 'WiFi' }); break
      case 'mountain view': facts.push({ icon: 'view', text: t('Mountain view', 'ទេសភាពភ្នំ') }); break
      case 'breakfast': facts.push({ icon: 'breakfast', text: t('Breakfast', 'អាហារពេលព្រឹក') }); break
      default: facts.push({ icon: 'other', text })
    }
  }
  return facts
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
          <ul>
            <li v-for="(fact, index) in features(room)" :key="index">
              <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[fact.icon]" /></svg>
              <span :lang="contentLanguage(fact.text)">{{ fact.text }}</span>
            </li>
          </ul>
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
.rate { position:absolute; left:14px; bottom:14px; display:flex; align-items:center; gap:5px; padding:7px 12px; border-radius:7px; background:var(--resort-surface); color:var(--resort-forest); font-size:13px; line-height:1.4; font-variant-numeric:tabular-nums }
.rate strong { font-size:19px; font-weight:650 }
.details { padding:clamp(16px,5.5cqw,24px); display:flex; flex:1; flex-direction:column; overflow-wrap:anywhere }
.details h3 {
  font-family:var(--font-ui);
  font-size:clamp(18px,5cqw,21px);
  font-weight:600;
  line-height:1.35;
  letter-spacing:-.01em;
}
.details ul { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px 12px; margin:16px 0 20px }
.details li { display:flex; align-items:flex-start; gap:8px; font-size:clamp(13px,3.6cqw,15px); line-height:1.55; color:var(--resort-ink) }
.details :lang(km) { line-height:1.85; letter-spacing:0 }
.details p { font-size:14px; color:var(--resort-muted); margin-bottom:16px }
svg { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.65; stroke-linecap:round; stroke-linejoin:round }
li svg { color:var(--resort-botanical); margin-top:2px }
.actions { margin-top:auto; padding-top:16px; border-top:1px solid var(--resort-line); display:flex; align-items:center; justify-content:space-between; gap:14px }
.actions a { min-height:44px; display:flex; align-items:center; justify-content:center; text-align:center }
.actions .resort-action { gap:10px; padding-inline:15px; white-space:nowrap }
.actions .resort-link { font-size:14px }
@container (max-width:390px) {
  .actions { flex-direction:column; align-items:stretch; gap:2px; padding-top:12px }
  .details { padding-bottom:8px }
}
@container (max-width:350px) {
  .details li { gap:5px }
  .details ul { column-gap:6px }
  li svg { width:16px; height:16px }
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
