<!-- app/pages/index.vue -->
<script setup lang="ts">
const { kh, t } = useResortLanguage()
const settings = useWebsiteSettings()
// start the english hero fonts before the stylesheet finishes loading
useHead({
  link: kh.value ? [] : [
    { rel: 'preload', href: '/fonts/playfair-display/playfair-display-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
    { rel: 'preload', href: '/fonts/inter/inter-latin-wght-normal.woff2', as: 'font', type: 'font/woff2', crossorigin: 'anonymous' },
  ],
})
useSeoMeta({
  title: () => settings.value.seo_title || settings.value.site_name,
  ogTitle: () => settings.value.seo_title || settings.value.site_name,
})

const { initCart } = useCart()

onMounted(() => {
  initCart()
})
</script>

<template>
  <div :lang="kh ? 'km' : 'en'" class="resort-home w-full overflow-x-clip">
    <HomeHeroSection />
    <LazyHomeResortView :hydrate-on-visible="{ rootMargin: '320px' }" />
    <HomeRoomSection />
    <HomeDiningStore />
    <OffersPage />
    <HomeHighlights />

  </div>
</template>
<style scoped>

@media (prefers-reduced-motion:no-preference) {
  .resort-home { --settle: cubic-bezier(.25,.65,.3,1) }
  .resort-home :deep(.resort-action > :is(svg,span)) {
    display:inline-block; transition:translate 320ms var(--settle);
  }
  .resort-home :deep(.resort-action:is(:hover,:focus-visible) > :is(svg,span)) { translate:4px 0 }

  .resort-home :deep(.home-waiting:not(:focus-within)) {
    opacity:.25;
    translate:0 20px;
  }
  .resort-home :deep(.grove.home-waiting) {
    opacity:1;
    translate:none;
    clip-path:inset(var(--crop, 0 66% 0 0) round 12px);
  }
  .resort-home :deep(.orchard .grove) { --crop:0 0 0 66% }
  .resort-home :deep(.home-enter) {
    transition:opacity 850ms ease, translate 1050ms var(--settle),
      box-shadow 360ms ease, transform 360ms var(--settle);
    transition-delay:var(--arrival, 0ms), var(--arrival, 0ms), 0ms, 0ms;
  }
  .resort-home :deep(.grove.home-enter) {
    clip-path:inset(0 round 12px);
    transition:clip-path 1150ms cubic-bezier(.3,.1,.18,1);
  }
  .resort-home :deep(.table-layout .menu-grid > .home-enter) { --arrival:70ms }
  @media(min-width:680px) {
    .resort-home :deep(article.home-enter:nth-child(2)) { --arrival:95ms }
    .resort-home :deep(article.home-enter:nth-child(3)) { --arrival:190ms }
    .resort-home :deep(article.home-enter:nth-child(4)) { --arrival:285ms }
  }

  @supports (animation-timeline:view()) and (animation-range:entry 0% entry 40%) {
    /* keep the moving photographs inside their frames and the text stationary */
    .resort-home :deep(.stay-hero > .absolute),
    .resort-home :deep(.landscape figure:first-child .frame) { overflow:clip }
    .resort-home :deep(.stay-hero > .absolute > img),
    .resort-home :deep(.landscape figure:first-child .frame img) {
      animation: landscape-drift linear both;
      animation-timeline:view();
      animation-range:cover;
    }
    @keyframes landscape-drift {
      from { scale:1.04; translate:0 -1.7% }
      to { scale:1.04; translate:0 1.7% }
    }
  }
}

</style>
