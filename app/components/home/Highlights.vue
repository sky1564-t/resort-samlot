<script setup lang="ts">
const { kh, t } = useResortLanguage()
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'

const { getExperiences } = useHomeCatalog()

// follow the guide's display order and feature the first published experience
const { data: experiences } = useLazyAsyncData('home-guide', async () =>
  (await getExperiences())
    .filter(item => item.is_active === true && item.title?.trim())
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
    .slice(0, 3)
)

const guidePath = '/experiences#samlot-guide'
const featuredSizes = '(min-width: 1430px) 754px, (min-width: 800px) 54vw, 100vw'
const supportingSizes = '(min-width: 1430px) 512px, (min-width: 800px) 37vw, (min-width: 560px) 46vw, 100vw'
</script>

<template>

  <section v-if="experiences?.length" class="guide" aria-labelledby="guide-heading">
    <div class="resort-wrap">
      <header>
        <h2 id="guide-heading">{{ t('Explore Samlot', 'ស្វែងយល់ពីសំឡូត') }}</h2>
        <p>{{ t('Discover the area around the resort and find an experience for your stay.', 'ស្វែងយល់ពីតំបន់ជុំវិញរមណីយដ្ឋាន។') }}</p>
      </header>

      <div class="stories" :class="{ single: experiences.length === 1, trio: experiences.length === 3 }">
        <NuxtLink v-for="(item, index) in experiences" :key="item.id" :to="guidePath"
          class="story" :aria-label="'Explore ' + item.title + ' in the Samlot Guide'">
          <ResponsiveImage v-if="item.image" :src="item.image" :variants="item.image_variants"
            :sizes="experiences.length === 1 ? '(min-width: 1430px) 1280px, 95vw' : index === 0 ? featuredSizes : supportingSizes"
            alt="" loading="lazy" decoding="async" class="scene" />
          <div class="caption">
            <div>
              <h3 :lang="contentLanguage(item.title)">{{ item.title }}</h3>
              <p :lang="contentLanguage(item.description)" v-if="item.description" class="line-clamp-2">{{ item.description }}</p>
            </div>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
              <path d="M5 19 19 5M6 5h13v13" />
            </svg>
          </div>
        </NuxtLink>
      </div>

      <NuxtLink :to="guidePath" class="guide-link">
        {{ t('Explore Samlot Guide','មគ្គុទ្ទេសក៍សំឡូត') }} <span aria-hidden="true">&rarr;</span>
      </NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.guide {
  background: var(--resort-ivory);
  color: var(--resort-forest);
  padding-block: clamp(32px, 4vw, 60px);
  text-align: center;
}
header { margin: 0 auto clamp(20px, 2vw, 30px); max-width: 54ch }
header h2 { font-size: clamp(34px, 4vw, 58px); line-height: 1.1; letter-spacing: -.03em }
header p { color: var(--resort-muted); margin-top: 10px; text-wrap: balance; line-height: 1.6 }
.stories { display: grid; gap: clamp(12px, 1.4vw, 20px); text-align: left }
.story {
  display: flex;
  align-items: flex-end;
  isolation: isolate;
  position: relative;
  overflow: hidden;
  border-radius: 16px;
  background: var(--resort-forest);
  color: white;
  min-height: 180px;
}
.scene, .story::after { position: absolute; inset: 0; width: 100%; height: 100%; z-index: -1 }
.scene { object-fit: cover }
.story::after {
  content: '';
  background: linear-gradient(to top, #061d18f5, #061d188a 52%, transparent 95%);
}
.story:first-child { min-height: clamp(248px, 54vw, 420px) }
.caption {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  gap: 14px;
  padding: clamp(16px, 1.9vw, 28px);
  overflow-wrap: anywhere;
}
.caption h3 { font-size: clamp(22px, 2vw, 32px); line-height: 1.16 }
.story:first-child h3 { font-size: clamp(29px, 3.2vw, 48px) }
.caption p { max-width: 48ch; margin-top: 7px; font-size: 14px; line-height: 1.55; color: #fffdf5 }
.caption svg { width: 22px; flex: none; color: var(--resort-gold) }
.guide-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 18px;
  margin-top: clamp(20px, 2vw, 28px);
  padding: 0 24px;
  min-height: 48px;
  background: var(--resort-forest);
  color: white;
  font-size: 15px;
  font-weight: 600;
  border-radius: 9px;
}
.guide-link span { font-size: 21px; color: var(--resort-gold) }
.guide-link:hover { background: var(--resort-mountain) }
@media (min-width: 560px) and (max-width: 799px) {
  .trio { grid-template-columns: repeat(2, minmax(0, 1fr)) }
  .trio .story:first-child { grid-column: 1 / -1 }
}
@media (min-width: 800px) {
  .stories:not(.single) { grid-template-columns: minmax(0, 3fr) minmax(0, 2fr) }
  .trio { grid-template-rows: repeat(2, minmax(210px, 1fr)) }
  .trio .story:first-child { grid-row: 1 / 3; min-height: clamp(440px, 39vw, 560px) }
  .story:first-child .caption { padding: clamp(26px, 3vw, 44px) }
  .story:first-child p { font-size: 16px }
}
@media (prefers-reduced-motion: no-preference) {
  .scene { transition: transform .55s ease }
  .caption svg { transition: transform .25s ease }
  .story:is(:hover, :focus-visible) .scene { transform: scale(1.04) }
  .story:is(:hover, :focus-visible) svg { transform: translate(2px, -2px) }
  .guide-link { transition: background-color .2s }
}
</style>
