<script setup lang="ts">
const { kh, t } = useResortLanguage()
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'

const section = ref<HTMLElement>()
const night = ref(false)
const nightRequested = ref(false)
const revealed = ref(false)
const loaded = ref(new Set<number>())
let observer: IntersectionObserver | undefined

const views = [
  { day: 21, dayKm: 'ព្រះអាទិត្យលើកំពូលភ្នំ', nightKm: 'ព្រះចន្ទលើកំពូលភ្នំ', night: 14, dayText: 'Sun above the misty ridgeline', nightText: 'Moon over the mountain ridge' },
  { day: 31, dayKm: 'តង់ពណ៌លឿងក្បែរភ្នំ', nightKm: 'ពន្លឺចន្ទក្បែរតង់', night: 13, dayText: 'Yellow tents against the hills', nightText: 'Moonlight beside the tents' },
  { day: 18, dayKm: 'តង់លើចង្កេះភ្នំ', nightKm: 'តង់ក្រោមពន្លឺចង្កៀង', night: 11, dayText: 'Tents on the hillside', nightText: 'Tents by lantern light' },
  { day: 19, dayKm: 'ដើមឈើលើអ័ព្ទ', nightKm: 'ព្រះចន្ទលើជួរភ្នំ', night: 12, dayText: 'Trees above the mist', nightText: 'Moon through the leaves' },
  { day: 22, dayKm: 'ពន្លឺចុងថ្ងៃនៅជំរំ', nightKm: 'ពន្លឺដំបូងលើកំពូលភ្នំ', night: 35, dayText: 'Last light at camp', nightText: 'First light over the ridge' },
]
const groups = [views.slice(0, 2), views.slice(2, 5)]
const sizes = [
  '(min-width: 1430px) 664px, (min-width: 800px) 48vw, 84vw',
  '(min-width: 1430px) 214px, (min-width: 800px) 16vw, 28vw',
  '(min-width: 1430px) 414px, (min-width: 600px) 31vw, 74vw',
]

// fetch the second set only after the first switch to night
function selectView(value: boolean) {
  if (value) nightRequested.value = true
  night.value = value
}

// retain the daylight photo and caption until its replacement loads
function showNight(photo: number) {
  return night.value && loaded.value.has(photo)
}

// leave the story visible when motion or observation is unavailable
onMounted(() => {
  if (!section.value || !window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return
    revealed.value = true
    observer?.disconnect()
  })
  observer.observe(section.value)
})
onBeforeUnmount(() => observer?.disconnect())
</script>

<template>
  <section id="resort-story" tabindex="-1" ref="section" class="mountain" :class="{ night, revealed }" aria-labelledby="mountain-heading">
    <div class="resort-wrap editorial">
      <div class="story">
        <div class="switcher" role="group" aria-label="Resort photography">
          <button type="button" :aria-pressed="!night" @click="selectView(false)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>
            {{ t('Day','ថ្ងៃ') }}
          </button>
          <button type="button" :aria-pressed="night" @click="selectView(true)">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 14A9 9 0 0 1 10 3.5 9 9 0 1 0 20.5 14Z"/></svg>
            {{ t('Night','យប់') }}
          </button>
        </div>
        <h2 id="mountain-heading">{{ t('Mornings in the hills of Samlot','ពេលព្រឹកលើភ្នំសំឡូត') }}</h2>
        <!-- <p>{{ t('In Samlot, Battambang, the morning mist lifts slowly from the trees. From the hillside, watch the light move across the valley.', 'នៅសំឡូត ខេត្តបាត់ដំបង អ័ព្ទពេលព្រឹករសាត់បន្តិចម្តងៗពីលើដើមឈើ។ ពីចង្កេះភ្នំ អ្នកអាចគយគន់ពន្លឺថ្ងៃលើជ្រលងភ្នំ។') }}</p> -->
        <!-- <NuxtLink to="/rooms#accommodations" class="discover">
          {{ t('Discover our stays','មើលកន្លែងស្នាក់នៅ') }} <span aria-hidden="true">&rarr;</span>
        </NuxtLink> -->
      </div>

      <div v-for="(photos, group) in groups" :key="group" :tabindex="group ? 0 : undefined"
        :role="group ? 'region' : undefined" :aria-label="group ? 'Resort photo gallery' : undefined"
        :class="group === 0 ? 'landscape' : 'gallery'">
        <figure v-for="(view, offset) in photos"
          :key="view.day" :class="{ moonlit: showNight(view.day) }">
          <div class="frame">
            <ResponsiveImage :src="'/picture/' + view.day + '.jpg'" :sizes="sizes[group ? 2 : offset]"
              :alt="group || showNight(view.day) ? '' : view.dayText" loading="lazy" decoding="async" />
            <ResponsiveImage v-if="nightRequested" class="evening"
              :src="'/picture/' + view.night + '.jpg'" :sizes="sizes[group ? 2 : offset]"
              :alt="group || !showNight(view.day) ? '' : view.nightText" loading="lazy" decoding="async"
              @load="loaded.add(view.day)" />
          </div>
          <figcaption v-if="group" :lang="kh ? 'km' : 'en'">{{ showNight(view.day) ? t(view.nightText, view.nightKm) : t(view.dayText, view.dayKm) }}</figcaption>
        </figure>
      </div>
      <NuxtLink to="/gallery" class="col-span-full justify-self-center py-3 font-semibold underline underline-offset-4">{{ t('Explore all moments','មើលរូបភាពទាំងអស់') }} &rarr;</NuxtLink>
    </div>
  </section>
</template>

<style scoped>
.mountain {
  scroll-margin-top: 82px;
  --accent: var(--resort-gold);
  --surface: var(--resort-ivory);
  --ink: var(--resort-ink);
  padding-block: clamp(36px, 5vw, 76px);
  color: var(--ink);
  background: var(--surface);
}
.night { --surface: var(--resort-mountain); --ink: var(--resort-ivory); --accent: var(--resort-gold) }
.editorial {
  display: grid;
  grid-template-columns: minmax(0, 4fr) minmax(0, 6fr);
  align-items: center;
  gap: clamp(24px, 3vw, 44px) clamp(28px, 5vw, 84px);
}
.switcher {
  display: inline-flex;
  padding: 3px;
  border-radius: 30px;
  border: 1px solid #b59a605e;
  background: #b59a6014;
}
.switcher button, .discover {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  gap: 8px;
  min-height: 44px;
}
.switcher button { padding-inline: 17px; border-radius: 26px; font-size: 14px }
.switcher svg { width: 17px; stroke: currentColor; fill: none; stroke-width: 1.7; stroke-linecap: round }
.switcher [aria-pressed=true], .discover { background: var(--resort-forest); color: white }
.night .switcher [aria-pressed=true], .night .discover { background: var(--resort-gold); color: var(--resort-forest) }
.story h2 {
  margin: clamp(18px, 2vw, 30px) 0 16px;
  font-size: clamp(30px, 4vw, 62px);
  line-height: 1.5;
  letter-spacing: -.035em;
}
.story p { font-size: clamp(15px, 1.2vw, 18px); line-height: 1.7; opacity: .84; max-width: 48ch }
.discover { margin-top: 24px; min-height: 50px; border-radius: 999px; padding-inline: 22px; font-size: 15px; gap: 22px }
.discover span { font-size: 21px; color: var(--resort-gold) }
.night .discover span { color: inherit }
.landscape { position: relative; padding: 0 0 5% 7% }
.frame { position: relative; overflow: hidden; border-radius: 16px; background: var(--resort-mountain); aspect-ratio: 3/2 }
.landscape figure:first-child .frame { aspect-ratio: 1.4 }
.landscape figure:last-child {
  position: absolute;
  bottom: 0;
  left: 0;
  width: 31%;
  border: 5px solid var(--surface);
  border-radius: 19px;
}
.landscape figure:last-child .frame { aspect-ratio: 3/4; border-radius: 14px }
.frame img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover }
.evening { opacity: 0 }
.moonlit .evening { opacity: 1 }
.gallery { grid-column: 1 / -1; display: grid; grid-template-columns: repeat(3, minmax(0,1fr)); gap: clamp(12px, 1.6vw, 24px) }
.mountain .gallery figcaption {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  color: var(--ink);
  font: 500 clamp(17px, 1.3vw, 20px)/1.45 var(--font-editorial);
  text-wrap: balance;
}
figcaption:lang(km) { font-family: var(--font-ui); line-height: 1.8 }
figcaption::before { content: ''; flex: 0 0 20px; height: 1px; background: var(--accent) }
@media (max-width: 799px) {
  .editorial { grid-template-columns: minmax(0,1fr) }
  .story h2 { max-width: 20ch }
  .story p { max-width: 60ch }
  .discover { margin-top: 18px }
  .mountain .gallery figcaption { font-size: 16px; margin-top: 8px }
  figcaption::before { display: none }
}
@media (max-width: 599px) {
  .gallery {
    grid-template-columns: repeat(3, 78%);
    overflow-x: auto;
    scroll-snap-type: x mandatory;
    scrollbar-width: thin;
    padding-bottom: 8px;
  }
  .gallery figure { scroll-snap-align: start }
}
@media (prefers-reduced-motion: no-preference) {
  .mountain, .landscape figure, .switcher button, .discover { transition: background-color .55s, color .55s, border-color .55s }
  .frame img { transition: opacity .65s ease, transform .65s ease }
  .revealed .story, .revealed .landscape, .revealed .gallery { animation: arrive .6s ease-out backwards }
  .revealed .landscape { animation-delay: .08s }
  .revealed .gallery { animation-delay: .16s }
  @media (hover: hover) {
    .frame:hover img { transform: scale(1.035) }
    .discover:hover { background: var(--resort-mountain) }
    .night .discover:hover { background: #ffe3a2 }
  }
}
@keyframes arrive {
  from { opacity: 0; transform: translateY(12px) }
  to { opacity: 1; transform: translateY(0) }
}
</style>

<style scoped>

.mountain .switcher button, .mountain .discover { min-height:44px }
.story h2:lang(km) { line-height:1.7; letter-spacing:0 }

</style>
