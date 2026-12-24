<!-- app/components/HeroSection.vue -->
<script setup lang="ts">
const { kh, t } = useResortLanguage()
import { computed } from 'vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import type { HeroSection } from '~/types/hero'

const { getHomeHero } = useHomeCatalog()


const { data: heroResult } = await useAsyncData<{ hero: HeroSection | null }>(
  'home-hero-section',
  async () => {
    try {
      return { hero: await getHomeHero() }
    } catch {
      return { hero: null }
    }
  },
)
const hero = computed(() => heroResult.value?.hero)

const fallbackImage = '/picture/h1.jpeg'
const heroImage = computed(() => hero.value?.background_image || fallbackImage)

// cover can size the 4:3 photo by height on narrow screens
const heroSizes = [
  '(min-width: 1024px) max(100vw, 133.34vh, 747px)',
  '(min-width: 768px) max(100vw, 122.67vh, 747px)',
  'max(100vw, 113.34vh, 747px)',
].join(', ')

// move keyboard focus with the visitor and respect their motion preference
function showStory(event: MouseEvent) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
  const story = document.getElementById('resort-story')
  if (!story) return
  event.preventDefault()
  story.focus({ preventScroll: true })
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  story.scrollIntoView({ behavior: reduce ? 'instant' : 'smooth' })
}
</script>

<template>
  <section
    class="stay-hero relative flex flex-col justify-end w-full bg-[#0F1E22] font-['Inter',sans-serif]"
  >
    <!-- Background Image Wrapper -->
    <div class="absolute inset-0 overflow-hidden bg-black">
      <ResponsiveImage
        :src="heroImage"
        :variants="hero?.image_variants"
        :alt="hero?.title || 'Samlot Diamond Resort'"
        :sizes="heroSizes"
        :fallback="fallbackImage"
        loading="eager"
        fetchpriority="high"
        class="block h-full w-full object-cover "
      />
      <div
        class="absolute inset-0 hero-shade"
      />
    </div>

    <!-- Centerpiece Title & Subtitle -->
    <div class="relative z-10 resort-wrap hero-copy">
      <div class="text-fade-up max-w-4xl text-white">
        <p :lang="contentLanguage(hero.eyebrow)"
          v-if="hero?.eyebrow"
          class="mb-3 sm:mb-4 font-['Cinzel'] text-xs uppercase tracking-[5px] sm:tracking-[6px] text-[#D4AF37] md:text-sm"
        >
          {{ hero.eyebrow }}
        </p>

        <p v-else class="mb-4">{{ t('Samlot · Battambang', 'សំឡូត · បាត់ដំបង') }}</p>
        <h1 :lang="hero?.title ? contentLanguage(hero.title) : undefined"
          class="type-hero mb-3 sm:mb-4 font-['Cinzel'] text-[36px] font-medium tracking-tight text-white drop-shadow-sm sm:text-[56px] md:text-[72px] lg:text-[84px] leading-[1.08]"
        >
          {{ hero?.title || t('Samlot Diamond Resort', 'រមណីយដ្ឋានសំឡូត ដាយមិន') }}
        </h1>

        <p :lang="hero?.subtitle ? contentLanguage(hero.subtitle) : undefined"
          class="max-w-2xl font-['Inter'] text-sm tracking-wide text-white/90 sm:text-base md:text-lg"
        >
          {{ hero?.subtitle || t('Stay among the hills and orchards of Samlot, Battambang.', 'សម្រាកនៅកណ្តាលភ្នំ និងចម្ការផ្លែឈើនៃសំឡូត ខេត្តបាត់ដំបង។') }}
        </p>
      </div>
      <a href="#resort-story" class="scroll-cue" @click="showStory">
        <svg viewBox="0 0 18 24" aria-hidden="true"><path d="M9 2v19m-6-6 6 6 6-6"/></svg>
        {{ t('Explore the resort', 'ស្វែងយល់ពីរមណីយដ្ឋាន') }}
      </a>
    </div>
  </section>
  <div class="booking-backdrop">
    <div class="hero-reflection" aria-hidden="true">
      <ResponsiveImage
        :src="heroImage"
        :variants="hero?.image_variants"
        :sizes="heroSizes"
        :fallback="fallbackImage"
        alt=""
        loading="eager"
        class="block h-full w-full object-cover object-bottom"
      />
      <div class="absolute inset-0 hero-shade" />
    </div>
    <HomeBookingPanel class="hero-booking" />
  </div>
</template>

<style scoped>
.stay-hero { padding-bottom: 0 }
.booking-backdrop {
  --booking-gap: clamp(14px, 1.5vw, 24px);
  padding-top: var(--booking-gap);
  position: relative;
}
.hero-reflection {
  position: absolute;
  --blend: clamp(40px, 5vw, 76px);
  inset: calc(-1 * var(--blend)) 0 auto;
  height: calc((100% + var(--booking-gap)) / 2 + var(--blend));
  overflow: hidden;
  pointer-events: none;
  background: var(--resort-mountain);
  mask-image: linear-gradient(transparent, black var(--blend));
}
.hero-reflection img {
  transform: scale(1.06, -1.5);
  filter: blur(18px);
}
.booking-backdrop .hero-booking { margin-top: 0 }
.scroll-cue {
  display:inline-flex; align-items:center; gap:10px; min-height:44px;
  color:white; font:500 14px/1.8 var(--font-ui); margin-top:14px;
}
.scroll-cue svg { width:18px; height:24px; stroke:currentColor; fill:none; stroke-width:1.5 }
.scroll-cue:focus-visible { outline:2px solid white; outline-offset:4px }
@media(prefers-reduced-motion:no-preference) {
  .text-fade-up > *, .scroll-cue, .hero-booking :deep(.search-action) {
    animation:hero-enter 950ms var(--settle) backwards;
  }
  .text-fade-up h1 { animation-delay:70ms }
  .text-fade-up p:last-child { animation-delay:180ms }
  .scroll-cue, .hero-booking :deep(.search-action) { animation-delay:280ms }
  .hero-booking :deep(.search-action:is(:focus,:hover)), .scroll-cue:focus { animation:none }
  .scroll-cue svg { animation:point-down 1.6s ease-in-out .6s 2 }
  @keyframes hero-enter { from { opacity:.55; translate:0 16px } }
  @keyframes point-down { 50% { translate:0 5px } }
  @supports (animation-timeline:view()) and (animation-range:exit 0% exit 80%) {
    .text-fade-up {
      animation:hero-leave linear both;
      animation-timeline:view();
      animation-range:exit 0% exit 100%;
    }
    @keyframes hero-leave { to { translate:0 -10px; opacity:.68 } }
  }
}
.stay-hero { padding-top: clamp(94px, 13vh, 146px); min-height: clamp(610px,82svh,860px) }
.hero-shade { background: linear-gradient(90deg, #041f19b8, transparent 92%),linear-gradient(#041f19ba,transparent 38%,#041f1966) }
.hero-copy h1 { max-width: 22ch; font-size: clamp(38px,5vw,72px); text-wrap: balance; line-height: 1.12 }
.hero-copy h1:lang(km) { max-width: 100%; line-height: 1.65 }
.hero-copy p:first-child { color: #fff; font-size: 13px }
.hero-copy p:last-child { text-wrap: pretty; color: white }
@media(max-width:760px) {
 .hero-shade { background: linear-gradient(#051e19cc,#051e198c 58%,#051e1944) }
 .hero-copy { padding-block: 40px 60px }
}

</style>
