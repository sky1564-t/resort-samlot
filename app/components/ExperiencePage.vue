<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { vHomeReveal } from '~/utils/homeReveal'
import type { Experience } from '~/types/experience'
import type { MenuProduct } from '~/types/menuProduct'

useHead({ title: 'Samlot Guide | Samlot Diamond Resort' })
const { t, kh } = useResortLanguage()
const { getHeroByPage, getExperiences, getRestaurantItems } = useApi()

// load independent public content together
const [banner, records, menu] = await Promise.all([
  useAsyncData('hero-experiences', () => getHeroByPage('experiences')),
  useAsyncData<Experience[]>('public-experiences', () => getExperiences()),
  useAsyncData<MenuProduct[]>('guide-menu', () => getRestaurantItems()),
])
const hero = banner.data
const stays = '/rooms#accommodations'
const dining = '/rooms#full-menu'
const orchard = '/rooms#orchard'

// use the same active products as the storefront for catalogue photos
function productPhoto(destination: string) {
  const group = menuCollections(menu.data.value || []).find(section => '/rooms#' + section.anchor === destination)
  const item = group?.products.find(product => product.url || product.media_url || product.image)
  return { image: item?.url || item?.media_url || item?.image, variants: item?.image_variants }
}

// keep translations for the original guide copy without replacing edited cms text
const originals = [
  ['Nature Retreat', '31', 'Disconnect from busy city life and reconnect with nature.', 'សម្រាកក្នុងធម្មជាតិ', 'ចាកឆ្ងាយពីភាពមមាញឹកក្នុងទីក្រុង ហើយផ្សារភ្ជាប់ជាមួយធម្មជាតិ។'],
  ['Swimming Pool', 'p1', 'Relax beside the pool while enjoying mountain views.', 'អាងហែលទឹក', 'សម្រាកក្បែរអាងហែលទឹក និងគយគន់ទេសភាពភ្នំ។'],
  ['Restaurant Dining', '', 'Enjoy local and international cuisine prepared fresh daily.', 'អាហារនៅភោជនីយដ្ឋាន', 'រីករាយជាមួយម្ហូបក្នុងស្រុក និងអន្តរជាតិដែលចម្អិនស្រស់ៗរាល់ថ្ងៃ។'],
  ['Family Activities', '22', 'Fun activities designed for families and groups.', 'សកម្មភាពគ្រួសារ', 'សកម្មភាពកម្សាន្តសម្រាប់គ្រួសារ និងក្រុម។'],
  ['Photography Tours', '18', 'Capture beautiful landscapes, sunsets and natural scenery.', 'ដំណើរថតរូប', 'ផ្ដិតយកទេសភាពធម្មជាតិ និងសម្រស់ថ្ងៃលិច។'],
  ['Mountain Exploration', '19', 'Explore trails and discover the beauty of Samlot.', 'ដំណើរស្វែងយល់ពីភ្នំ', 'ស្វែងយល់ពីផ្លូវលំ និងសម្រស់សំឡូត។'],
] as const

// retain the existing fallback when there are no published guides
const guides = computed(() => {
  const published = (records.data.value || []).filter(item => item.is_active !== false)
  const entries: (Pick<Experience, 'title' | 'image' | 'description' | 'image_variants'> & { id?: number })[] = published.length
    ? published.sort((a, b) => a.order - b.order)
    : originals.map(([title, photo, description]) => ({
        title, description, image: photo ? '/picture/' + photo + '.jpg' : '',
      }))
  const food = productPhoto(dining)
  const fruit = productPhoto(orchard)
  // preserve the original identity and use only known destinations
  const cards = entries.map(item => {
    const copy = originals.find(row => row[0] === item.title)
    const meal = item.title === 'Restaurant Dining'
    const harvest = item.title === 'Seasonal Orchard'
    const photo = harvest ? fruit : undefined
    const useMenu = photo?.image && !item.image
    const to = meal ? dining : harvest ? orchard : item.title === 'Photography Tours' ? '/gallery'
      : item.title === 'Swimming Pool' || !copy ? '/contact' : stays
    return {
      key: 'id' in item ? String(item.id) : item.title,
      title: copy ? t(item.title, copy[3]) : item.title,
      description: copy && copy[2] === item.description ? t(item.description, copy[4]) : item.description,
      image: meal ? food.image || '/picture/f5.jpg' : useMenu ? photo.image : item.image,
      variants: meal ? food.variants : useMenu ? photo.variants : item.image_variants,
      to,
    }
  })
  if (fruit.image && !cards.some(card => card.to === orchard)) {
    cards.push({
      key: 'orchard', title: t('Seasonal Orchard', 'ចម្ការតាមរដូវកាល'),
      description: t('Browse the harvest and check what’s in season before you visit.', 'មើលផលដំណាំ និងពិនិត្យមើលផ្លែឈើតាមរដូវមុនពេលមកលេង។'),
      image: fruit.image, variants: fruit.variants, to: orchard,
    })
  }
  return cards
})

// describe the destination before the visitor follows a link
function action(path: string) {
  if (path === dining) return t('Explore menu', 'មើលមុខម្ហូប')
  if (path === orchard) return t('Browse orchard', 'មើលផលចម្ការ')
  if (path === '/gallery') return t('View gallery', 'មើលរូបភាព')
  if (path === '/contact') return t('Ask our team', 'សួរក្រុមការងារ')
  return t('Explore stays', 'មើលកន្លែងស្នាក់នៅ')
}

// use native anchors with optional smooth scrolling and keyboard focus
function explore(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const target = document.getElementById('samlot-guide')
  if (!target) return
  event.preventDefault()
  target.focus({ preventScroll: true })
  target.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
}
</script>

<template>
  <div class="guide" :lang="kh ? 'km' : 'en'">
    <section class="intro text-white">
      <ResponsiveImage :src="hero?.background_image || '/picture/h1.jpeg'" :variants="hero?.image_variants"
        fallback="/picture/h1.jpeg" alt="" sizes="100vw" loading="eager" fetchpriority="high" />
      <div class="wrap">
        <p class="guide-label">{{ hero?.eyebrow || t('Discover Samlot', 'ស្វែងយល់ពីសំឡូត') }}</p>
        <h1 class="text-white">{{ hero?.title === 'Samlot Guide' ? t('Samlot Guide', 'មគ្គុទ្ទេសក៍សំឡូត') : hero?.title || t('Experience the Beauty of Samlot', 'ស្វែងយល់ពីសម្រស់សំឡូត') }}</h1>
        <p class="lead">{{ hero?.description || t('From misty mountain mornings to the orchard harvest, find your way around Samlot Diamond.', 'ពីព្រឹកព្រលឹមលើភ្នំដែលគ្របដណ្ដប់ដោយអ័ព្ទ ដល់ការប្រមូលផលក្នុងចម្ការ សូមស្វែងយល់ពីសំឡូត ដាយមិន។') }}</p>
        <div class="actions">
          <a href="#samlot-guide" @click="explore">{{ t('Explore experiences', 'មើលបទពិសោធន៍') }} <span aria-hidden="true">↓</span></a>
          <NuxtLink to="/booking">{{ t('Plan your stay', 'រៀបចំការស្នាក់នៅ') }}</NuxtLink>
        </div>
      </div>
      <svg aria-hidden="true" viewBox="0 0 1440 60" preserveAspectRatio="none">
        <path fill="currentColor" opacity=".28" d="M0 4 Q300 80 670 32T1440 20V60H0Z"/>
        <path fill="currentColor" d="M0 22 C340 0 370 85 750 34S1170 90 1440 14V60H0Z"/>
      </svg>
    </section>
    <nav class="wrap rail" :aria-label="t('Explore Samlot', 'ស្វែងយល់ពីសំឡូត')">
      <a href="#samlot-guide" @click="explore">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M8 25C-2 6 21 10 27 3c2 20-8 26-19 22ZM4 30l16-16"/></svg>
        {{ t('Nature & relaxation', 'ធម្មជាតិ និងការសម្រាក') }}<small>{{ t('Guide highlights', 'បទពិសោធន៍ពិសេស') }}</small>
      </a>
      <NuxtLink to="/gallery">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="m2 26 11-19 7 12 4-7 7 14H2Zm7-12 4 2 4-2"/><circle cx="23" cy="6" r="3"/></svg>
        {{ t('Scenic views', 'ទេសភាព') }}<small>{{ t('Resort gallery', 'កម្រងរូបភាព') }}</small>
      </NuxtLink>
      <NuxtLink :to="dining">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M4 3v9q5 7 10 0V3M9 3v26M27 29V3q-7 3-6 15h6"/></svg>
        {{ t('Local dining', 'អាហារក្នុងស្រុក') }}<small>{{ t('Food and drinks', 'ម្ហូប និងភេសជ្ជៈ') }}</small>
      </NuxtLink>
      <NuxtLink :to="orchard">
        <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29V16m0 6-5-5m5 2 5-5M9 23c-7 0-8-8-4-11q0-6 6-6c1-6 11-5 11 2q6 0 5 6c6 6-1 11-6 9"/></svg>
        {{ t('Seasonal orchard', 'ចម្ការតាមរដូវកាល') }}<small>{{ t('Fruit and harvests', 'ផ្លែឈើ និងផលដំណាំ') }}</small>
      </NuxtLink>
    </nav>
    <section id="samlot-guide" class="wrap highlights" tabindex="-1">
      <header v-home-reveal>
        <p class="guide-label">{{ t('Explore Samlot', 'ស្វែងយល់ពីសំឡូត') }}</p>
        <h2>{{ t('Guide highlights', 'បទពិសោធន៍ពិសេស') }}</h2>
      </header>
      <div class="stories">
        <article v-for="(card, i) in guides" :key="card.key" v-home-reveal
          :class="{ feature: i < 2 || (i === guides.length - 1 && i % 2 === 0), reverse: i === 1 }"
          :style="{ '--delay': i > 1 && i % 2 ? '100ms' : '0ms' }">
          <div v-if="card.image" class="frame">
            <ResponsiveImage :src="card.image" :variants="card.variants" alt="" loading="lazy" decoding="async"
              sizes="(min-width:1200px) 680px, (min-width:760px) 54vw, 92vw" />
          </div>
          <div class="copy">
            <h3 :lang="contentLanguage(card.title)">{{ card.title }}</h3>
            <p :lang="contentLanguage(card.description)">{{ card.description }}</p>
            <NuxtLink :to="card.to">{{ action(card.to) }} <span aria-hidden="true">→</span></NuxtLink>
          </div>
        </article>
      </div>
    </section>
    <section class="closing text-white">
      <ResponsiveImage src="/picture/33.jpg" alt="" loading="lazy" sizes="100vw" />
      <div class="wrap">
        <h2 class="text-white">{{ t('Make Samlot your next escape', 'សូមជ្រើសរើសសំឡូតសម្រាប់ដំណើរបន្ទាប់') }}</h2>
        <p>{{ t('Find a place to stay or ask our team about your visit.', 'ជ្រើសរើសកន្លែងស្នាក់នៅ ឬសួរក្រុមការងារអំពីដំណើររបស់អ្នក។') }}</p>
        <div class="actions">
          <NuxtLink :to="stays">{{ t('Explore accommodation', 'មើលកន្លែងស្នាក់នៅ') }}</NuxtLink>
          <NuxtLink to="/contact">{{ t('Contact our team', 'ទាក់ទងក្រុមការងារ') }}</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.guide { background:var(--resort-ivory); color:var(--resort-ink); overflow:clip; overflow-wrap:anywhere; line-height:1.65 }
.guide:lang(km) { line-height:1.85 }
.wrap { width:min(90%,1200px); margin:auto; position:relative }
.intro,.closing { position:relative; overflow:hidden; background:var(--resort-forest) }
.intro { display:grid; min-height:clamp(540px,72svh,790px); padding:134px 0 90px }
.intro img,.closing img,.intro::before,.closing::before { position:absolute; inset:0; width:100%; height:100%; object-fit:cover }
.intro::before,.closing::before { content:""; z-index:1; background:linear-gradient(90deg,#042827ed, #062828a8 38%,transparent 82%),linear-gradient(#04282780,transparent 30%) }
.intro .wrap,.closing .wrap { z-index:2 }
.intro > svg { position:absolute; bottom:-1px; color:var(--resort-ivory); width:100%; height:clamp(22px,4vw,64px); z-index:2 }
.guide-label { font:600 13px/1.8 var(--font-ui); color:#f2d593; display:flex; align-items:center; gap:16px }
.guide-label:lang(en) { text-transform:uppercase; letter-spacing:.18em }
.guide-label::before,header .guide-label::after { content:""; height:1px; width:50px; background:currentColor }
.intro .guide-label { gap:12px }
.intro .guide-label::before { width:32px; height:2px }
.guide .intro h1 { font:500 clamp(38px,5vw,72px)/1.12 var(--font-hero); max-width:17ch; text-wrap:balance; margin:16px 0 20px }
.guide .intro h1:lang(km) { line-height:1.65; max-width:700px; font-size:clamp(32px,4vw,56px) }
.lead { max-width:49ch; text-wrap:pretty; font-size:clamp(16px,1.34vw,19px) }
.actions { display:flex; flex-wrap:wrap; gap:14px; margin-top:28px }
.actions a,.copy a { display:inline-flex; align-items:center; justify-content:center; gap:12px; font-weight:600; font-size:15px; min-height:46px }
.actions a { border:1px solid #ffffffbd; padding:12px 22px; border-radius:10px; background:#052c2966; color:white }
.actions a:first-child { color:#102920; background:#e9c57e; border-color:transparent }
.actions a:hover { background:white; color:var(--resort-forest) }
.guide a:focus-visible { outline:3px solid var(--resort-gold) !important; outline-offset:4px }
.rail { display:grid; grid-template-columns:repeat(4,1fr); padding:36px 0; border-bottom:1px solid var(--resort-line) }
.rail a { text-align:center; font-weight:600; color:var(--resort-forest); position:relative; padding:4px 8px }
.rail a+a::before { content:""; position:absolute; left:0; top:22%; height:56%; width:1px; background:var(--resort-gold) }
.rail svg { width:32px; height:32px; display:block; margin:0 auto 10px; fill:none; stroke:#956220; stroke-width:1.7; stroke-linecap:round; stroke-linejoin:round }
.rail small { display:block; font-weight:400; color:#52645a; font-size:14px }
.highlights { padding:clamp(38px,5vw,80px) 0; scroll-margin-top:76px; outline:none }
header { text-align:center; margin-bottom:34px }
header .guide-label { justify-content:center; color:#86591e; margin-bottom:10px }
.stories { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:clamp(20px,2vw,32px) }
article { display:flex; flex-direction:column; background:var(--resort-sage); overflow:hidden; border:1px solid var(--resort-gold); border-radius:18px; box-shadow:0 12px 32px #103c3009 }
.feature { grid-column:1/-1; flex-direction:row }
.reverse { flex-direction:row-reverse }
.frame { position:relative; aspect-ratio:1.94; overflow:hidden }
.feature .frame { flex:none; width:56%; aspect-ratio:1.75 }
.frame img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover }
.copy { flex:1; display:flex; flex-direction:column; align-items:flex-start; justify-content:center; padding:clamp(22px,2.6vw,40px) }
.feature .copy { padding:clamp(26px,4vw,68px) }
.guide .copy h3 { font-size:clamp(24px,2vw,30px) }
.guide .feature h3 { font-size:clamp(26px,2.8vw,40px) }
.copy p { color:#45594f; margin:12px 0 16px; max-width:52ch }
.copy a { background:var(--resort-forest); color:white; padding:10px 18px; border-radius:9px; max-width:100%; text-align:center }
.copy a span { color:var(--resort-gold) }
.copy a:is(:hover,:focus-visible) { background:var(--resort-botanical, #245747) }
article:not(.feature) .copy a { margin-top:auto }
.closing { padding:clamp(60px,8vw,120px) 0; text-align:center }
.closing::before { background:#042922ad }
.closing p { margin-top:14px }
.closing .actions { justify-content:center }
@media(max-width:759px) {
  .intro { padding:116px 0 72px; min-height:540px }
  .intro img { object-position:60% center }
  .intro::before { background:linear-gradient(0deg,#032521ec,#05272491 70%,#05272466) }
  .rail { grid-template-columns:repeat(2,minmax(0,1fr)); row-gap:22px; font-size:14px; padding:24px 0 }
  .rail small { font-size:13px }
  .rail a:nth-child(3)::before { display:none }
  .stories { grid-template-columns:1fr }
  .feature { flex-direction:column }
  .feature .frame,.frame { width:100%; aspect-ratio:1.55 }
  .feature .copy { padding:22px }
  .actions { gap:10px }
  .actions a { padding:10px 14px; font-size:14px }
  .guide-label { font-size:12px }
}
@media(max-width:439px) { .actions a { width:100% } }
@media(prefers-reduced-motion:no-preference) {
  .intro img { animation:drift 16s ease-out both }
  .intro .wrap > *,.home-enter { animation:arrive 760ms cubic-bezier(.2,.7,.2,1) var(--delay,0ms) backwards }
  .intro h1 { --delay:90ms }
  .lead { --delay:180ms }
  .intro .actions { --delay:260ms }
  .home-enter .frame { animation:unveil 820ms ease-out var(--delay) backwards }
  .reverse { --start:16px }
  .feature:not(.reverse) { --start:-16px }
  .frame img { transition:transform 650ms ease-out }
  .actions a,.copy a,.copy span,.rail svg { transition:transform 220ms ease,background-color 220ms,color 220ms }
  .copy a:is(:hover,:focus-visible) span { transform:translateX(5px) }
  .rail a:hover svg,.actions a:hover { transform:translateY(-3px) }
  @keyframes arrive { from { opacity:0; transform:translate(var(--start,0),14px) } }
  @keyframes unveil { from { clip-path:inset(0 0 12% 0) } to { clip-path:inset(0) } }
  @keyframes drift { from { opacity:.82 } to { transform:scale(1.045) } }
  @media(hover:hover) { article:hover img { transform:scale(1.045) } }
  @media(min-width:760px) {
    @supports (animation-timeline:view()) {
      .feature .frame img { height:calc(100% + 32px); animation:pan linear both; animation-timeline:view() }
      @keyframes pan { from { translate:0 -32px } to { translate:0 0 } }
    }
  }
  @media(max-width:759px) {
    .intro img { animation:none }
    .home-enter .frame { animation:none }
    .stories .feature { --start:0px }
  }
}
</style>
