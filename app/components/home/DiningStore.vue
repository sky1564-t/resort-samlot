<script setup lang="ts">
import { vHomeReveal } from '~/utils/homeReveal'
const { kh, t } = useResortLanguage()
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { MenuProduct } from '~/types/menuProduct'

const { getRestaurantItems } = useHomeCatalog()
// rank featured items within each collection without changing their ids
const { data: collections, pending, error, refresh } = useLazyAsyncData('home-menu', async () => {
  const menu: MenuProduct[] = await getRestaurantItems()
  return menuCollections(menu).map(group => ({
    ...group,
    products: group.products.sort((a, b) => Number(!!b.is_featured) - Number(!!a.is_featured))
      .slice(0, group.anchor === 'orchard' ? 1 : 4).map(item => ({ ...item, image: item.url || item.media_url || item.image })),
  })).filter(group => group.anchor === 'full-menu' || group.products.length)
})
</script>

<template>
  <div class="dining">
    <div v-if="error" class="resort-wrap showcase">
      <button class="min-h-11 underline" @click="refresh()">Menu unavailable. Try again</button>
    </div>
    <div v-else-if="pending" class="resort-wrap showcase"><MenuProductGrid :products="[]" pending featured /></div>
    <template v-else>
      <template v-for="group in collections" :key="group.anchor">
        <section v-if="group.anchor === 'full-menu'" class="full-menu" aria-labelledby="table-title">
          <div class="resort-wrap table-layout" :class="{ collection: group.products.length > 1, spotlight: group.products.length === 1 }">
            <figure v-home-reveal v-if="group.products.length === 1" class="grove">
              <ResponsiveImage src="/picture/27.jpg" loading="lazy" decoding="async"
                sizes="(min-width:1200px) 460px, (min-width:760px) 36vw, 90vw"
                :alt="t('Golden fruit on the trees at Samlot', 'ផ្លែឈើពណ៌មាសនៅលើដើមនៅសំឡូត')" />
            </figure>
            <header v-home-reveal>
              <p class="eyebrow">{{ t('Dining at Samlot', 'អាហារនៅសំឡូត') }}</p>
              <h2 id="table-title" class="font-['Cinzel',serif]">{{ t('A taste of Samlot', 'រសជាតិនៃសំឡូត') }}</h2>
              <NuxtLink class="resort-action" to="/rooms#full-menu">
                {{ t('Explore Menu', 'មើលមុខម្ហូប') }} <span aria-hidden="true">&rarr;</span>
              </NuxtLink>
            </header>
            <MenuProductGrid v-if="group.products.length" :products="group.products" :pending="false" featured compact-feature />
            <p v-else class="text-resort-muted">{{ t('No dining items are listed at the moment.', 'មិនទាន់មានមុខម្ហូបក្នុងបញ្ជីនៅឡើយទេ។') }}</p>
          </div>
        </section>
        <section v-else class="orchard" aria-labelledby="orchard-title">
          <div class="resort-wrap table-layout spotlight">
            <figure v-home-reveal class="grove">
              <ResponsiveImage src="/picture/f12.jpg" loading="lazy" decoding="async"
                sizes="(min-width:1200px) 460px, (min-width:760px) 36vw, 90vw"
                :alt="t('Freshly picked fruit sorted into crates', 'ផ្លែឈើដែលទើបប្រមូលផលដាក់ក្នុងឡាំង')" />
            </figure>
            <header v-home-reveal>
              <p class="eyebrow">{{ t('Samlot Diamond', 'សំឡូត ដាយមិន') }}</p>
              <h2 id="orchard-title">{{ t('From the orchard','ពីចម្ការ') }}</h2>
              <NuxtLink class="resort-action" to="/rooms#orchard">
                {{ t('Browse Orchard','មើលផលិតផលចម្ការ') }} <span aria-hidden="true">&rarr;</span>
              </NuxtLink>
            </header>
            <MenuProductGrid :products="group.products" :pending="false" featured compact-feature />
          </div>
        </section>
      </template>
    </template>
  </div>
</template>

<style scoped>

.dining { background: var(--resort-sage); color: var(--resort-ink) ; font-family: 'playfair display';}
</style>

<style scoped>

/* keep the menu invitation separate from the featured item */
.full-menu { background:var(--resort-ivory); border-top:1px solid var(--resort-line) }
.table-layout {
  max-width:1152px;
  display:grid;
  grid-template-columns:minmax(0, .85fr) minmax(0, 1.65fr);
  align-items:center;
  gap:clamp(24px,4vw,72px);
  padding-block:clamp(32px,5vw,72px);

}

.eyebrow { font:600 8px var(--font-ui); color:var(--resort-brass,#795621) }
.eyebrow:lang(en) { font-size: 14px; font-weight: 600; text-transform: uppercase;}
.table-layout h2 { margin:8px 0 24px; font-size:clamp(30px,3.3vw,46px); text-wrap:balance; line-height:1.2 }
.table-layout h2:lang(km) { line-height:1.65 }
.table-layout .resort-action { gap:16px ; border-radius: 999px;}
.table-layout :deep(.menu-grid) {
  width:100%; max-width:none; margin:0; grid-template-columns:repeat(2,minmax(0,1fr)); gap:32px;
}
.table-layout :deep(.menu-grid.single) { grid-template-columns:minmax(0,1fr) }
.table-layout :deep(.menu-grid .menu-card) {
  display:grid; grid-template-columns:34% minmax(0,1fr); grid-template-rows:auto auto; align-content:center;
  column-gap:clamp(16px,2vw,32px); background:transparent; border:0; border-radius:0; box-shadow:none;
}
.table-layout :deep(.product-figure) { grid-area:1/1/3/2; align-self:start; min-width:0 }
.table-layout :deep(.product-figure figcaption) {
  margin-top:8px; text-align:center; font:500 14px/1.8 var(--font-ui); color:var(--resort-forest);
}
.table-layout :deep(.menu-grid .photo) {
  width:100%; aspect-ratio:1; overflow:hidden; border-radius:12px;
}
.table-layout :deep(.menu-grid .copy) { align-self:end; padding:0 }
.table-layout :deep(.menu-grid .type-product) { font-size:clamp(18px,1.55vw,23px); font-weight:600; line-height:1.35 }
.table-layout :deep(.menu-grid .label) { display:none }
.table-layout :deep(.menu-grid .description), .table-layout :deep(.menu-grid .translation) {
  font-size:15px; line-height:1.85; display:block; overflow:visible; margin-top:5px;
}
.table-layout :deep(.menu-grid .purchase) {
  align-self:start; flex-direction:row; align-items:center; margin:0; padding:16px 0 0; justify-content:flex-start; gap:20px; flex-wrap:wrap;
}
.table-layout :deep(.menu-grid .buy), .table-layout :deep(.menu-grid .stepper) { width:136px; margin-inline-start:auto }
.table-layout :deep(.menu-grid .buy) { background:transparent; color:var(--resort-forest); border:1px solid var(--resort-control) }
.table-layout :deep(.menu-grid .buy svg) { color:inherit }
.table-layout :deep(.menu-grid .buy:enabled:hover) { background:var(--resort-sage) }
.collection { grid-template-columns:minmax(0,1fr); gap:28px }
.collection header { display:grid; grid-template-columns:1fr auto; align-items:center }
.collection header a { grid-area:1/2/3/3 }
.collection h2 { margin-bottom:0 }
@media(max-width:999px) {
  .table-layout { grid-template-columns:minmax(0,1fr) }
  .table-layout header { display:grid; grid-template-columns:1fr auto; align-items:center }
  .table-layout header a { grid-area:1/2/3/3 }
  .table-layout h2 { margin-bottom:0 }
  .table-layout :deep(.menu-grid) { grid-template-columns:minmax(0,1fr) }
  .table-layout :deep(.menu-grid .menu-card) { grid-template-columns:min(32%,190px) minmax(0,1fr) }
}
@media(min-width:760px) and (max-width:999px) {
  .collection :deep(.menu-grid) { grid-template-columns:repeat(2,minmax(0,1fr)) }
  .collection :deep(.menu-grid .menu-card) { grid-template-rows:auto 1fr auto }
  .collection :deep(.menu-grid .purchase) { grid-area:3/1/4/-1 }
}
@media(max-width:599px) {
  .table-layout header { display:block }
  .table-layout h2 { margin-bottom:16px }
  .table-layout :deep(.menu-grid .menu-card) { grid-template-rows:auto auto; border-top:1px solid var(--resort-line); padding-top:20px }
  .table-layout :deep(.product-figure) { grid-area:1/1 }
  .table-layout :deep(.menu-grid .photo) { aspect-ratio:4/5 }
  .table-layout :deep(.menu-grid .copy) { align-self:center }
  .table-layout :deep(.menu-grid .purchase) { grid-column:1/-1; gap:16px }
}

/* pair the orchard photograph with a small menu selection */
.spotlight { max-width:1080px; grid-template-columns:42% minmax(0,1fr); row-gap:26px }
.grove { grid-area:1/1/3/2; aspect-ratio: 1/1.1; overflow:hidden; border-radius:var(--radius-panel) }
.grove img { width:100%; height:100%; object-fit:cover }
.spotlight header { display:block; align-self:end }
.spotlight h2 { margin-bottom:20px }
.spotlight :deep(.menu-grid.single) { align-self:start; border-top:1px solid var(--resort-line); padding-top:24px }
.spotlight :deep(.menu-grid .menu-card) { grid-template-columns:min(29%,145px) minmax(0,1fr); column-gap:20px }

.table-layout :deep(.menu-grid .inline-stock) {
  display:flex; align-items:center; gap:6px; margin-bottom:6px;
  color:var(--seasonal); font:600 13px/1.6 var(--font-ui);
}
.table-layout :deep(.menu-grid .inline-stock.available) { color:var(--available) }
.table-layout :deep(.menu-grid .available::before) { margin:0 }
.spotlight :deep(.menu-grid .photo) { aspect-ratio:1; align-self:start; border-radius:10px }
.spotlight :deep(.menu-grid .type-product button) { font:600 clamp(18px,1.5vw,22px)/1.35 var(--font-ui); color:var(--resort-forest) }
.spotlight :deep(.menu-grid .translation) { margin-top:4px; font-size:15px; font-weight:500 }
.spotlight :deep(.menu-grid .description) { font-size:14px; line-height:1.9 }
.spotlight :deep(.menu-grid .buy) { background:white; border-color:var(--resort-control) }
.spotlight :deep(.menu-grid .buy:enabled:hover) { background:var(--resort-forest); color:white }
.spotlight :deep(.menu-grid .type-price) { font-size:22px; font-weight:600 }

@media(max-width:999px) {
 .spotlight :deep(.product-figure) { grid-area:1/1 }
 .spotlight :deep(.menu-grid .purchase) { grid-column:1/-1; justify-content:space-between; margin-top:16px; border-top:1px solid var(--resort-line) }
 .spotlight :deep(.menu-grid .menu-card) { column-gap:14px; border:none; padding:0 }
 .grove { aspect-ratio:3/4 }
}
@media(max-width:759px) {
 .spotlight { grid-template-columns:minmax(0,1fr); gap:20px }
 .grove { grid-area:auto; aspect-ratio:16/9 }
 .spotlight :deep(.menu-grid.single) { padding-top:20px }
}
@media(hover:hover) and (prefers-reduced-motion:no-preference) {
  .grove img, .table-layout :deep(.menu-grid img) { transition:transform 900ms var(--settle) }
  .grove:hover img, .table-layout :deep(.menu-grid .menu-card:hover img) { transform:scale(1.03) }
}
@media(prefers-reduced-motion:no-preference) {
  .table-layout :deep(.menu-grid .buy) { transition:transform var(--quick),background-color var(--quick),color var(--quick) }
  .table-layout :deep(.menu-grid .buy:active) { transform:translateY(1px) }
}
.table-layout.spotlight :deep(.menu-grid.single) {
  border: 1px solid var(--resort-control);
  border-color: color-mix(in srgb, var(--resort-forest) 22%, transparent);
  border-radius: var(--radius-panel);
  padding: clamp(12px, 1.5vw, 20px);
}

/* mirror dining while keeping the same reading order on small screens */
@media(min-width:760px) {
  .orchard .spotlight { grid-template-columns:minmax(0,1fr) 42% }
  .orchard .grove { grid-column:2 }
}
</style>

<style scoped>
/* line up the caption and purchase controls when the card has room */
.table-layout :deep(.menu-card) { container-type:inline-size }
@container (min-width: 440px) {
  .table-layout :deep(.product-figure) { display:contents }
  .table-layout :deep(.product-figure figcaption) { grid-area:2/1; align-self:center; margin-top:16px }
  .table-layout :deep(.menu-grid .copy) { grid-area:1/2; align-self:center }
  .table-layout :deep(.menu-grid .purchase) {
    grid-area:2/2;
    align-self:center;
    padding:0;
    margin-top:16px;
    border:0;
  }
}
</style>
