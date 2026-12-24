<script setup lang="ts">
import '~/assets/resort.css'
import '~/assets/typography.css'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import StayPartyPicker from '~/components/rooms/StayPartyPicker.vue'
import type { MenuProduct } from '~/types/menuProduct'
import { resortToday } from '~/utils/stayDates'

definePageMeta({ layout: false })
useHead({ title: 'Samlot Diamond · Design reference', meta: [{ name: 'robots', content: 'noindex,nofollow' }] })
const colors = ['forest', 'botanical', 'gold', 'ivory', 'ink']
const visit = ref('')
const guests = reactive({ adults: 2, children: 0, rooms: 1 })
const today = resortToday()
// replay the isolated menu examples without writing to the cart
const products: MenuProduct[] = [
  { id: 7, name: 'Demo Mango slices (ស្វាយចិត)', category: 'dessert', price: '2.00', image: '/picture/f15.jpg', season_status: null },
  { id: 1, name: 'Fixture fruit (ផ្លែឈើ)', category: 'orchard_retail', price: '2.50', image: '/picture/f8.jpg', season_status: 'in_season' },
  { id: 3, name: 'Fixture harvest', category: 'orchard_harvest', price: '4.00', image: '/picture/f4.jpg', season_status: 'coming_soon' },
].map((item, order) => ({
  ...item, order, description: '', is_featured: false, is_active: true,
  availability: order === 2 ? 'Seasonal' : 'Available', is_orderable: order !== 2,
}))
const states = [
  ...orchardSeasons,
  { label: 'Temporarily unavailable', km: 'ផ្អាកលក់ជាបណ្ដោះអាសន្ន', value: 'paused' },
]
</script>

<template>
  <div lang="en" class="resort-site reference">
    <header>
      <div class="resort-wrap mast">
        <img width="70" height="60" src="/logo/samlot-diamond-logo-v1.webp" alt="Samlot Diamond">
        <span>Design reference</span>
        <a href="#controls">Booking controls ↓</a>
      </div>
    </header>
    <main class="resort-wrap">
      <section class="intro showcase resort-reveal">
        <div>
          <p class="eyebrow">Samlot Diamond Resort</p>
          <h1>Stays in Samlot</h1>
          <p lang="km" class="khmer">ស្នាក់នៅសំឡូត</p>
          <p class="resort-prose">Public interface study · Local fixtures only</p>
          <div class="actions">
            <a class="resort-action" href="#stays">Explore stays</a>
            <a class="resort-action secondary" href="#orchard-study">View orchard</a>
          </div>
        </div>
        <figure class="resort-media">
          <ResponsiveImage src="/picture/21.jpg" alt="Clouds among the hills at sunrise" sizes="(min-width: 1280px) 700px, (min-width: 800px) 50vw, 100vw" loading="eager" />
        </figure>
      </section>
      <ul class="palette" aria-label="Resort colors">
        <li v-for="color in colors" :key="color"><span :style="{ backgroundColor: 'var(--resort-' + color + ')' }" />{{ color }}</li>
      </ul>
      <section id="stays" class="showcase intro">
        <article class="resort-card">
          <div class="resort-media">
            <ResponsiveImage src="/picture/cam2.jpg" alt="Tents on a hillside" sizes="(min-width: 800px) 480px, 100vw" />
          </div>
          <div class="sample">
            <h2 class="type-product">Demo Cloud Cabin</h2>
            <p>2 adults · 1 night</p>
            <strong class="type-price">$80.00 <small>listed rate</small></strong>
            <p class="resort-availability" data-review="unknown">Check dates for availability</p>
          </div>
        </article>
        <div id="controls">
          <div class="collection-heading"><div><p>Accommodation</p><h2>Plan your stay</h2></div></div>
          <div class="fields">
            <label>Guest name<input class="resort-field" autocomplete="off" placeholder="Full name"></label>
            <div>Check-in<ResortDatePicker v-model="visit" label="Check-in" :min-date="today" :reference-date="today" /></div>
            <div>Guests and rooms<StayPartyPicker v-model:adults="guests.adults" v-model:children="guests.children" v-model:rooms="guests.rooms" /></div>
          </div>
          <a href="#orchard-study" class="resort-link">Dining and orchard ↓</a>
        </div>
      </section>
      <section id="orchard-study" class="showcase">
        <div class="collection-heading"><div><p>Dining and orchard</p><h2>From the orchard</h2></div></div>
        <p class="resort-prose mb-5">Sample prices and statuses. Ordering is disabled in this reference.</p>
        <fieldset disabled class="min-w-0"><MenuProductGrid :products="products" :pending="false" /></fieldset>
        <ul class="seasons">
          <li v-for="state in states" :key="state.value" class="resort-availability" :data-review="String(state.value !== 'in_season')">
            {{ state.label }}<span lang="km">{{ state.km }}</span>
          </li>
        </ul>
      </section>
      <section class="showcase">
        <div class="collection-heading"><h2>Guest feedback states</h2></div>
        <div class="collection-grid">
          <p class="resort-state" role="status">No items match your search.</p>
          <p class="resort-state" aria-busy="true">Checking availability…</p>
          <p class="resort-state" role="alert">The menu could not load. Please try again.</p>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
header { color: white; background: var(--action) }
.mast,.actions { display: flex; align-items: center; gap: 14px; flex-wrap: wrap }
.mast { min-height: 78px; padding-block: 10px; font-size: var(--type-nav) }
.mast a { margin-left: auto; color: var(--resort-gold); padding-block: 12px }
.intro { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr); align-items: center; gap: clamp(28px,6vw,88px) }
.eyebrow { display: flex; align-items: center; gap: 12px; color: var(--resort-brass); font-size: var(--type-caption); letter-spacing: .13em; text-transform: uppercase }
.eyebrow::before { content: ''; width: 34px; height: 1px; background: var(--resort-gold) }
h1 { margin-block: 14px 4px }
.khmer { font-size: var(--type-h3); margin-bottom: 20px; color: var(--action-hover) }
.actions { margin-top: 24px }
figure { border-radius: var(--radius-panel) }
.palette,.seasons { display: grid; gap: var(--card-gap); grid-template-columns: repeat(5,minmax(0,1fr)); font-size: var(--type-caption); text-transform: capitalize }
.palette span { display: block; height: 48px; border-radius: var(--radius-control); border: 1px solid var(--resort-line); margin-bottom: 6px }
.sample { padding: var(--card-pad); display: grid; gap: 6px }
.fields { display: grid; gap: 18px; margin-bottom: 16px }
.fields > * { display: grid; gap: 6px; font-weight: 500; font-size: .9375rem }
.seasons { grid-template-columns: repeat(4,1fr); text-transform: none; margin-block: 28px; font-size: 15px }
.seasons span { display: block }
#orchard-study,.showcase:last-child { border-top: 1px solid var(--resort-line) }
@media(max-width:799px){
  .intro { grid-template-columns: minmax(0,1fr) }
  .palette { grid-template-columns: repeat(3,1fr) }
  .seasons { grid-template-columns: 1fr 1fr }
  .mast span { display:none }
}
</style>
