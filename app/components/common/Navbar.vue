<!-- app/components/AppHeader.vue -->
<script setup lang="ts">
const { languageSwitchEnabled, kh, t, toggleLanguage } = useResortLanguage()
const settings = useWebsiteSettings()
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from '#app'

const route = useRoute()
const { itemCount: cartCount, initCart } = useCart()

const isScrolled = ref(false)
const menuOpen = ref(false)

const primaryLinks = [
  { path: '/', label: 'Home', km: 'ទំព័រដើម', icon: 'm3 10 9-7 9 7v10H3zm6 10v-6h6v6' },
  { path: '/rooms#accommodations', label: 'Stays', km: 'ស្នាក់នៅ', icon: 'M3 19V7m0 6h18v6M6 13V9h5v4m0-3h6a4 4 0 0 1 4 4' },
  { path: '/gallery', label: 'Gallery', km: 'កម្រងរូបភាព', icon: 'M3 4h18v16H3zm0 12 6-5 4 4 3-2 5 4M16 8h.01' },
  { path: '/contact', label: 'Contact', km: 'ទំនាក់ទំនង', icon: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zm-7-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
]

const drawer = ref<HTMLDialogElement>()
let previousOverflow: string | undefined
const drawerGroups = [
  { title: 'Explore the resort', links: primaryLinks },
  { title: 'Information', links: [
    { path: '/events', label: 'Events', km: 'ព្រឹត្តិការណ៍', icon: 'M4 6h16v14H4zM8 3v6m8-6v6M4 11h16' },
    { path: '/about-us', label: 'About us', km: 'អំពីយើង', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01' },
    { path: '/blog', label: 'Blog', km: 'អត្ថបទ', icon: 'M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6' },
  ] },
]
const contactLinks = computed(() => [
  { label: settings.value.phone, url: 'tel:' + settings.value.phone.replace(/[^+0-9]/g, ''),
    icon: 'M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2z' },
  { label: settings.value.email, url: 'mailto:' + settings.value.email, icon: 'M3 5h18v14H3zm0 2 9 6 9-6' },
  { label: settings.value.street_address || settings.value.address || (settings.value.map_url ? 'Get directions' : ''),
    url: settings.value.map_url || '/contact',
    icon: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zm-7-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
].filter(item => item.label))

const solidRoutes = new Set(['/gallery', '/gallery-explore', '/contact', '/rooms'])
const lightTopRoutes = new Set(['/farm', '/cart', ...solidRoutes])

const hasSolidHeader = computed(
  () => isScrolled.value || lightTopRoutes.has(route.path)
)

// stays, dining and orchard share a page but have separate destinations
const isLinkActive = (path: string) => {
  if (path === '/rooms#full-menu' || path === '/rooms#orchard') return path === route.path + route.hash
  if (path === '/rooms#accommodations') {
    return route.path.startsWith('/rooms/') || (route.path === '/rooms' && !['#full-menu', '#orchard'].includes(route.hash))
  }
  if (path === '/gallery' && route.path === '/gallery-explore') return true
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

// keep small scroll reversals from repeatedly resizing the homepage header
const handleScroll = () => {
  if (!import.meta.client) return
  const threshold = route.path === '/' && isScrolled.value ? 18 : 50
  isScrolled.value = window.scrollY > threshold
}

// close the drawer when the desktop links appear
const handleResize = () => {
  if (!import.meta.client) return
  if (window.innerWidth >= 1280 && menuOpen.value) {
    closeMenu()
  }
}

// a native modal keeps keyboard focus inside the drawer and restores it on close.
function openMenu() {
  if (!drawer.value || drawer.value.open) return
  drawer.value.showModal()
  previousOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  menuOpen.value = true
}

function restoreScroll() {
  menuOpen.value = false
  if (previousOverflow === undefined) return
  document.body.style.overflow = previousOverflow
  previousOverflow = undefined
}

function closeMenu() {
  drawer.value?.close()
  restoreScroll()
}

watch(() => route.fullPath, closeMenu)

onMounted(() => {
  handleScroll()
  initCart()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleResize, { passive: true })
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', handleResize)
    closeMenu()
  }
})
</script>

<template>
  <header :lang="kh ? 'km' : 'en'" class="site-nav"
    :class="[
      'left-0 top-0 z-[1000] w-full transition-all duration-300 ease-in-out px-4 sm:px-6 md:px-8 xl:px-12 font-[\'Raleway\',sans-serif]',
      route.path === '/' ? 'home-nav' : '',
      solidRoutes.has(route.path) ? '!bg-resort-forest' : '',
      route.path === '/booking' ? 'max-lg:!fixed max-lg:!h-16 max-lg:!bg-resort-forest max-lg:!bg-none' : '',
      hasSolidHeader
        ? 'fixed h-[68px] md:h-[76px] bg-resort-forest shadow-sm border-b border-white/10'
        : 'fixed h-[84px] md:h-[104px] bg-gradient-to-b from-resort-mountain/65 via-black/25 to-transparent'
    ]"
  >
    <div
      class="mx-auto grid h-full max-w-[1400px] grid-cols-[minmax(0,1fr)_auto] items-center xl:grid-cols-[1.2fr_auto_1.2fr]"
    >
      <!-- Desktop Left Navigation -->
      <nav aria-label="Primary Navigation" class="hidden xl:flex font-['Cinzel']">
        <ul class="flex items-center gap-3 xl:gap-5 ">
          <template v-for="link in primaryLinks" :key="link.path">
            <li v-if="link.path === '/gallery'">
              <CommonDiscoverMenu :is-active="isLinkActive" />
            </li>
            <li>
              <NuxtLink
                prefetch-on="interaction"
                :to="link.path" :aria-current="isLinkActive(link.path) ? 'page' : undefined"
                class="relative whitespace-nowrap pb-1 font-['Cinzel'] text-xs xl:text-sm tracking-wide text-white/95 transition-all duration-300 hover:text-resort-gold"
                :class="{ 'text-resort-gold': isLinkActive(link.path) }"
                @click="closeMenu"
              >
                {{ t(link.label, link.km) }}
                <span
                  v-if="isLinkActive(link.path)"
                  class="nav-marker absolute bottom-0 left-0 h-[2px] w-full bg-resort-gold"
                />
              </NuxtLink>
            </li>
          </template>
        </ul>
      </nav>

      <!-- Center Logo & Resort Mark -> Home Page -->
      <NuxtLink
        to="/"
        :aria-label="settings.site_name + ' Home'"
        @click="closeMenu"
        class="group flex cursor-pointer flex-col items-start justify-center lg:items-center focus-visible:outline focus-visible:outline-resort-gold"
      >
        <div
          :class="[
            'transition-all duration-300 flex flex-col items-center group-hover:scale-105',
            hasSolidHeader
              ? 'size-[48px] md:size-[60px]'
              : 'size-[56px] md:size-[76px]'
          ]"
        >
          <CommonResponsiveImage
            :src="settings.images.logo?.url"
            :variants="settings.images.logo?.variants"
            :sizes="hasSolidHeader ? '(min-width: 768px) 60px, 48px' : '(min-width: 768px) 76px, 56px'"
            fallback="/logo/samlot-diamond-logo-v1.webp"
            :alt="settings.site_name"
            class="h-full w-full object-contain"
          />
        </div>
      </NuxtLink>

      <!-- Right Actions -->
      <div class="flex items-center justify-end gap-2 sm:gap-4 xl:gap-5">
        <button v-if="languageSwitchEnabled" type="button" class="language" :lang="kh ? 'en' : 'km'"
          :aria-label="kh ? 'Switch to English' : 'ប្តូរទៅភាសាខ្មែរ'" @click="toggleLanguage">
          <span lang="km" aria-hidden="true" :class="{ visible: !kh }">ខ្មែរ</span>
          <span lang="en" aria-hidden="true" :class="{ visible: kh }">EN</span>
        </button>
        <!-- Reservation Contact -->
        <div v-if="settings.phone" class="hidden min-[1640px]:block text-right">
          <p class="font-['Inter'] text-[10px] uppercase tracking-widest text-white/65">
            Reservations
          </p>
          <a
            :href="'tel:' + settings.phone.replace(/[^+0-9]/g, '')"
            class="font-['Inter'] text-xs xl:text-sm text-white transition hover:text-resort-gold"
          >
            {{ settings.phone }}
          </a>
        </div>

        <!-- Order Cart Icon -->
        <NuxtLink
          prefetch-on="interaction"
          to="/cart"
          :aria-label="`Your cart, ${cartCount} items`"
          title="Order Cart"
          @click="closeMenu"
          :class="[
            'relative inline-flex size-11 lg:size-11 items-center justify-center rounded-full border transition-all duration-300 hover:scale-105',
            isLinkActive('/cart')
              ? 'border-resort-gold bg-resort-gold/20 text-resort-gold'
              : 'border-white/20 bg-white/5 text-white hover:border-resort-gold hover:text-resort-gold'
          ]"
        >
          <svg
            class="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <circle cx="8" cy="21" r="1" />
            <circle cx="19" cy="21" r="1" />
            <path d="M2.05 2.05h2l2.66 12.42a2 2 0 0 0 2 1.58h9.78a2 2 0 0 0 1.95-1.57l1.65-7.43H5.12" />
          </svg>
          <span
            v-if="cartCount > 0"
            class="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-resort-gold px-1 text-[10px] font-bold text-resort-mountain shadow"
          >
            {{ cartCount }}
          </span>
        </NuxtLink>

        <NuxtLink
          prefetch-on="interaction"
          to="/rooms#accommodations"
          class="hidden xl:inline-flex items-center whitespace-nowrap stay-link rounded-full bg-resort-forest ring-1 ring-resort-gold/60 px-5 py-2.5 xl:px-6 xl:py-3 font-['playfair Display'] text-xs xl:text-sm font-semibold text-white transition-colors hover:bg-resort-botanical"
        >
          {{ t('Plan Your Stay','រៀបចំការស្នាក់នៅ') }}
        </NuxtLink>

        <button type="button" :aria-expanded="menuOpen" aria-controls="mobile-navigation"
          aria-label="Open navigation menu" class="grid size-11 place-items-center rounded-full border border-white/20 bg-white/5 text-white xl:hidden"
          @click="openMenu">
          <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </div>
    </div>

    <Teleport to="body">
      <dialog id="mobile-navigation" :lang="kh ? 'km' : 'en'" ref="drawer" aria-labelledby="mobile-navigation-title"
        class="mobile-drawer resort-menu fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[90vw] max-w-sm overflow-y-auto overscroll-contain border-l border-resort-gold/20 bg-resort-forest text-white shadow-2xl"
        @close="restoreScroll" @click.self="closeMenu">
        <div class="drawer-content flex min-h-full flex-col">
          <div class="flex items-center gap-3 border-b border-white/15 px-5 py-4">
            <CommonResponsiveImage :src="settings.images.logo?.url" :variants="settings.images.logo?.variants"
              loading="lazy" sizes="40px" fallback="/logo/samlot-diamond-logo-v1.webp" alt="" class="size-10 shrink-0 object-contain" />
            <h2 :lang="contentLanguage(settings.site_name)" id="mobile-navigation-title" class="min-w-0 flex-1 break-words font-['Cinzel'] text-sm font-semibold text-resort-gold">{{ settings.site_name }}</h2>
            <button type="button" autofocus aria-label="Close navigation menu" class="grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/5" @click="closeMenu">
              <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div class="space-y-2 px-4 pt-4 text-sm font-semibold">
            <NuxtLink to="/rooms#accommodations" class="flex min-h-11 items-center justify-between rounded-md bg-resort-gold px-4 py-3 text-resort-forest" @click="closeMenu">
              {{ t('Plan Your Stay','រៀបចំការស្នាក់នៅ') }} <span aria-hidden="true">&rarr;</span>
            </NuxtLink>
            <div class="grid">
              <NuxtLink to="/cart" class="flex min-h-11 flex-wrap items-center justify-center gap-1.5 rounded-lg border border-white/20 px-2 text-center" @click="closeMenu">
                {{ t('Your cart','កន្ត្រក') }} <span class="rounded-full bg-white/10 px-1.5 text-xs tabular-nums text-resort-gold">{{ cartCount }}</span>
              </NuxtLink>
            </div>
          </div>

          <nav aria-label="Mobile navigation" class="space-y-4 px-4 py-4">
            <section v-for="group in drawerGroups" :key="group.title">
              <h3 class="mb-1 text-xs font-semibold uppercase tracking-wider text-resort-gold">{{ group.title === 'Information' ? t(group.title,'ព័ត៌មាន') : t(group.title,'ស្វែងយល់ពីរមណីយដ្ឋាន') }}</h3>
              <ul class="space-y-0.5">
                <template v-for="link in group.links" :key="link.path">
                  <li v-if="link.path === '/gallery' && menuOpen">
                    <CommonDiscoverMenu mobile :is-active="isLinkActive" @navigate="closeMenu" />
                  </li>
                  <li>
                    <NuxtLink :to="link.path" :aria-current="isLinkActive(link.path) ? 'page' : undefined"
                      class="flex min-h-12 items-center gap-3 rounded-md border-l-2 px-2.5 text-sm focus-visible:outline-resort-gold"
                      :class="isLinkActive(link.path) ? 'border-resort-gold bg-white/10 font-semibold' : 'border-transparent hover:bg-white/5'"
                      @click="closeMenu">
                      <svg aria-hidden="true" class="size-4 shrink-0 text-resort-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path :d="link.icon" /></svg>
                      {{ t(link.label, link.km) }}
                    </NuxtLink>
                  </li>
                </template>
              </ul>
            </section>
          </nav>

          <address v-if="contactLinks.length" class="mt-auto border-t border-white/10 px-4 py-2 not-italic">
            <NuxtLink v-for="item in contactLinks" :key="item.url" :to="item.url"
              class="flex min-h-11 items-start gap-2.5 rounded-md px-1 py-2.5 text-sm leading-5 text-white/85 [overflow-wrap:anywhere] hover:text-resort-gold" @click="closeMenu">
              <svg aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-resort-gold" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
                <path :d="item.icon" />
              </svg>
              <span class="min-w-0">{{ item.label }}</span>
            </NuxtLink>
          </address>
        </div>
      </dialog>
    </Teleport>
  </header>
</template>

<style scoped>
.mobile-drawer::backdrop {
  background: rgb(5 15 12 / 55%);
}

.drawer-content {
  padding-top: env(safe-area-inset-top);
  padding-right: env(safe-area-inset-right);
  padding-bottom: env(safe-area-inset-bottom);
}

@media (prefers-reduced-motion: no-preference) {
  .mobile-drawer {
    transform: translateX(100%);
    transition: transform var(--drawer-time, 240ms) ease, display var(--drawer-time, 240ms) allow-discrete, overlay var(--drawer-time, 240ms) allow-discrete;
  }

  .mobile-drawer[open] {
    transform: translateX(0);
  }

  .mobile-drawer::backdrop {
    transition: background-color var(--drawer-time, 240ms) ease, display var(--drawer-time, 240ms) allow-discrete, overlay var(--drawer-time, 240ms) allow-discrete;
  }

  .mobile-drawer:not([open])::backdrop {
    background-color: transparent;
  }

  @starting-style {
    .mobile-drawer[open] {
      transform: translateX(100%);
    }

    .mobile-drawer[open]::backdrop {
      background-color: transparent;
    }
  }
}
</style>

<style scoped>

.language {
  display:grid; place-items:center; flex:0 0 44px; height:44px;
  color:white; font-weight:600; font-size:15px;
}
.language span { grid-area:1/1; opacity:0 }
.language .visible { opacity:1 }
.site-nav .stay-link { min-width:150px; justify-content:center; background:none; color:#fff }
.site-nav .stay-link:hover { background:rgb(5, 117, 39) }
@media (prefers-reduced-motion:no-preference) {
  :global(html.switching-language .site-nav .language) { view-transition-name: resort-language }
  .language span { transition:opacity 220ms ease, transform 280ms ease; transform:translateY(4px) }
  .language .visible { transform:translateY(0) }
  :global(html.switching-language .site-nav .language span) { transition:none }
}
.site-nav nav a { display:flex; align-items:center; min-height:44px; padding-block:0 }
.site-nav nav a:lang(km) { letter-spacing:0; font-size:15px }
.site-nav { transition:background-color var(--drawer-time),height var(--drawer-time) }
@media(min-width:1280px) and (max-width:1499px) { .site-nav nav ul { gap:13px } .site-nav nav a { font-size:13px } }
@media(max-width:380px) { .site-nav { padding-inline:10px } .group { max-width:116px } }

</style>

<style scoped>

/* soften the page behind discover while keeping the header interactive */
@media (min-width:1280px) {
  .site-nav::before {
    content:"";
    position:fixed;
    inset:0;
    z-index:-1;
    background:rgb(8 35 26 / 14%);
    backdrop-filter:blur(7px);
    visibility:hidden;
    opacity:0;
  }
  .site-nav:has(.discover button[aria-expanded=true])::before {
    visibility:visible;
    opacity:1;
  }
}
@media (prefers-reduced-motion:no-preference) {
  .site-nav::before { transition:opacity 220ms ease, visibility 220ms }
}
.mobile-drawer:has(.discover button[aria-expanded=true])::backdrop { backdrop-filter:blur(7px) }

/* the hero already provides contrast behind the transparent header */
.site-nav.home-nav { background-image:none; border-bottom:1px solid transparent }
@media(prefers-reduced-motion:no-preference) {
  .site-nav > div > nav li > a::after {
    content:""; position:absolute; inset:auto 0 0; height:2px;
    background:var(--resort-gold); transform:scaleX(0); transform-origin:left;
    transition:transform var(--quick) ease-out;
  }
  .site-nav > div > nav li > a:is(:hover,:focus-visible)::after { transform:scaleX(1) }
  .site-nav .nav-marker { transform-origin:left; animation:mark-page 240ms ease-out }
  @keyframes mark-page { from { transform:scaleX(0) } }
  .site-nav.home-nav { transition:background-color 360ms ease, height 420ms cubic-bezier(.25,.65,.3,1), box-shadow 360ms ease }
}

</style>

<style>
@media (prefers-reduced-motion: no-preference) {
  html.switching-language::view-transition-group(root),
  html.switching-language::view-transition-old(root),
  html.switching-language::view-transition-new(root) {
    animation-duration: 380ms;
    animation-timing-function: cubic-bezier(.4, 0, .2, 1);
  }
  ::view-transition-old(resort-language) { animation: language-out 160ms ease-in both }
  ::view-transition-new(resort-language) { animation: language-in 260ms 110ms ease-out both }
  @keyframes language-out { to { opacity:0; transform:translateY(-6px) } }
  @keyframes language-in { from { opacity:0; transform:translateY(6px) } }
}
</style>
