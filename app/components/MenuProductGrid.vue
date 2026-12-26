<script setup lang="ts">
import { vHomeReveal } from '~/utils/homeReveal'
import MenuPurchase from './MenuPurchase.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { MenuProduct } from '~/types/menuProduct'

const props = defineProps<{ products: MenuProduct[], pending: boolean, featured?: boolean, compactFeature?: boolean }>()
const { kh, t, msg, translated } = useResortLanguage()
const { items, addItem, updateQty, removeItem } = useCart()
const announcement = ref('')
// request thumbnail sizes for compact homepage products
const sizes = computed(() => props.compactFeature
  ? '(max-width: 599px) 100px, 180px'
  : props.featured
  ? '(min-width: 1430px) 690px, (min-width: 800px) 49vw, 92vw'
  : '(min-width: 1280px) 288px, (min-width: 1120px) 24vw, (min-width: 900px) 31vw, (min-width: 540px) 47vw, 92vw')

// separate the two scripts for display and keep the full name in the cart
function prepareProduct(item: MenuProduct) {
  const names = item.name.match(/^(.+?)\s*\(([^()]*[\u1780-\u17ff][^()]*)\)\s*$/u)
  const value = String(item.price ?? '').trim() ? Number(item.price) : NaN
  const price = Number.isFinite(value) && value >= 0 ? value : null
  const minimum = Math.max(1, Math.ceil(Number(item.min_order) || 1))
  const sale = menuSale(item)
  const orderable = sale.permitted && price !== null && minimum <= 99
  const status = sale.permitted && !orderable ? 'Unavailable' : sale.label
  const statusKm = sale.permitted && !orderable ? '' : sale.km
  return {
    ...item, categoryKey: item.category, minimum, price, orderable,
    title: names?.[1] || item.name,
    khmer: names?.[2],
    category: item.category?.replace(/_/g, ' '),
    image: item.image || '',
    status, statusKm,
    badgeKm: statusKm || (orderable ? 'មានលក់' : status === 'Seasonal' ? 'តាមរដូវកាល' : 'មិនមានលក់'),
  }
}

type Card = ReturnType<typeof prepareProduct>
const cards = computed(() => props.products.map(prepareProduct))
const quantities = computed(() => new Map(items.value
  .filter(line => line.itemType === 'food')
  .map(line => [String(line.id), line.quantity])))

// read from the unified cart so both grids stay in sync
function quantity(item: Card) {
  return quantities.value.get(String(item.id)) ?? 0
}

// enforce the menu minimum for new orders and allow removal even if sold out
function setQuantity(item: Card, requested: number) {
  const current = quantity(item)
  const next = requested > 0 ? Math.min(99, Math.max(item.minimum, Math.floor(requested))) : 0
  if (next === current || (next > current && !item.orderable)) return
  if (!next) removeItem(item.id)
  else if (current) updateQty(item.id, next - current)
  else if (item.price !== null) addItem({
    id: item.id, name: item.name, itemType: 'food', category: item.categoryKey, quantity: next,
    price: item.price, image: item.image, lead_time: item.lead_time || item.leadTime,
  })
  announcement.value = item.name + ' · ' + quantity(item) + ' in cart'
}

const preview = ref<HTMLDialogElement>()
const selectedId = ref<Card['id']>()
// use the latest availability when the menu refreshes with a preview open
const selected = computed(() => cards.value.find(card => card.id === selectedId.value))
// close the preview if a product disappears from the public menu
watch(selected, current => {
  if (!current) preview.value?.close()
})

// open the native dialog after its product details are rendered
async function inspect(item: Card) {
  selectedId.value = item.id
  await nextTick()
  preview.value?.showModal()
}
</script>

<template>
  <span class="sr-only" role="status">{{ announcement }}</span>
  <div class="menu-grid" :class="{ featured, single: cards.length === 1, pair: cards.length === 2, trio: cards.length === 3 }" :aria-busy="pending">
    <template v-if="pending">
      <div v-for="n in featured ? 3 : 4" :key="n" class="skeleton motion-safe:animate-pulse" />
    </template>
    <template v-else>
      <article v-home-reveal="!!compactFeature" v-for="item in cards" :key="item.id" class="menu-card">
        <figure :class="compactFeature ? 'product-figure' : 'contents'">
          <button class="photo" type="button" :aria-label="'Quick view: ' + item.name" @click="inspect(item)">
            <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 18h20M4 15a8 8 0 0 1 16 0ZM12 7V4m-2 0h4"/></svg>
            <ResponsiveImage v-if="item.image" :src="item.image" :variants="item.image_variants"
              :sizes="sizes" alt="" loading="lazy" decoding="async" />
            <span v-if="!compactFeature" class="badges">
              <span class="status" :class="{ available: item.orderable }" :lang="kh ? 'km' : 'en'">
                <svg v-if="item.orderable" aria-hidden="true" viewBox="0 0 20 20" class="stock-check">
                  <circle cx="10" cy="10" r="9" fill="currentColor" stroke="none" />
                  <path d="m6 10 2.7 2.7L14 7.4" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none" />
                </svg>
                {{ t(item.status, item.badgeKm) }}
              </span>
            </span>
            <span v-if="!compactFeature" class="peek">{{ msg('QuickView') }}</span>
          </button>
          <figcaption v-if="compactFeature && item.khmer" lang="km">{{ item.khmer }}</figcaption>
        </figure>
        <div class="copy">
          <span v-if="compactFeature" class="inline-stock" :class="{ available: item.orderable }">
            {{ t(item.status, item.statusKm || (item.orderable ? 'មានលក់' : 'មិនមានលក់')) }}
          </span>
          <span v-if="item.category" class="label" :lang="contentLanguage(translated(item.category))">{{ translated(item.category) }}</span>
          <h3 class="type-product" :lang="contentLanguage(item.title)"><button type="button" class="text-left" @click="inspect(item)">{{ item.title }}</button></h3>
          <p v-if="item.khmer && !compactFeature" lang="km" class="translation">{{ item.khmer }}</p>
          <p v-if="item.description" :lang="contentLanguage(item.description)" class="description line-clamp-2">{{ item.description }}</p>
          <p v-if="item.lead_time || item.leadTime" class="lead" lang="km">កុម្មង់មុន: {{ item.lead_time || item.leadTime }}</p>
        </div>
        <MenuPurchase :item="item" :quantity="quantity(item)" @change="setQuantity(item, $event)" />
      </article>
    </template>
  </div>
  <dialog class="dish-preview" ref="preview" aria-labelledby="dish-title" @close="selectedId = undefined"
    @click.self="preview?.close()">
    <article v-if="selected" class="menu-card detail">
      <button class="close" type="button" :aria-label="msg('CloseQuickView')" autofocus @click="preview?.close()">&times;</button>
      <ResponsiveImage v-if="selected.image" :src="selected.image" :variants="selected.image_variants"
        sizes="(max-width:600px) 94vw, 520px" :alt="selected.name" loading="eager" />
      <div class="copy">
        <span class="label" :lang="contentLanguage(translated(selected.category))">{{ translated(selected.category) }}</span>
        <h3 id="dish-title" class="type-product" :lang="contentLanguage(selected.title)">{{ selected.title }}</h3>
        <p v-if="selected.khmer" class="translation" lang="km">{{ selected.khmer }}</p>
        <p class="status" :class="{ available: selected.orderable }">{{ selected.status }}<small v-if="selected.statusKm" lang="km" class="block font-normal leading-relaxed">{{ selected.statusKm }}</small></p>
        <p v-if="selected.description" class="description whitespace-pre-line" :lang="contentLanguage(selected.description)">{{ selected.description }}</p>
        <p v-if="selected.lead_time || selected.leadTime" class="lead">{{ selected.lead_time || selected.leadTime }}</p>
        <p v-if="selected.minimum > 1" class="lead">Minimum order: {{ selected.minimum }}</p>
      </div>
      <MenuPurchase :item="selected" :quantity="quantity(selected)" @change="setQuantity(selected, $event)" />
    </article>
  </dialog>
</template>

<style scoped>
.menu-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  grid-auto-rows: auto;
  gap: var(--card-gap);
  font-family: 'playfair_display';
}
.menu-card, .skeleton {
  --pad: clamp(12px, 1.25vw, 18px);
  --type-product: 18px;
  --type-price: 20px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  overflow-wrap: anywhere;
  background: var(--resort-surface);
  border: 1px solid var(--resort-line);
  border-radius: var(--radius-panel);
}
.skeleton { aspect-ratio: 1 / 1.1 }
.photo {
  position: relative;
  display: grid;
  place-items: center;
  aspect-ratio: var(--product-ratio);
  background: var(--resort-sage);
  color: var(--resort-muted);
}
.photo img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
.photo img:not([src]) { display: none }
svg { width: 16px; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; fill: none }
.photo svg { width: 36px; stroke-width: 1.2 }
.badges { position: absolute; inset: 10px 10px auto; display: flex; flex-wrap: wrap; gap: 4px }
.badges .status {
  display: inline-flex;
  align-items: center;
  max-width: 100%;
  overflow-wrap: anywhere;
  padding: 3px 10px;
  font: 600 12px/1.6 var(--font-ui);
  border-radius: 999px;
  background: rgb(255 255 255 / 96%);
  box-shadow: 0 1px 5px #10382e24;
}
.badges .available {
  gap: 6px;
  padding: 4px 10px 4px 7px;
  border: 1px solid #ffffffab;
  border-radius: 8px;
  background: var(--resort-sage);
  color: var(--resort-forest);
}
.badges .available::before { content: none }
.badges .stock-check { width: 15px; height: 15px; flex: none; color: var(--available) }

.status { margin-left: auto; background: var(--resort-surface); color: var(--seasonal) }
.available { color: var(--available) }
.available::before { content: ''; display: inline-block; width: 6px; height: 6px; background: currentColor; border-radius: 50%; margin: 0 5px 1px 0 }
.copy { padding: 12px var(--pad) 0 }
.label { display: block; font-size: 12px; color: var(--resort-muted); text-transform: capitalize; margin-bottom: 3px }
.menu-card .translation, .menu-card .description { font: 400 14px/1.5 var(--font-ui); margin-top: 5px }
.translation { color: var(--resort-ink) }
.description { color: var(--resort-muted) }
.lead { font-size: var(--type-caption); margin-top: 4px }
@media (hover: hover) {
  .menu-card:hover { box-shadow: var(--lift-shadow) }

}
@media (prefers-reduced-motion: no-preference) {
  .menu-card { transition: box-shadow .2s }

}
@media (min-width: 1120px) { .menu-grid:not(.featured,.trio,.pair,.single) { grid-template-columns: repeat(4, minmax(0, 1fr)) } }
@media (min-width: 360px) and (max-width: 899px) { .menu-grid { grid-template-columns: repeat(2, minmax(0, 1fr)) } }
@media (max-width: 359px) { .menu-grid { grid-template-columns: minmax(0, 1fr); grid-auto-rows: auto } }
@media (max-width: 580px) {
  .menu-card { --pad: 10px }
  .badges { inset: 6px 6px auto }
  .badges .status { padding: 3px 8px }
}
.menu-grid.single { grid-template-columns: minmax(0, 420px); justify-content: center }
@media(min-width:900px) { .menu-grid.pair { grid-template-columns: repeat(2,minmax(0,440px)); justify-content: center } }
.photo { width: 100%; overflow: hidden }
.photo:focus-visible { outline: 3px solid var(--resort-gold); outline-offset: -4px }
.peek { position: absolute; bottom: 10px; right: 10px; border-radius: 20px; padding: 6px 12px; background: var(--resort-forest); color: white; font-size: 13px; opacity: 0 }
.photo:hover .peek, .photo:focus-visible .peek { opacity: 1 }
@media(prefers-reduced-motion:no-preference) {
  .photo img, .peek { transition: transform var(--glide),opacity var(--quick) }
  .photo:hover img { transform: scale(1.025) }

}

.skeleton { background: linear-gradient(white 55%,var(--resort-ivory) 55%) }
:global(html:has(dialog.dish-preview[open])) { overflow: hidden }
dialog { margin: auto; border-radius: var(--radius-panel); width: min(92vw,520px); max-height: 90dvh; background: var(--resort-surface); color: var(--resort-ink); padding: 0 }
dialog::backdrop { background: rgb(5 30 25 / .65) }
.detail { --pad: 20px; border: none }
.detail > img { width: 100%; max-height: 38dvh; object-fit: cover }
.detail .copy { padding-top: 20px }
.detail .status { margin-top: 8px; font-size: 14px }
.detail .label { padding-right: 40px }
.close { position: absolute; top: 10px; right: 10px; width: 44px; height: 44px; border-radius: 50%; background: var(--resort-surface); font-size: 24px; box-shadow: 0 2px 10px #0002 }
</style>
