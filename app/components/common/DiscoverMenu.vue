<script setup lang="ts">
const props = defineProps<{ mobile?: boolean; isActive: (path: string) => boolean }>()
const emit = defineEmits<{ navigate: [] }>()
const { t } = useResortLanguage()
const route = useRoute()
const id = useId()
const root = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const open = ref(false)

const destinations = [
  { path: '/rooms#full-menu', photo: '/picture/f1.jpg', name: 'Dining', km: 'អាហារ' },
  { path: '/rooms#orchard', photo: '/picture/f4.jpg', name: 'Orchard', km: 'ចម្ការ' },
  { path: '/experiences', photo: '/picture/21.jpg', name: 'Experiences', km: 'បទពិសោធន៍' },
]

// highlight the parent while a destination is active
const active = computed(() => destinations.some(item => props.isActive(item.path)))

// keep escape available after a pointer click
function toggle() {
  trigger.value?.focus({ preventScroll: true })
  open.value = !open.value
}

// close without stealing focus from another control
function close() {
  open.value = false
}

// let the drawer close after choosing a destination
function navigate() {
  close()
  emit('navigate')
}

// dismiss when a pointer or keyboard user moves outside the disclosure
function outside(event: Event) {
  if (open.value && !root.value?.contains(event.target as Node)) close()
}

// keep normal tab navigation and support arrow keys within the disclosure
async function keyboard(event: KeyboardEvent) {
  if (event.key === 'Escape' && open.value) {
    event.preventDefault()
    event.stopPropagation()
    close()
    trigger.value?.focus()
    return
  }
  if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
  event.preventDefault()
  open.value = true
  await nextTick()
  const links = Array.from(root.value?.querySelectorAll('a') ?? [])
  const current = links.indexOf(document.activeElement as HTMLAnchorElement)
  const next = event.key === 'ArrowDown' ? current + 1 : current < 0 ? links.length - 1 : current - 1
  links[(next + links.length) % links.length]?.focus()
}

// reset when switching between the inline drawer and desktop layout
function resize() {
  if (window.innerWidth < 1280 && !props.mobile) close()
}

// track navigation even when initiated outside this menu
watch(() => route.fullPath, close)

// listen for dismissal while the navigation is mounted
onMounted(() => {
  document.addEventListener('pointerdown', outside)
  document.addEventListener('focusin', outside)
  window.addEventListener('resize', resize)
})

// release listeners when the drawer or header unmounts
onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', outside)
  document.removeEventListener('focusin', outside)
  window.removeEventListener('resize', resize)
})
</script>

<template>
  <div ref="root" class="discover" :class="{ mobile, active }" @keydown="keyboard">
    <button ref="trigger" type="button" :aria-controls="id" :aria-expanded="open" @click="toggle">
      <svg v-if="mobile" class="compass" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="m16 8-3 5-5 3 3-5z"/></svg>
      {{ t('Discover','ស្វែងយល់') }}
      <svg class="chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
    </button>
    <Transition name="reveal">
      <div v-show="open" :id="id" class="panel" :inert="!open">
        <div class="destinations">
          <NuxtLink v-for="item in destinations" :key="item.path" :to="item.path"
            :aria-current="isActive(item.path) ? 'page' : undefined" @click="navigate">
            <span class="scene">
              <CommonResponsiveImage :src="item.photo" sizes="(min-width:1280px) 230px, 56px" alt="" loading="lazy" />
            </span>
            <span class="copy">
              <strong>{{ t(item.name,item.km) }}
                <svg viewBox="0 0 20 20" aria-hidden="true"><path d="M2 10h15m-6-6 6 6-6 6"/></svg>
              </strong>
            </span>
          </NuxtLink>
        </div>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.discover { color:white; font-size:var(--type-nav); font-weight:600 }
button { position:relative; display:flex; align-items:center; gap:6px; min-height:44px; width:100%; color:inherit }
svg { width:17px; height:17px; fill:none; stroke:currentColor; stroke-width:1.6; flex:none; stroke-linecap:round; stroke-linejoin:round }
.chevron { width:14px }
button[aria-expanded=true] .chevron { transform:rotate(180deg) }
.active button, button:hover, button[aria-expanded=true], .compass { color:var(--resort-gold) }
.discover:not(.mobile) button::after { content:''; position:absolute; inset:auto 0 0; height:2px; background:var(--resort-gold); transform:scaleX(0); transform-origin:left }
.discover.active button::after, .discover button:is(:hover,:focus-visible,[aria-expanded=true])::after { transform:scaleX(1) }
.discover:not(.mobile) .panel {
  position:absolute; left:max(3vw, calc(50% - 700px)); top:calc(100% + 8px); width:600px;
  max-height:calc(100dvh - 124px); overflow:auto; background:rgba(247, 251, 249, .91);
  backdrop-filter:blur(18px);
  color:var(--resort-forest);
  border-radius:16px; border:1px solid #ffffff99; box-shadow:0 14px 36px #08231a29;
}
.destinations { display:grid; grid-template-columns:repeat(3,minmax(0,1fr)); padding:16px; gap:14px }
.discover .destinations a { display:block; white-space:normal; color:inherit; overflow-wrap:anywhere }
.discover:not(.mobile) .destinations a {
  padding:6px;
  border:1px solid #ffffffb3;
  border-radius:12px;
  background:rgba(255,255,255,.72);
}
.discover:not(.mobile) .destinations a:is(:hover, :focus-visible) { border-color:var(--resort-gold) }
.discover:not(.mobile) .scene { aspect-ratio:2; border-radius:7px }
.discover:not(.mobile) .copy { margin:8px 4px 2px }
.discover:not(.mobile) strong { font-size:16px; line-height:1.65 }
.discover:not(.mobile) strong svg { width:22px; height:22px; padding:3px; color:var(--resort-forest); background:var(--resort-sage) }
.scene { display:block; overflow:hidden; border-radius:10px; aspect-ratio:1.85; background:var(--resort-sage) }
.scene img { width:100%; height:100%; object-fit:cover }
.copy { display:block; margin:10px 2px 0 }
strong { display:flex; align-items:center; justify-content:space-between; font:600 18px/1.45 var(--font-editorial) }
strong svg { color:var(--resort-brass,#795621); width:26px; height:26px; padding:5px; border-radius:50%; background:var(--resort-sage) }
a[aria-current] strong { text-decoration:underline var(--resort-gold) 2px; text-underline-offset:5px }
.discover:not(.mobile) .destinations a:focus-visible { outline:2px solid var(--resort-forest); outline-offset:5px }
.mobile button { min-height:48px; padding:0 12px; gap:12px; font-size:14px; font-weight:400 }
.mobile .chevron { margin-left:auto }
.mobile .panel { display:grid; grid-template-rows:1fr }
.mobile .destinations { min-height:0; overflow:hidden; grid-template-columns:1fr; gap:0; padding:0 }
.mobile .destinations a { display:flex; align-items:center; gap:12px; padding:10px 8px; border-bottom:1px solid #ffffff20 }
.mobile .destinations a:focus-visible { outline-offset:-2px }
.mobile .scene { width:56px; aspect-ratio:1; flex:none }
.mobile .copy { flex:1; margin:0 }
.mobile strong { font:600 15px/1.5 var(--font-ui) }
.mobile strong svg { background:transparent; color:var(--resort-gold) }
@media(prefers-reduced-motion:no-preference) {
  .reveal-enter-active, .reveal-leave-active { transition:opacity 220ms, transform 350ms ease, grid-template-rows 260ms ease }
  .reveal-enter-from, .reveal-leave-to { opacity:0; transform:translateY(-8px) }
  .mobile .reveal-enter-from, .mobile .reveal-leave-to { grid-template-rows:0fr }
  .reveal-enter-active a { animation:appear 230ms ease-out backwards }
  .reveal-enter-active a:nth-child(2) { animation-delay:55ms }
  .reveal-enter-active a:nth-child(3) { animation-delay:110ms }
  @keyframes appear { from { opacity:0; translate:0 7px } }
  .scene img { transition:transform 650ms ease-out }
  a:is(:focus-visible,:hover) img { transform:scale(1.045) }
  button::after, svg { transition:transform 250ms ease }
  a:is(:focus-visible,:hover) svg { transform:translateX(2px) }
}
</style>
