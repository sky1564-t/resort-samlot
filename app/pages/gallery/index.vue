<script setup lang="ts">
import GalleryVideoTile from '~/components/GalleryVideoTile.vue'
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
import { GALLERY_FILTER_TABS, galleryMediaKey, type GalleryCategory } from '~/composables/useGallery'

useHead({ title: 'The Moments | Samlot Diamond Resort' })

const { filterByCategory, loadGallery, galleryError, nextPage } = useGallery(true)
const filter = ref<GalleryCategory>('all')
const grid = ref(false)
const loading = ref(false)
const batch = 12
const limit = ref(0)
const automatic = ref(false)
const sentinel = ref<HTMLElement>()
const request = new AbortController()
let observer: IntersectionObserver | undefined
const count = ref(2)
// recognize camera exports without hiding captions written by staff
const cameraTitle = /^(?:photo|img|dsc|vid)[ _-]*\d[\d _:-]*(?:\.\w+)?$/i

// mix camera batches with the curated sequence while keeping every frame
const arranged = computed(() => {
  const source = filterByCategory(filter.value)
  const batchPhotos = source.filter(item => cameraTitle.test(item.title.trim()))
  if (batchPhotos.length < 2) return source
  const curated = source.filter(item => !cameraTitle.test(item.title.trim()))
  const stride = Math.ceil(batchPhotos.length / 5)
  const mixed = []
  for (let offset = 0; offset < stride; offset++) {
    for (let i = offset; i < batchPhotos.length; i += stride) mixed.push(batchPhotos[i]!)
  }
  const result = []
  let next = 0
  for (let i = 0; i < source.length; i++) {
    const takePhoto = Math.ceil((i + 1) * mixed.length / source.length) > next
    result.push(takePhoto ? mixed[next++]! : curated[i - next]!)
  }
  return result
})

// keep the viewer and screen reader labels useful for untitled uploads
function caption(title: string) {
  return cameraTitle.test(title.trim()) || /^(?:Resort (?:Moment|View) \d+|n\d+|\d{4}[ _-]\d{2}[ _-]\d{2}[ T_]\d{2}[.:_-]\d{2}[.:_-]\d{2})$/i.test(title.trim()) ? '' : title
}

function label(title: string, position: number) {
  return caption(title) || 'Gallery item ' + (position + 1)
}
// freeze displayed positions as new cms pages change the mix
const visible = shallowRef<typeof arranged.value>([])
const gallery = computed(() => {
  const shown = new Set(visible.value.map(galleryMediaKey))
  return [...visible.value, ...arranged.value.filter(item => !shown.has(galleryMediaKey(item)))]
})
const hasMore = computed(() => nextPage.value !== null || limit.value < gallery.value.length)
const sizes = '(min-width:1440px) 335px, (min-width:1100px) 24vw, (min-width:740px) 32vw, 48vw'
const dialog = ref<HTMLDialogElement>()
const index = ref<number | null>(null)
const active = computed(() => index.value === null ? null : gallery.value[index.value])
const failed = ref(false)
const start = ref<Touch>()
const thumbnails = computed(() => {
  const first = Math.max(0, Math.min((index.value ?? 0) - 3, gallery.value.length - 7))
  return gallery.value.slice(first, first + 7).map((item, offset) => ({ item, position: first + offset }))
})

// append to stable columns so loading more keeps existing photos in place
const columns = computed(() => {
  const length = grid.value ? 1 : count.value
  const result = Array.from({ length }, () => [] as { item: typeof visible.value[number], position: number }[])
  visible.value.forEach((item, position) => result[position % length]!.push({ item, position }))
  return result
})

// match the grid breakpoints without changing the order in the viewer
function resize() {
  count.value = window.innerWidth >= 1100 ? 4 : window.innerWidth >= 740 ? 3 : 2
}

// reuse cached pages across filters and fetch only enough for the next batch
async function loadMore() {
  if (loading.value || !hasMore.value || active.value) return
  loading.value = true
  observer?.disconnect()
  try {
    while (nextPage.value && gallery.value.length < limit.value + batch) {
      await loadGallery(true, request.signal)
      if (request.signal.aborted || galleryError.value) return
    }
    visible.value = gallery.value.slice(0, limit.value + batch)
    limit.value = visible.value.length
  } finally {
    loading.value = false
    await nextTick()
    observeEnd()
  }
}

// recheck after each batch in case the viewport is still taller than the gallery
function observeEnd() {
  observer?.disconnect()
  if (sentinel.value && !loading.value && !galleryError.value && !active.value && hasMore.value) {
    observer?.observe(sentinel.value)
  }
}

// use the native modal for focus containment and escape
function show(position: number) {
  failed.value = false
  index.value = (position + gallery.value.length) % gallery.value.length
  if (!dialog.value?.open) dialog.value?.showModal()
}

// leave arrow keys on the player for seeking
function navigate(event: KeyboardEvent) {
  if (event.target instanceof HTMLVideoElement || index.value === null) return
  if (event.key === 'ArrowRight') show(index.value + 1)
  if (event.key === 'ArrowLeft') show(index.value - 1)
}

// ignore vertical gestures and pinch zoom
function swipe(event: TouchEvent) {
  const end = event.changedTouches[0]
  const from = start.value
  start.value = undefined
  if (!from || !end || index.value === null) return
  const dx = end.clientX - from.clientX
  if (Math.abs(dx) > Math.max(50, Math.abs(end.clientY - from.clientY))) show(index.value - Math.sign(dx))
}

// keep the selected thumbnail visible on narrow screens
watch(index, async () => {
  await nextTick()
  dialog.value?.querySelector('.strip [aria-pressed="true"]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
})

watch(filter, () => {
  limit.value = 0
  visible.value = []
  galleryError.value = false
  loadMore()
})
watch(index, observeEnd, { flush: 'post' })
onMounted(() => {
  resize()
  window.addEventListener('resize', resize)
  if ('IntersectionObserver' in window) {
    automatic.value = true
    observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting) && !galleryError.value) loadMore()
    }, { rootMargin: '0px 0px 300px' })
  }
  loadMore()
})
onBeforeUnmount(() => {
  request.abort()
  observer?.disconnect()
  window.removeEventListener('resize', resize)
})
const { msg, translated } = useResortLanguage()
</script>

<template>
  <div class="album">
    <header class="panorama text-white">
      <ResponsiveImage src="/picture/h1.jpeg" sizes="100vw" alt="" loading="eager" fetchpriority="high" />
      <div class="wrap">
        <h1 class="gallery-title">{{ msg('TheMomentsAtSamlotDiamond') }}</h1>
        <p>{{ msg('RealMorningsAboveTheSeaOfCloudsGoldenM') }}</p>
      </div>
    </header>
    <section class="wrap" :aria-label="msg('ResortGallery')">
      <div class="toolbar">
        <div class="filters" role="group" :aria-label="msg('GalleryCategory')">
          <button v-for="tab in GALLERY_FILTER_TABS" :key="tab.value" :aria-pressed="filter === tab.value" @click="filter = tab.value">{{ translated(tab.label) }}</button>
        </div>
        <div class="layouts" role="group" :aria-label="msg('GalleryLayout')">
          <button :aria-label="msg('Masonry')" :title="msg('Masonry')" :aria-pressed="!grid" @click="grid = false">
            <svg viewBox="0 0 24 24"><path d="M3 3h7v11H3zM3 18h7v3H3zM14 3h7v4h-7zM14 11h7v10h-7z"/></svg>
          </button>
          <button :aria-label="msg('Grid')" :title="msg('Grid')" :aria-pressed="grid" @click="grid = true">
            <svg viewBox="0 0 24 24"><path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/></svg>
          </button>
        </div>
      </div>
      <p class="sr-only" role="status">{{ loading ? msg('LoadingGallery') : visible.length + ' items shown' }}</p>
      <div :aria-busy="loading">
        <div class="collection" :class="{ uniform: grid }">
          <div v-for="(column, i) in columns" :key="i" class="stack">
            <button v-for="{ item, position } in column" :key="galleryMediaKey(item)" class="shot" :style="item.variants?.[0]?.width && !grid ? { aspectRatio: item.variants[0].width + '/' + item.variants[0].height } : undefined"
              :aria-label="'Open ' + label(item.title, position)" @click="show(position)">
              <ResponsiveImage v-if="item.type === 'image'" :src="item.thumbnail || item.src" :fallback="item.src"
                :variants="item.variants" :sizes="sizes" :alt="caption(item.title)" :loading="position < count ? 'eager' : 'lazy'" />
              <span v-else class="clip"><GalleryVideoTile :src="item.src" :poster="item.poster" :enabled="!active" /></span>
              <span class="caption"><span>{{ caption(item.title) }}</span>
                <svg viewBox="0 0 24 24"><path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/></svg>
              </span>
            </button>
          </div>
        </div>
        <div v-if="loading" class="collection skeletons" aria-hidden="true">
          <span v-for="n in batch" :key="n" />
        </div>
      </div>
      <div ref="sentinel" class="more">
        <div v-if="galleryError" role="alert">{{ msg('CouldNotLoadTheGallery') }} <button @click="loadMore">{{ msg('Retry') }}</button></div>
        <button v-else-if="hasMore" :class="{ 'sr-only focus:not-sr-only': automatic }" :disabled="loading" @click="loadMore">{{ msg('LoadMore') }}</button>
        <p v-else role="status">{{ visible.length ? msg('EndOfGallery') : msg('NoMediaInThisCategoryYet') }}</p>
        <NuxtLink v-if="visible.length > batch" :to="{path:'/gallery-explore', query: filter === 'all' ? {} : { category: filter }}">{{ msg('ExploreAllMomentsLink') }}</NuxtLink>
      </div>
    </section>
    <aside class="invite"><h2>{{ msg('StayAtSamlotDiamond') }}</h2><NuxtLink to="/booking">{{ msg('BookYourStay') }}</NuxtLink></aside>

    <dialog ref="dialog" class="resort-lightbox" :aria-label="msg('GalleryPreview')" @close="index = null" @keydown="navigate">
      <div v-if="active && index !== null" class="viewer">
        <div class="topline"><span>{{ index + 1 }} / {{ gallery.length }}</span><button autofocus :aria-label="msg('ClosePreview')" @click="dialog?.close()">×</button></div>
        <div class="stage" @touchstart="start = $event.touches.length === 1 ? $event.touches[0] : undefined" @touchend="swipe">
          <button v-if="gallery.length > 1" :aria-label="msg('Previous')" @click="show(index - 1)">‹</button>
          <p v-if="failed" role="alert">{{ msg('MediaUnavailable') }} <button class="underline" @click="failed = false">{{ msg('Retry') }}</button></p>
          <img v-else-if="active.type === 'image'" :key="active.src" :src="active.src" :alt="label(active.title, index)" @error="failed = true">
          <video v-else :key="active.src" :src="active.src" :poster="active.poster" controls playsinline autoplay @error="failed = true" />
          <button v-if="gallery.length > 1" :aria-label="msg('Next')" @click="show(index + 1)">›</button>
        </div>
        <p aria-live="polite">{{ caption(active.title) }}</p>
        <div class="strip">
          <button v-for="{item, position} in thumbnails" :key="position" :aria-label="label(item.title, position)" :aria-pressed="position === index" @click="show(position)">
            <ResponsiveImage v-if="item.type === 'image'" :src="item.thumbnail || item.src" :variants="item.variants" :fallback="item.src" sizes="72px" alt="" />
            <img v-else-if="item.poster" :src="item.poster" alt="">
            <span v-else>▶</span>
          </button>
        </div>
      </div>
    </dialog>
  </div>
</template>
<style scoped>
.album { padding-top: 72px; background: var(--resort-ivory); color: var(--resort-forest); --gap: clamp(10px,1.4vw,20px) }
.wrap { width: min(93%, 1380px); margin: auto }
.panorama { position: relative; isolation: isolate; display: flex; min-height: clamp(215px,24vw,350px); color: white; background: var(--resort-mountain) }
.panorama img, .panorama::after { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2 }
.panorama::after { content: ''; background: linear-gradient(95deg,rgba(5,30,25,.87),rgba(5,30,25,.19)); z-index: -1 }
.album .panorama .gallery-title {
  color: white;
  font: 600 clamp(1.75rem, 1.4rem + 1.5vw, 2.625rem)/1.18 var(--font-ui);
  letter-spacing: -.035em;
  text-wrap: balance;
}
.album .panorama p {
  max-width: 58ch;
  margin-top: 14px;
  font: 400 clamp(.9375rem, .9rem + .2vw, 1.0625rem)/1.65 var(--font-ui);
  color: rgb(255 255 255 / .93);
  text-wrap: balance;
}
.toolbar, .filters, .layouts, .more, .invite, .topline, .strip, .caption { display: flex; align-items: center }
.toolbar, .topline, .caption { justify-content: space-between }
.toolbar { margin: 24px auto; gap: 12px; flex-wrap: wrap }
.filters { flex-wrap: wrap; gap: 4px }
.album button, .album a { min-height: 44px }
.album :focus-visible { outline: 3px solid currentColor; outline-offset: 3px }
.filters button, .more button, .invite a { border-radius: 24px; padding: 10px 18px; font-weight: 600 }
.filters button:hover, .layouts, .invite { background: var(--resort-sage) }
.layouts { border-radius: 12px; padding: 3px }
.layouts button { width: 44px; border-radius: 9px }
.album svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 1.6; margin: auto; flex: none }
.toolbar button[aria-pressed=true], .invite a { color: white; background: var(--resort-forest) }
.layouts button[aria-pressed=true] { color: var(--resort-gold) }
.collection, .stack { display: grid; gap: var(--gap); align-items: start }
.collection { grid-template-columns: repeat(2,minmax(0,1fr)) }
.uniform .stack { display: contents }
.shot { position: relative; display: block; width: 100%; overflow: hidden; border-radius: 14px; background: var(--resort-mountain); color: white; text-align: left }
.shot > img, .clip { display: block; width: 100%; height: auto; min-height: 118px; object-fit: cover; object-position: center 35% }
.shot > img { aspect-ratio: auto 3/4 }
.clip, .shot > img:not([src]) { aspect-ratio: 4/3 }
.uniform .shot { aspect-ratio: 4/3 }
.uniform .shot > img, .uniform .clip { height: 100%; min-height: 0 }
.caption { position: absolute; inset: auto 0 0; padding: 42px 16px 14px; background: linear-gradient(transparent, rgb(0 18 16 / .83)); gap: 10px }
.caption span { overflow-wrap: anywhere; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; font-size: 14px; font-weight: 500 }
.caption svg { margin: 0 }
.more, .invite { justify-content: center; flex-wrap: wrap; gap: 20px; text-align: center; padding: 28px 16px }
.more button { border: 1px solid }
.more a { display: grid; place-items: center }
.invite { margin-top: 36px; padding-block: clamp(32px,5vw,70px); gap: 24px }
.more p { color: var(--resort-muted); font-size: 14px }
.skeletons { margin-top: var(--gap) }
.skeletons span { aspect-ratio: 4/3; border-radius: 14px; background: var(--resort-sage) }
.shot[style] > img { height: 100%; min-height: 0 }
@keyframes appear { from { opacity: 0 } to { opacity: 1 } }
@media(prefers-reduced-motion:no-preference) {
  .shot { animation: appear .35s ease-out }
  .skeletons span { animation: appear .9s ease-in-out infinite alternate }
}
:global(html:has(dialog.resort-lightbox[open])) { overflow: hidden }
dialog { margin: auto; padding: 0; width: 100%; height: 100dvh; max-width: none; max-height: none; background: #061813; color: white }
.viewer { height: 100%; padding: max(10px,env(safe-area-inset-top)) 12px max(16px,env(safe-area-inset-bottom)); display: grid; grid-template-rows: auto minmax(0,1fr) auto auto; gap: 10px; text-align: center }
.topline { padding-left: 16px }
.viewer button { min-width: 44px }
.topline button, .stage button[aria-label] { background: #0007; border-radius: 50%; font: 30px/1 var(--font-ui) }
.stage { position: relative; display: grid; place-items: center }
.stage img, .stage video { position: absolute; width: 100%; height: 100%; object-fit: contain }
.stage button[aria-label] { position: absolute; z-index: 1; left: 0; top: calc(50% - 22px) }
.stage button[aria-label=Next] { left: auto; right: 0 }
.strip { gap: 6px; justify-content: safe center; overflow-x: auto; padding: 6px }
.strip button { flex: none; width: clamp(44px,9vw,76px); height: clamp(44px,7vh,58px); opacity: .65; border-radius: 6px; overflow: hidden }
.strip img { width: 100%; height: 100%; object-fit: cover }
.strip button[aria-pressed=true] { outline: 2px solid var(--resort-gold); outline-offset: 2px; opacity: 1 }
@media(min-width:768px){ .album { padding-top: 82px } }
@media(min-width:740px){ .collection { grid-template-columns: repeat(3,minmax(0,1fr)) } }
@media(min-width:1100px){ .collection { grid-template-columns: repeat(4,minmax(0,1fr)) } }
@media(max-width:739px){
  .toolbar { margin: 14px auto; justify-content: flex-end }
  .filters { width: 100%; overflow-x: auto; flex-wrap: nowrap }
  .filters button { white-space: nowrap; padding: 8px 12px }
  .caption { padding: 24px 8px 8px; gap: 4px }
  .caption span { font-size: 13px }
  .caption svg { width: 15px }
  .panorama { padding: 24px 0 }
  .shot { border-radius: 10px }
}
@media(prefers-reduced-motion:no-preference){
  .toolbar button { transition: background-color .2s,color .2s }
  .shot > img { transition: transform .55s ease }
  .shot:hover > img { transform: scale(1.035) }
}
</style>
