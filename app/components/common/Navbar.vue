<!-- app/components/AppHeader.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute } from '#app'

const route = useRoute()

const isScrolled = ref(false)
const menuOpen = ref(false)
const moreOpen = ref(false)
const staysMenuOpen = ref(false)

const primaryLinks = [
  { path: '/gallery', label: 'The Moments' },
  { path: '/experiences', label: 'Samlot Guide' },
  { path: '/contact', label: 'Location' },
]

const staysDiningLinks = [
  { path: '/rooms', label: 'Rooms & Villas' },
  { path: '/restaurant', label: 'Restaurant & Dining' },
  { path: '/farm', label: 'The Resort Farm' },
  { path: '/offers', label: 'Special Offers' },
  { path: '/events', label: 'Events' },

]



const allLinks = [
  { path: '/', label: 'Home' },
  { path: '/gallery', label: 'The Moments' },
  ...staysDiningLinks.filter((item) => item.path !== '/gallery'),
  { path: '/experiences', label: 'Samlot Guide' },
  { path: '/contact', label: 'Location' },
  { path: '/blog', label: 'Blog' },
  { path: '/about-us', label: 'About Us' },
]

const lightTopRoutes = new Set(['/farm'])

const hasSolidHeader = computed(
  () => isScrolled.value || lightTopRoutes.has(route.path)
)

const isLinkActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

const isStaysDiningActive = computed(() =>
  staysDiningLinks.some((link) => isLinkActive(link.path))
)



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

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape') {
    if (menuOpen.value) closeMenu()
    if (moreOpen.value) moreOpen.value = false
    if (staysMenuOpen.value) staysMenuOpen.value = false
  }
}

const toggleMenu = () => {
  menuOpen.value = !menuOpen.value
  if (import.meta.client) {
    document.body.style.overflow = menuOpen.value ? 'hidden' : ''
  }
}

const closeMenu = () => {
  menuOpen.value = false
  moreOpen.value = false
  staysMenuOpen.value = false
  if (import.meta.client) {
    document.body.style.overflow = ''
  }
}

watch(() => route.path, closeMenu)

onMounted(() => {
  handleScroll()
  window.addEventListener('scroll', handleScroll, { passive: true })
  window.addEventListener('resize', handleResize, { passive: true })
  window.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  if (import.meta.client) {
    window.removeEventListener('scroll', handleScroll)
    window.removeEventListener('resize', handleResize)
    window.removeEventListener('keydown', handleKeydown)
    document.body.style.overflow = ''
  }
})
</script>

<template>
  <header
    :class="[
      'left-0 top-0 z-[1000] w-full transition-all duration-300 ease-in-out px-4 sm:px-6 md:px-8 xl:px-12 font-[\'Inter\',sans-serif]',
      hasSolidHeader
        ? 'fixed h-[72px] md:h-[82px] bg-[#0B1B20]/90 backdrop-blur-md shadow-lg border-b border-white/10'
        : 'absolute h-[84px] md:h-[104px] bg-gradient-to-b from-[#0B1B20]/65 via-black/25 to-transparent'
    ]"
  >
    <div
      class="mx-auto grid h-full max-w-[1400px] grid-cols-[1fr_auto] items-center lg:grid-cols-[1fr_auto_1fr]"
    >
      <!-- Desktop Left Navigation -->
      <nav aria-label="Primary Navigation" class="hidden lg:flex">
        <ul class="flex items-center gap-5 xl:gap-7">
          <li>
            <NuxtLink
              to="/gallery"
              class="relative whitespace-nowrap pb-1 font-['Cinzel'] text-xs xl:text-sm tracking-wide text-white/95 transition-all duration-300 hover:text-[#D4AF37]"
              :class="{ 'text-[#D4AF37]': isLinkActive('/gallery') }"
              @click="closeMenu"
            >
              The Moments
              <span
                v-if="isLinkActive('/gallery')"
                class="absolute bottom-0 left-0 h-[2px] w-full bg-[#D4AF37]"
              />
            </NuxtLink>
          </li>

          <!-- Stays & Dining Dropdown -->
          <li
            class="relative"
            @mouseenter="staysMenuOpen = true"
            @mouseleave="staysMenuOpen = false"
          >
            <button
              type="button"
              :aria-expanded="staysMenuOpen"
              @click="staysMenuOpen = !staysMenuOpen"
              class="relative inline-flex items-center gap-1 whitespace-nowrap pb-1 font-['Cinzel'] text-xs xl:text-sm tracking-wide text-white/95 transition-all duration-300 hover:text-[#D4AF37] cursor-pointer"
              :class="{ 'text-[#D4AF37]': isStaysDiningActive }"
            >
              <span>Stays &amp; Dining</span>
              <svg
                :class="['h-3.5 w-3.5 transition-transform duration-200', staysMenuOpen ? 'rotate-180' : '']"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
              <span
                v-if="isStaysDiningActive"
                class="absolute bottom-0 left-0 h-[2px] w-full bg-[#D4AF37]"
              />
            </button>

            <transition name="fade">
              <div
                v-if="staysMenuOpen"
                class="absolute left-0 top-full pt-3 z-[1010] w-52"
              >
                <ul class="rounded-2xl border border-white/15 bg-[#0B1B20]/95 py-2 shadow-2xl backdrop-blur-md">
                  <li v-for="sub in staysDiningLinks" :key="sub.path">
                    <NuxtLink
                      :to="sub.path"
                      @click="closeMenu"
                      :class="[
                        'block px-4 py-2.5 font-[\'Cinzel\'] text-xs tracking-wide transition-colors',
                        isLinkActive(sub.path)
                          ? 'bg-white/10 text-[#D4AF37] font-semibold'
                          : 'text-white/90 hover:bg-white/5 hover:text-[#D4AF37]'
                      ]"
                    >
                      {{ sub.label }}
                    </NuxtLink>
                  </li>
                </ul>
              </div>
            </transition>
          </li>

          <li
            v-for="link in primaryLinks.slice(1)"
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
        aria-label="Samlot Diamond Resort Home"
        @click="closeMenu"
        class="group flex cursor-pointer flex-col items-center justify-center lg:justify-center focus:outline-none"
      >
        <div
          :class="[
            'transition-all duration-300 flex flex-col items-center group-hover:scale-105',
            hasSolidHeader
              ? 'h-[40px] w-[40px] md:h-[46px] md:w-[46px]'
              : 'h-[46px] w-[46px] md:h-[56px] md:w-[56px]'
          ]"
        >
          <img
            src="/logo/logo-b.png"
            alt="Samlot Diamond Resort"
            class="h-full w-full object-contain"
          >
        </div>
        <span
          :class="[
            'mt-0.5 font-[\'Cinzel\'] text-[9px] md:text-[10px] font-semibold uppercase tracking-[2.5px] whitespace-nowrap transition-colors',
            isLinkActive('/') ? 'text-[#D4AF37]' : 'text-white group-hover:text-[#D4AF37]'
          ]"
        >
          Samlot Diamond
        </span>
      </NuxtLink>

      <!-- Right Actions -->
      <div class="flex items-center justify-end gap-3 sm:gap-5 xl:gap-6">
        <!-- Reservation Contact -->
        <div class="hidden 2xl:block text-right">
          <p class="font-['Inter'] text-[10px] uppercase tracking-widest text-white/65">
            Reservations
          </p>
          <a
            href="tel:+855965533359"
            class="font-['Inter'] text-xs xl:text-sm text-white transition hover:text-[#D4AF37]"
          >
            +855 96 553 3359
          </a>
        </div>

        <!-- CTA Book & Pay Button -->
        <NuxtLink
          to="/booking"
          class="hidden lg:inline-flex items-center whitespace-nowrap rounded-full bg-gradient-to-r from-[#B89248] via-[#F0D98A] to-[#C5A45A] px-5 py-2.5 xl:px-6 xl:py-3 font-['Inter'] text-xs xl:text-sm font-semibold text-[#49351C] shadow-md transition-all duration-300 hover:scale-105 hover:brightness-105">
          Book &amp; Pay
        </NuxtLink>

        <!-- Mobile/Tablet Toggle -->
        <button
          type="button"
          :aria-expanded="menuOpen"
          aria-label="Toggle navigation menu"
          class="hamburger-toggle z-[1005] flex h-5 w-7 sm:h-6 sm:w-8 flex-col justify-between lg:hidden cursor-pointer"
          :class="{ 'is-active': menuOpen }"
          @click="toggleMenu"
        >
          <span />
          <span />
          <span />
        </button>
      </div>
    </div>

    <!-- Mobile/Tablet Fullscreen Menu -->
    <transition name="fade">
      <div
        v-if="menuOpen"
        class="fixed inset-0 z-[1001] overflow-y-auto bg-[#0B1B20]/95 backdrop-blur-md px-6 py-16 flex items-center justify-center"
      >
        <nav
          aria-label="Mobile Navigation"
          class="flex flex-col items-center w-full max-w-sm my-auto"
        >
          <NuxtLink
            to="/"
            @click="closeMenu"
            class="flex flex-col items-center mb-6 group"
          >
            <img
              src="/logo/logo-b.png"
              alt="Samlot Diamond Resort"
              class="mb-2 w-14 sm:w-16 transition-transform group-hover:scale-105"
            >
            <p class="font-['Cinzel'] text-xs uppercase tracking-[3px] text-[#D4AF37]">
              Samlot Diamond Resort
            </p>
          </NuxtLink>

          <NuxtLink
            v-for="link in allLinks"
            :key="link.path"
            :to="link.path"
            :class="[
              'mb-3 font-[\'Cinzel\'] text-base sm:text-lg tracking-widest transition hover:text-[#D4AF37]',
              isLinkActive(link.path) ? 'text-[#D4AF37]' : 'text-white'
            ]"
            @click="closeMenu"
          >
            {{ link.label }}
          </NuxtLink>

          <NuxtLink
            to="/booking"
            class="mt-5 rounded-full bg-[#C8A45D] px-8 py-3 font-['Inter'] text-sm font-semibold text-white transition-transform hover:scale-105"
            @click="closeMenu"
          >
            Book &amp; Pay
          </NuxtLink>

          <a
            href="tel:+855965533359"
            class="mt-4 font-['Inter'] text-xs tracking-widest text-white/75 hover:text-[#D4AF37]"
          >
            +855 96 553 3359
          </a>
        </nav>
      </div>
    </transition>
  </header>
</template>

<style scoped>
.hamburger-toggle span {
  height: 2px;
  width: 100%;
  border-radius: 9999px;
  background: white;
  transition: all 0.3s ease;
}

.hamburger-toggle.is-active span:nth-child(1) {
  transform: rotate(45deg) translate(6px, 6px);
}

.hamburger-toggle.is-active span:nth-child(2) {
  opacity: 0;
}

.hamburger-toggle.is-active span:nth-child(3) {
  transform: rotate(-45deg) translate(5px, -5px);
}

@media (max-width: 639px) {
  .hamburger-toggle.is-active span:nth-child(1) {
    transform: rotate(45deg) translate(4px, 5px);
  }
  .hamburger-toggle.is-active span:nth-child(3) {
    transform: rotate(-45deg) translate(4px, -4px);
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity .3s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>