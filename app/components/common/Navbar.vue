<!-- app/components/AppHeader.vue -->
<script setup lang="ts">
const settings = useWebsiteSettings()
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from '#app'

const route = useRoute()
const { itemCount: cartCount, initCart } = useCart()

const isScrolled = ref(false)
const menuOpen = ref(false)

const primaryLinks = [
  { path: '/gallery', label: 'The Moments' },
  { path: '/rooms', label: 'Stays & Dining' },
  { path: '/experiences', label: 'Samlot Guide' },
  { path: '/contact', label: 'Location' },
]

const drawer = ref<HTMLDialogElement>()
let previousOverflow: string | undefined
const drawerGroups = [
  { title: 'Explore the resort', links: [
    { path: '/', label: 'Home', icon: 'm3 10 9-7 9 7v10H3zm6 10v-6h6v6' },
    { path: '/rooms', label: 'Rooms & villas', icon: 'M3 19V7m0 6h18v6M6 13V9h5v4m0-3h6a4 4 0 0 1 4 4' },
    { path: '/gallery', label: 'The Moments', icon: 'M3 4h18v16H3zm0 12 6-5 4 4 3-2 5 4M16 8h.01' },
    { path: '/experiences', label: 'Samlot Guide', icon: 'm3 18 6-10 4 6 3-4 5 8zM17 6h.01' },
    { path: '/events', label: 'Events', icon: 'M4 6h16v14H4zM8 3v6m8-6v6M4 11h16' },
  ] },
  { title: 'Information', links: [
    { path: '/about-us', label: 'About us', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 8v5m0-8h.01' },
    { path: '/blog', label: 'Blog', icon: 'M6 3h8l4 4v14H6zm8 0v5h4M9 12h6m-6 4h6' },
    { path: '/contact', label: 'Location & contact', icon: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0zm-7-2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z' },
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

const lightTopRoutes = new Set(['/farm', '/cart'])

const hasSolidHeader = computed(
  () => isScrolled.value || lightTopRoutes.has(route.path)
)

const isLinkActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

const handleScroll = () => {
  if (!import.meta.client) return
  isScrolled.value = window.scrollY > 50
}

const handleResize = () => {
  if (!import.meta.client) return
  if (window.innerWidth >= 1024 && menuOpen.value) {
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
  <header
    :class="[
      'left-0 top-0 z-[1000] w-full transition-all duration-300 ease-in-out px-4 sm:px-6 md:px-8 xl:px-12 font-[\'Inter\',sans-serif]',
      route.path === '/booking' ? 'max-lg:!fixed max-lg:!h-16 max-lg:!bg-[#132D25] max-lg:!bg-none' : '',
      hasSolidHeader
        ? 'fixed h-[72px] md:h-[82px] bg-[#0B1B20]/90 backdrop-blur-md shadow-lg border-b border-white/10'
        : 'absolute h-[84px] md:h-[104px] bg-gradient-to-b from-[#0B1B20]/65 via-black/25 to-transparent'
    ]"
  >
    <div
      class="mx-auto grid h-full max-w-[1400px] grid-cols-[minmax(0,1fr)_auto] items-center lg:grid-cols-[1fr_auto_1fr]"
    >
      <!-- Desktop Left Navigation -->
      <nav aria-label="Primary Navigation" class="hidden lg:flex">
        <ul class="flex items-center gap-5 xl:gap-7">
          <li
            v-for="link in primaryLinks"
            :key="link.path"
          >
            <NuxtLink
              :to="link.path"
              class="relative whitespace-nowrap pb-1 font-['Cinzel'] text-xs xl:text-sm tracking-wide text-white/95 transition-all duration-300 hover:text-[#D4AF37]"
              :class="{ 'text-[#D4AF37]': isLinkActive(link.path) }"
              @click="closeMenu"
            >
              {{ link.label }}
              <span
                v-if="isLinkActive(link.path)"
                class="absolute bottom-0 left-0 h-[2px] w-full bg-[#D4AF37]"
              />
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <!-- Center Logo & Resort Mark -> Home Page -->
      <NuxtLink
        to="/"
        :aria-label="settings.site_name + ' Home'"
        @click="closeMenu"
        class="group flex cursor-pointer flex-col items-start justify-center lg:items-center focus-visible:outline focus-visible:outline-[#D4AF37]"
      >
        <div
          :class="[
            'transition-all duration-300 flex flex-col items-center group-hover:scale-105',
            hasSolidHeader
              ? 'h-[40px] w-[40px] md:h-[46px] md:w-[46px]'
              : 'h-[46px] w-[46px] md:h-[56px] md:w-[56px]'
          ]"
        >
          <CommonResponsiveImage
            :src="settings.images.logo?.url"
            :variants="settings.images.logo?.variants"
            sizes="(min-width: 768px) 56px, 46px"
            fallback="/logo/samlot-diamond-logo-v1.webp"
            :alt="settings.site_name"
            class="h-full w-full object-contain"
          />
        </div>
        <span
          :class="[
            'mt-0.5 font-[\'Cinzel\'] max-w-full truncate text-[9px] md:text-[10px] font-semibold uppercase tracking-[2.5px] lg:whitespace-nowrap transition-colors',
            isLinkActive('/') ? 'text-[#D4AF37]' : 'text-white group-hover:text-[#D4AF37]'
          ]"
        >
          {{ settings.brand_name }}
        </span>
      </NuxtLink>

      <!-- Right Actions -->
      <div class="flex items-center justify-end gap-2 sm:gap-4 xl:gap-5">
        <!-- Reservation Contact -->
        <div v-if="settings.phone" class="hidden 2xl:block text-right">
          <p class="font-['Inter'] text-[10px] uppercase tracking-widest text-white/65">
            Reservations
          </p>
          <a
            :href="'tel:' + settings.phone.replace(/[^+0-9]/g, '')"
            class="font-['Inter'] text-xs xl:text-sm text-white transition hover:text-[#D4AF37]"
          >
            {{ settings.phone }}
          </a>
        </div>

        <!-- Order Cart Icon -->
        <NuxtLink
          to="/cart"
          :aria-label="`Your cart, ${cartCount} items`"
          title="Order Cart"
          @click="closeMenu"
          :class="[
            'relative inline-flex size-11 lg:size-10 items-center justify-center rounded-full border transition-all duration-300 hover:scale-105',
            isLinkActive('/cart')
              ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-[#D4AF37]'
              : 'border-white/20 bg-white/5 text-white hover:border-[#D4AF37] hover:text-[#D4AF37]'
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
            class="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#D4AF37] px-1 text-[10px] font-bold text-[#0B1B20] shadow"
          >
            {{ cartCount }}
          </span>
        </NuxtLink>

        <!-- CTA Book & Pay Button -->
        <NuxtLink
          :to="cartCount ? '/cart' : '/booking'"
          class="hidden lg:inline-flex items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#B89248] via-[#F0D98A] to-[#C5A45A] px-5 py-2.5 xl:px-6 xl:py-3 font-['Inter'] text-xs xl:text-sm font-semibold text-[#49351C] shadow-md transition-all duration-300 hover:scale-105 hover:brightness-105"
        >
          Book &amp; Pay
        </NuxtLink>

        <button type="button" :aria-expanded="menuOpen" aria-controls="mobile-navigation"
          aria-label="Open navigation menu" class="grid size-11 place-items-center rounded-full border border-white/20 bg-white/5 text-white lg:hidden"
          @click="openMenu">
          <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16" /></svg>
        </button>
      </div>
    </div>

    <Teleport to="body">
      <dialog id="mobile-navigation" ref="drawer" aria-labelledby="mobile-navigation-title"
        class="mobile-drawer fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none w-[90vw] max-w-sm overflow-y-auto overscroll-contain border-l border-[#D4AF37]/20 bg-[#132D25] text-white shadow-2xl"
        @close="restoreScroll" @click.self="closeMenu">
        <div class="drawer-content flex min-h-full flex-col">
          <div class="flex items-center gap-3 border-b border-white/10 px-4 py-3">
            <CommonResponsiveImage :src="settings.images.logo?.url" :variants="settings.images.logo?.variants"
              sizes="40px" fallback="/logo/samlot-diamond-logo-v1.webp" alt="" class="size-10 shrink-0 object-contain" />
            <h2 id="mobile-navigation-title" class="min-w-0 flex-1 break-words font-['Cinzel'] text-sm font-semibold text-[#E9C974]">{{ settings.site_name }}</h2>
            <button type="button" autofocus aria-label="Close navigation menu" class="grid size-11 shrink-0 place-items-center rounded-full border border-white/20 bg-white/5" @click="closeMenu">
              <svg aria-hidden="true" class="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18" /></svg>
            </button>
          </div>

          <div class="space-y-2 px-4 pt-4 text-sm font-semibold">
            <NuxtLink to="/booking" class="flex min-h-11 items-center justify-between rounded-lg bg-[#E9C974] px-3 py-2 text-[#132D25]" @click="closeMenu">
              Book your stay <span aria-hidden="true">&rarr;</span>
            </NuxtLink>
            <div class="grid grid-cols-2 gap-2">
              <NuxtLink to="/rooms#full-menu" class="flex min-h-11 items-center justify-center rounded-lg border border-white/20 px-2 text-center" @click="closeMenu">Order food</NuxtLink>
              <NuxtLink to="/cart" class="flex min-h-11 flex-wrap items-center justify-center gap-1.5 rounded-lg border border-white/20 px-2 text-center" @click="closeMenu">
                Your cart <span class="rounded-full bg-white/10 px-1.5 text-xs tabular-nums text-[#E9C974]">{{ cartCount }}</span>
              </NuxtLink>
            </div>
          </div>

          <nav aria-label="Mobile navigation" class="space-y-4 px-4 py-4">
            <section v-for="group in drawerGroups" :key="group.title">
              <h3 class="mb-1 text-xs font-semibold uppercase tracking-wider text-[#E9C974]">{{ group.title }}</h3>
              <ul class="space-y-0.5">
                <li v-for="link in group.links" :key="link.path">
                  <NuxtLink :to="link.path" :aria-current="isLinkActive(link.path) ? 'page' : undefined"
                    class="flex min-h-11 items-center gap-2.5 rounded-md border-l-2 px-2.5 text-sm focus-visible:outline-[#E9C974]"
                    :class="isLinkActive(link.path) ? 'border-[#D4AF37] bg-white/10 font-semibold' : 'border-transparent hover:bg-white/5'"
                    @click="closeMenu">
                    <svg aria-hidden="true" class="size-4 shrink-0 text-[#E9C974]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path :d="link.icon" /></svg>
                    {{ link.label }}
                  </NuxtLink>
                </li>
              </ul>
            </section>
          </nav>

          <address v-if="contactLinks.length" class="mt-auto border-t border-white/10 px-4 py-2 not-italic">
            <NuxtLink v-for="item in contactLinks" :key="item.url" :to="item.url"
              class="flex min-h-11 items-start gap-2.5 rounded-md px-1 py-2.5 text-sm leading-5 text-white/85 [overflow-wrap:anywhere] hover:text-[#E9C974]" @click="closeMenu">
              <svg aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-[#E9C974]" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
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
    transition: transform 240ms ease, display 240ms allow-discrete, overlay 240ms allow-discrete;
  }

  .mobile-drawer[open] {
    transform: translateX(0);
  }

  .mobile-drawer::backdrop {
    transition: background-color 240ms ease, display 240ms allow-discrete, overlay 240ms allow-discrete;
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
