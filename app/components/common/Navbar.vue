<!-- app/components/AppHeader.vue -->
<script setup lang="ts">
import { ref, computed, watch, onMounted, onBeforeUnmount } from 'vue'
import { useRoute, navigateTo } from '#app'

const route = useRoute()

const isScrolled = ref(false)
const menuOpen = ref(false)
const moreOpen = ref(false)

const primaryLinks = [
  { path: '/', label: 'Home' },
  { path: '/rooms', label: 'Rooms' },
  { path: '/experiences', label: 'Experiences' },
  { path: '/gallery', label: 'Gallery' },
  { path: '/blog', label: 'Blog' },
  { path: '/about-us', label: 'About Us' },
  { path: '/contact', label: 'Contact' },
]

const secondaryLinks = [
  { path: '/restaurant', label: 'Restaurant' },
  { path: '/farm', label: 'The Resort Farm' },
  { path: '/offers', label: 'Special Offers' },
  { path: '/events', label: 'Events' },
]

const allLinks = [...primaryLinks, ...secondaryLinks]

const lightTopRoutes = new Set(['/farm'])

const hasSolidHeader = computed(
  () => isScrolled.value || lightTopRoutes.has(route.path)
)

const isLinkActive = (path: string) => {
  if (path === '/') return route.path === '/'
  return route.path === path || route.path.startsWith(`${path}/`)
}

const isSecondaryActive = computed(() =>
  secondaryLinks.some((link) => isLinkActive(link.path))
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
      'left-0 top-0 z-[1000] w-full transition-all duration-300 ease-in-out px-4 sm:px-6 md:px-8 xl:px-12 font-[Inter,sans-serif]',
      hasSolidHeader
        ? 'fixed h-[70px] md:h-[80px] bg-black/85 backdrop-blur-md shadow-lg'
        : 'absolute h-[80px] md:h-[100px] bg-gradient-to-b from-black/55 to-transparent'
    ]"
  >
    <div
      class="mx-auto grid h-full max-w-[1400px] grid-cols-[1fr_auto] items-center lg:grid-cols-[1fr_auto_1fr]"
    >
      <!-- Desktop Navigation (Hidden on Mobile/Tablet) -->
      <nav aria-label="Primary Navigation" class="hidden lg:flex">
        <ul class="flex items-center gap-3.5 xl:gap-6">
          <li
            v-for="link in primaryLinks"
            :key="link.path"
          >
            <NuxtLink
              :to="link.path"
              class="relative whitespace-nowrap pb-1 font-['Cinzel'] text-xs xl:text-sm tracking-wide text-white transition-all duration-300 hover:text-[#D4AF37]"
              :class="{
                'text-[#D4AF37]': isLinkActive(link.path)
              }"
              @click="closeMenu"
            >
              {{ link.label }}

              <span
                v-if="isLinkActive(link.path)"
                class="absolute bottom-0 left-0 h-[2px] w-full bg-[#D4AF37]"
              />
            </NuxtLink>
          </li>

          <!-- Explore Dropdown for Resort Pages -->
          <li
            class="relative"
            @mouseenter="moreOpen = true"
            @mouseleave="moreOpen = false"
          >
            <button
              type="button"
              :aria-expanded="moreOpen"
              @click="moreOpen = !moreOpen"
              class="relative inline-flex items-center gap-1 whitespace-nowrap pb-1 font-['Cinzel'] text-xs xl:text-sm tracking-wide text-white transition-all duration-300 hover:text-[#D4AF37] cursor-pointer"
              :class="{ 'text-[#D4AF37]': isSecondaryActive }"
            >
              <span>Explore</span>
              <svg
                :class="['h-3.5 w-3.5 transition-transform duration-200', moreOpen ? 'rotate-180' : '']"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="2"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
              <span
                v-if="isSecondaryActive"
                class="absolute bottom-0 left-0 h-[2px] w-full bg-[#D4AF37]"
              />
            </button>

            <transition name="fade">
              <div
                v-if="moreOpen"
                class="absolute left-0 top-full pt-3 z-[1010] w-48"
              >
                <ul class="rounded-2xl border border-white/15 bg-black/95 py-2 shadow-2xl backdrop-blur-md">
                  <li v-for="sub in secondaryLinks" :key="sub.path">
                    <NuxtLink
                      :to="sub.path"
                      @click="closeMenu"
                      :class="[
                        'block px-4 py-2.5 font-[Cinzel] text-xs tracking-wide transition-colors',
                        isLinkActive(sub.path)
                          ? 'bg-white/10 text-[#D4AF37]'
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
        </ul>
      </nav>

      <!-- Center Logo (Scales based on scroll & screen size) -->
      <div
        class="flex cursor-pointer justify-start lg:justify-center"
        @click="navigateTo('/')"
      >
        <div
          :class="[
            'transition-all duration-300',
            hasSolidHeader
              ? 'h-[48px] w-[48px] md:h-[58px] md:w-[58px] lg:h-[68px] lg:w-[68px]'
              : 'h-[58px] w-[58px] md:h-[76px] md:w-[76px] lg:h-[96px] lg:w-[96px]'
          ]"
        >
          <img
            src="/logo/logo-b.png"
            alt="Samlot Diamond Resort"
            class="h-full w-full object-contain"
          >
        </div>
      </div>

      <!-- Right Actions (Scales gaps and padding) -->
      <div class="flex items-center justify-end gap-3 sm:gap-5 xl:gap-6">
        <!-- Reservation Contact (Visible only on very large screens) -->
        <div class="hidden 2xl:block text-right">
          <p class="text-[10px] xl:text-xs uppercase tracking-widest text-white/60">
            Reservations
          </p>

          <a
            href="tel:+855965533359"
            class="text-sm text-white transition hover:text-[#D4AF37]"
          >
            +855 96 553 3359
          </a>
        </div>

        <!-- Social Icons (Visible on Desktop) -->
        <div class="hidden gap-3 xl:gap-4 xl:flex">
          <a
            href="#"
            aria-label="Facebook"
            class="text-sm xl:text-base text-white/80 hover:text-[#D4AF37]"
          >
            <i class="fab fa-facebook-f" />
          </a>

          <a
            href="#"
            aria-label="Instagram"
            class="text-sm xl:text-base text-white/80 hover:text-[#D4AF37]"
          >
            <i class="fab fa-instagram" />
          </a>

          <a
            href="#"
            aria-label="TikTok"
            class="text-sm xl:text-base text-white/80 hover:text-[#D4AF37]"
          >
            <i class="fab fa-tiktok" />
          </a>
        </div>

        <!-- CTA Book Now Button (Visible on Desktop) -->
        <NuxtLink
          to="/booking"
          class="hidden lg:inline-flex items-center whitespace-nowrap rounded-full bg-[#D4AF37] px-5 py-2.5 xl:px-6 xl:py-3 text-xs xl:text-sm font-semibold text-black transition-all duration-300 hover:scale-105 hover:bg-[#c89c2b]"
        >
          Book Now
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
        class="fixed inset-0 z-[1001] overflow-y-auto bg-black/95 backdrop-blur-md px-6 py-16 flex items-center justify-center"
      >
        <nav
          aria-label="Mobile Navigation"
          class="flex flex-col items-center w-full max-w-sm my-auto"
        >
          <!-- Responsive Menu Logo -->
          <img
            src="/logo/logo-b.png"
            alt="Samlot Diamond Resort"
            class="mb-6 sm:mb-8 w-16 sm:w-20"
          >

          <!-- Responsive Menu Links -->
          <NuxtLink
            v-for="link in allLinks"
            :key="link.path"
            :to="link.path"
            :class="[
              'mb-3 sm:mb-4 font-[Cinzel] text-lg sm:text-xl tracking-widest transition hover:text-[#D4AF37]',
              isLinkActive(link.path) ? 'text-[#D4AF37]' : 'text-white'
            ]"
            @click="closeMenu"
          >
            {{ link.label }}
          </NuxtLink>

          <!-- Responsive Menu Button -->
          <NuxtLink
            to="/booking"
            class="mt-5 sm:mt-6 rounded-full bg-[#D4AF37] px-8 py-3 text-sm sm:text-base font-semibold text-black transition-transform hover:scale-105"
            @click="closeMenu"
          >
            Book Now
          </NuxtLink>

          <!-- Mobile Phone Link -->
          <a
            href="tel:+855965533359"
            class="mt-4 text-xs tracking-widest text-white/70 hover:text-[#D4AF37]"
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