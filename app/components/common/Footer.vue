<!-- app/components/AppFooter.vue -->
<script setup lang="ts">
import { ref } from 'vue'

const settings = useWebsiteSettings()
const socials = computed(() => [
  { name: 'Facebook', icon: '/picture/facebook.png', url: settings.value.facebook_url },
  { name: 'Instagram', icon: '/picture/instagram.png', url: settings.value.instagram_url },
  { name: 'Telegram', icon: '/picture/telegram.png', url: settings.value.telegram_url },
].filter(link => link.url))

const { submitContact } = useApi()

const email = ref('')
const isSubmitting = ref(false)
const statusMessage = ref('')
const isError = ref(false)

const exploreLinks = [
  { to: '/', label: 'Home' },
  { to: '/rooms', label: 'Rooms & Villas' },
  { to: '/experiences', label: 'Samlot Guide' },
  { to: '/gallery', label: 'The Moments' },
  { to: '/contact', label: 'Location' },
  { to: '/booking', label: 'Book & Pay' },
]

const subscribe = async () => {
  const cleanEmail = email.value.trim()
  if (!cleanEmail || isSubmitting.value) return

  isSubmitting.value = true
  statusMessage.value = ''
  isError.value = false

  try {
    await submitContact({
      name: cleanEmail,
      email: cleanEmail,
      subject: 'Newsletter Subscription',
      message: `Subscribed via footer: ${cleanEmail}`,
    })
    email.value = ''
    statusMessage.value = 'Thank you for subscribing to ' + settings.value.site_name + ' updates.'
  } catch {
    isError.value = true
    statusMessage.value = 'Subscription could not be submitted. Please try again.'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <footer
    class="relative z-10 border-t border-white/10 bg-[#102820] px-4 sm:bg-[#0B1B20]/95 sm:px-6 md:px-8 xl:px-12 pt-7 pb-5 sm:pt-14 sm:pb-10 md:pt-16 md:pb-12 text-white backdrop-blur-md font-['Inter',sans-serif]"
  >
    <div class="mx-auto max-w-[1400px]">
      <!-- Main 4-Column Grid -->
      <div
        class="grid grid-cols-1 gap-5 pb-5 sm:gap-10 sm:pb-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.2fr_1.4fr] lg:gap-8 xl:gap-12"
      >
        <!-- Brand Column (Matches Navbar Center Mark) -->
        <div class="flex min-w-0 flex-col items-start text-left">
          <NuxtLink
            to="/"
            :aria-label="settings.site_name + ' Home'"
            class="group inline-flex items-center gap-2 sm:flex-col sm:items-start sm:gap-0"
          >
            <div class="flex size-10 shrink-0 sm:size-12 md:size-14 items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <CommonResponsiveImage
                :src="settings.images.logo?.url"
                :variants="settings.images.logo?.variants"
                sizes="(min-width: 768px) 56px, (min-width: 640px) 48px, 40px"
                fallback="/logo/samlot-diamond-logo-v1.webp"
                :alt="settings.site_name"
                class="h-full w-full object-contain"
              />
            </div>
            <span class="sm:mt-1.5 font-['Cinzel'] text-[10px] md:text-xs font-semibold uppercase tracking-[2.5px] text-[#D4AF37]">
              {{ settings.brand_name }}
            </span>
          </NuxtLink>

          <p class="mt-2 max-w-[280px] break-words sm:mt-4 text-xs sm:text-sm leading-relaxed text-white/70">
            {{ settings.footer_description }}
          </p>
        </div>

        <!-- Explore Column -->
        <div class="min-w-0 border-t border-white/10 pt-4 text-left sm:border-t-0 sm:pt-0">
          <h4 class="mb-2 sm:mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-[#D4AF37]">
            Explore
          </h4>

          <ul class="grid grid-cols-2 gap-x-3 gap-y-1 sm:block sm:space-y-2.5 md:space-y-3">
            <li v-for="item in exploreLinks" :key="item.to">
              <NuxtLink
                :to="item.to"
                class="block py-1.5 sm:inline sm:py-0 font-['Cinzel'] text-xs md:text-sm tracking-wide text-white/80 transition-colors hover:text-[#D4AF37]"
              >
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Contact Column -->
        <div class="min-w-0 border-t border-white/10 pt-4 text-left sm:border-t-0 sm:pt-0">
          <h4 class="mb-2 sm:mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-[#D4AF37]">
            Contact
          </h4>

          <address class="min-w-0 space-y-2 text-xs not-italic leading-relaxed text-white/80 md:text-sm">
            <div v-if="settings.street_address || settings.map_url" class="flex items-start gap-2">
              <svg aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-[#D4AF37] sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
              <NuxtLink :to="settings.map_url || '/contact'" class="min-w-0 [overflow-wrap:anywhere] hover:text-[#D4AF37]">
                {{ settings.street_address || 'Get directions' }}
              </NuxtLink>
            </div>
            <a v-if="settings.email" :href="'mailto:' + settings.email" class="flex min-w-0 items-start gap-2 hover:text-[#D4AF37]">
              <svg aria-hidden="true" class="size-4 shrink-0 text-[#D4AF37] sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
              <span class="min-w-0 [overflow-wrap:anywhere]">{{ settings.email }}</span>
            </a>
            <a v-if="settings.phone" :href="'tel:' + settings.phone.replace(/[^+0-9]/g, '')" class="flex items-start gap-2 hover:text-[#D4AF37]">
              <svg aria-hidden="true" class="size-4 shrink-0 text-[#D4AF37] sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2z"/></svg>
              {{ settings.phone }}
            </a>
          </address>
        </div>

        <!-- Newsletter & Social Column -->
        <div class="min-w-0 border-t border-white/10 pt-4 text-left sm:border-t-0 sm:pt-0">
          <h4 class="mb-2 sm:mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-[#D4AF37]">
            Stay Updated
          </h4>

          <p class="mb-2.5 sm:mb-4 text-xs md:text-sm leading-relaxed text-white/70">
            Receive seasonal orchard harvest updates, room offers, and resort news.
          </p>

          <form
            class="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex sm:flex-row sm:gap-2.5 lg:flex-col xl:flex-row"
            @submit.prevent="subscribe"
          >
            <input
              v-model="email"
              type="email"
              aria-label="Newsletter email address"
              autocomplete="email"
              required
              placeholder="Your email address"
              class="h-11 min-w-0 w-full flex-1 rounded-lg sm:rounded-full border border-white/15 bg-white/5 px-3 text-base sm:px-4 sm:text-sm text-white outline-none transition placeholder:text-white/40 focus:border-[#D4AF37]"
            >

            <button
              type="submit"
              :disabled="isSubmitting"
              class="h-11 cursor-pointer whitespace-nowrap rounded-lg sm:rounded-full bg-gradient-to-r from-[#B89248] via-[#F0D98A] to-[#C5A45A] px-3 sm:px-5 text-xs sm:text-sm font-semibold text-[#49351C] shadow-md transition-all duration-300 hover:scale-[1.02] hover:brightness-105 disabled:opacity-60"
            >
              {{ isSubmitting ? 'Sending...' : 'Subscribe' }}
            </button>
          </form>

          <p
            v-if="statusMessage" role="status"
            :class="[
              'mt-2.5 text-xs',
              isError ? 'text-red-300' : 'text-[#D4AF37]'
            ]"
          >
            {{ statusMessage }}
          </p>

          <div v-if="socials.length" class="mt-3 flex flex-wrap gap-2 sm:mt-5 sm:gap-3">
            <a v-for="link in socials" :key="link.name" :href="link.url" :aria-label="link.name"
              class="flex size-11 sm:size-10 items-center justify-center rounded-full border border-white/15 bg-white/5 hover:border-[#D4AF37]">
              <img :src="link.icon" alt="" class="size-4">
            </a>
          </div>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="flex flex-col items-start justify-between gap-1.5 border-t border-white/10 pt-3 text-left text-[11px] sm:gap-3 sm:pt-6 sm:text-xs text-white/50 sm:flex-row sm:text-left">
        <p v-if="settings.footer_copyright">{{ settings.footer_copyright }}</p>
        <p class="font-['Cinzel'] tracking-wider text-white/60">
          Reserve First • Pay via Bakong KHQR, Bank Transfer or at Resort
        </p>
      </div>
    </div>
  </footer>
</template>
