<script setup lang="ts">
const { kh, t } = useResortLanguage()
import StayPartyPicker from '~/components/rooms/StayPartyPicker.vue'
import { addStayDays, resortToday, stayNights } from '~/utils/stayDates'

const today = ref(resortToday())
const search = reactive({ start: today.value, end: addStayDays(today.value, 1), adults: 2, children: 0, rooms: 1 })
const incoming = useState<typeof search | null>('home-stay-search', () => null)
const nights = computed(() => stayNights(search.start, search.end))
const valid = computed(() => search.start >= today.value && nights.value >= 1 && nights.value <= 90)
const busy = ref(false)
const error = ref('')

// keep a valid departure when the arrival changes
watch(() => search.start, start => {
  if (!valid.value) search.end = addStayDays(start, 1)
})

// let the existing room search check inventory and price the chosen stay
async function submit() {
  today.value = resortToday()
  if (busy.value || !valid.value) return
  busy.value = true
  error.value = ''
  incoming.value = { ...search }
  try {
    const failure = await navigateTo('/rooms#accommodations')
    if (failure) throw failure
  } catch {
    incoming.value = null
    error.value = 'Unable to open rooms. Please try again.'
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="resort-wrap booking-panel ">
    <nav aria-label="Plan your visit">
      <a href="#stay-fields" aria-current="true">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 19V6m0 8h18v5M6 14V9h5v5m2 0V9h5a3 3 0 0 1 3 3v2"/></svg>
        {{ t('Book a stay','កក់ការស្នាក់នៅ') }}
      </a>
      <NuxtLink to="/rooms#full-menu" prefetch-on="interaction">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 3v6q3 4 6 0V3M7 3v18M19 21V3q-5 2-5 11h5"/></svg>
        {{ t('Dining','អាហារ') }}
      </NuxtLink>
      <span aria-live="polite">{{ valid ? nights + t(nights === 1 ? ' night' : ' nights',' យប់') : t('Select dates','ជ្រើសថ្ងៃ') }}</span>
    </nav>
    <form id="stay-fields" aria-label="Search stays" @submit.prevent="submit">
      <div class="field">
        <span>{{ t('Check-in','ថ្ងៃចូល') }}</span>
        <ResortDatePicker v-model="search.start" :label="t('Check-in','ថ្ងៃចូល')" :min-date="today" :reference-date="today"
          :range-start="search.start" :range-end="search.end" />
      </div>
      <div class="field">
        <span>{{ t('Check-out','ថ្ងៃចេញ') }}</span>
        <ResortDatePicker v-model="search.end" :label="t('Check-out','ថ្ងៃចេញ')" align="right" :reference-date="today"
          :min-date="addStayDays(search.start, 1)" :max-date="addStayDays(search.start, 90)"
          :range-start="search.start" :range-end="search.end" />
      </div>
      <div class="field party">
        <span>{{ t('Guests & rooms','ភ្ញៀវ និងបន្ទប់') }}</span>
        <StayPartyPicker v-model:adults="search.adults" v-model:children="search.children" v-model:rooms="search.rooms" />
      </div>
      <button class="search-action" type="submit" :disabled="!valid || busy">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
        {{ busy ? t('Searching…','កំពុងស្វែងរក…') : t('Check availability','ពិនិត្យបន្ទប់ទំនេរ') }}
      </button>
    </form>
    <p v-if="!valid || error" role="alert">{{ error || 'Choose a check-in from today in Cambodia and a stay of 1 to 90 nights.' }}</p>
  </div>
</template>

<style scoped>
.booking-panel {
  position: relative;
  z-index: 30;
  margin-top: clamp(14px, 1.5vw, 24px);
  background: var(--resort-surface);
  color: var(--resort-forest);
  border-radius: 32px;
  padding: 0 clamp(14px, 2vw, 32px) 24px;
  box-shadow: 0 14px 40px #112c211a, 0 2px 6px #112c210a;
  font-family: 'Playfair Display';
  
}
nav, nav a, .search-action { display: flex; align-items: center; gap: 9px }
nav { gap: clamp(14px, 3vw, 36px); border-bottom: 1px solid var(--resort-line) ; padding-top: 10px; }
nav a { min-height: 58px; font-size: 15px; font-weight: 600; color: var(--resort-muted); border-bottom: 3px solid transparent }
nav a[aria-current], nav a:hover { border-color: var(--resort-gold); color: var(--resort-forest) }
nav span { margin-left: auto; font-size: 13px; white-space: nowrap; font-weight: 600 }
svg { width: 19px; height: 19px; fill: none; stroke: currentColor; stroke-width: 1.7; stroke-linecap: round; stroke-linejoin: round }
form { display: grid; grid-template-columns: 1fr 1fr 1.2fr auto; gap: 16px; align-items: end; padding-top: 18px; scroll-margin-top: 120px }
.field { min-width: 0 }
.field > span { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px ; margin-left: 12px; }
.field :deep(> div > button) { height: 52px; border: 1px solid var(--resort-line); border-radius: 999px; color: var(--resort-forest); padding: 0 13px }
.field :deep(> div > button:hover) { border-color: var(--resort-forest) }
.field :deep([role=group]) { top: auto; bottom: calc(100% + 10px); max-height: 58svh; overflow: auto; width: min(320px, 100vw - 60px) }
.search-action { justify-content: center; height: 52px; padding: 0 22px; border-radius: 999px; background: var(--resort-forest); color: white; font-size: 14px; font-weight: 600 }
.search-action svg { color: var(--resort-gold) }
.search-action:hover { background: var(--resort-mountain) }
.search-action:disabled { opacity: .6 }
p { margin-top: 10px; color: #992d25; font-size: 14px }
@media (prefers-reduced-motion: no-preference) {
  nav a, .search-action { transition: background-color .2s, border-color .2s, color .2s }
}
@media (max-width: 980px) {
  form { grid-template-columns: repeat(2,minmax(0,1fr)) }
  .party :deep([role=group]) { left: 0; right: auto }
}
@media (max-width: 620px) {
  .booking-panel { padding-bottom: 14px }
  nav, form { gap: 10px }
  nav a { font-size: 13px; min-height: 50px; gap: 5px }
  nav span { font-size: 12px }
  .party, .search-action { grid-column: 1 / -1 }
  .field :deep(> div > button) { padding: 0 7px; gap: 3px; height: 46px }
  .field :deep(> div > button span) { font-size: 13px }
}
@media (max-width: 385px) {
  nav svg, .field:not(.party) :deep(> div > button svg) { display: none }
}
</style>

<style scoped>

#stay-fields { scroll-margin-top: 100px }
.booking-panel nav a { min-height:44px }
.booking-panel { box-shadow: 0 8px 32px #103c3012 }

</style>
