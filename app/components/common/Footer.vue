<!-- app/components/AppFooter.vue -->
<script setup lang="ts">
const { kh, t } = useResortLanguage()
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
  { to: '/', label: 'Home', km: 'ទំព័រដើម' },
  { to: '/rooms#accommodations', label: 'Stays', km: 'ស្នាក់នៅ' },
  { to: '/rooms#full-menu', label: 'Dining', km: 'អាហារ' },
  { to: '/rooms#orchard', label: 'Orchard', km: 'ចម្ការ' },
  { to: '/experiences', label: 'Experiences', km: 'បទពិសោធន៍' },
  { to: '/gallery', label: 'Gallery', km: 'កម្រងរូបភាព' },
  { to: '/contact', label: 'Contact', km: 'ទំនាក់ទំនង' },
  { to: '/booking', label: 'Plan Your Stay', km: 'រៀបចំការស្នាក់នៅ' },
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
  <footer :lang="kh ? 'km' : 'en'"
    class="site-footer relative z-10 border-t border-white/10 bg-resort-forest px-4 sm:bg-resort-mountain/95 sm:px-6 md:px-8 xl:px-12 pt-7 pb-5 sm:pt-14 sm:pb-10 md:pt-16 md:pb-12 text-white backdrop-blur-md font-['Inter',sans-serif]"
  >
    <div class="mx-auto max-w-[1400px]">
      <!-- Main 4-Column Grid -->
      <div
        class="grid grid-cols-1 gap-5 pb-5 sm:gap-10 sm:pb-12 sm:grid-cols-2 xl:grid-cols-[1.1fr_.8fr_1.2fr_1.25fr] lg:gap-8 xl:gap-12"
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
                loading="lazy"
                fallback="/logo/samlot-diamond-logo-v1.webp"
                :alt="settings.site_name"
                class="h-full w-full object-contain"
              />
            </div>
            <span :lang="contentLanguage(settings.brand_name)" class="sm:mt-1.5 font-['Cinzel'] text-[10px] md:text-xs font-semibold uppercase tracking-[2.5px] text-resort-gold">
              {{ settings.brand_name }}
            </span>
          </NuxtLink>

          <p :lang="contentLanguage(settings.footer_description)" class="mt-2 max-w-[280px] break-words sm:mt-4 text-xs sm:text-sm leading-relaxed text-white/70">
            {{ settings.footer_description }}
          </p>
        </div>

        <!-- Explore Column -->
        <div class="min-w-0 border-t border-white/10 pt-4 text-left sm:border-t-0 sm:pt-0">
          <h4 class="mb-2 sm:mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-resort-gold">
            {{ t('Explore','ស្វែងយល់') }}
          </h4>

          <ul class="grid grid-cols-2 gap-x-3 gap-y-1">
            <li v-for="item in exploreLinks" :key="item.to">
              <NuxtLink
                :to="item.to"
                class="flex items-center min-h-11 xl:min-h-8 font-['Cinzel'] text-xs md:text-sm tracking-wide text-white/80 transition-colors hover:text-resort-gold"
              >
                {{ t(item.label, item.km) }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Contact Column -->
        <div class="min-w-0 border-t border-white/10 pt-4 text-left sm:border-t-0 sm:pt-0">
          <h4 class="mb-2 sm:mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-resort-gold">
            {{ t('Contact','ទំនាក់ទំនង') }}
          </h4>

          <address class="min-w-0 space-y-2 text-xs not-italic leading-relaxed text-white/80 md:text-sm">
            <div v-if="settings.street_address || settings.map_url" class="flex items-start gap-2">
              <svg aria-hidden="true" class="mt-0.5 size-4 shrink-0 text-resort-gold sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>
              <NuxtLink :lang="contentLanguage(settings.street_address)" :to="settings.map_url || '/contact'" class="min-w-0 [overflow-wrap:anywhere] hover:text-resort-gold">
                {{ settings.street_address || 'Get directions' }}
              </NuxtLink>
            </div>
            <a v-if="settings.email" :href="'mailto:' + settings.email" class="flex min-w-0 items-start gap-2 hover:text-resort-gold">
              <svg aria-hidden="true" class="size-4 shrink-0 text-resort-gold sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>
              <span class="min-w-0 [overflow-wrap:anywhere]">{{ settings.email }}</span>
            </a>
            <a v-if="settings.phone" :href="'tel:' + settings.phone.replace(/[^+0-9]/g, '')" class="flex items-start gap-2 hover:text-resort-gold">
              <svg aria-hidden="true" class="size-4 shrink-0 text-resort-gold sm:hidden" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2z"/></svg>
              {{ settings.phone }}
            </a>
            <p v-if="settings.public_hours" class="whitespace-pre-line" :lang="contentLanguage(settings.public_hours)">{{ settings.public_hours }}</p>
          </address>
        </div>

        <!-- Newsletter & Social Column -->
        <div class="min-w-0 border-t border-white/10 pt-4 text-left sm:border-t-0 sm:pt-0">
          <h4 class="mb-2 sm:mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-resort-gold">
            {{ t('Stay updated','ព័ត៌មានថ្មីៗ') }}
          </h4>

          <p class="mb-2.5 sm:mb-4 text-xs md:text-sm leading-relaxed text-white/70">
            {{ t('Seasonal harvests and news from the resort.', 'ដំណឹងពីរដូវប្រមូលផល និងរមណីយដ្ឋាន។') }}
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
              class="h-11 min-w-0 w-full flex-1 rounded-lg sm:rounded-full border border-white/15 bg-white/5 px-3 text-base sm:px-4 sm:text-sm text-white outline-none transition placeholder:text-white/75 focus:border-resort-gold"
            >

            <button
              type="submit"
              :disabled="isSubmitting"
              class="h-11 cursor-pointer whitespace-nowrap rounded-lg sm:rounded-full bg-resort-surface px-3 sm:px-5 text-xs sm:text-sm font-semibold text-resort-forest shadow-md transition-all duration-300 hover:scale-[1.02] hover:brightness-105 disabled:opacity-60"
            >
              {{ isSubmitting ? t('Sending…','កំពុងផ្ញើ…') : t('Subscribe','ជាវព័ត៌មាន') }}
            </button>
          </form>

          <p
            v-if="statusMessage" role="status"
            :class="[
              'mt-2.5 text-xs',
              isError ? 'text-red-300' : 'text-resort-gold'
            ]"
          >
            {{ statusMessage }}
          </p>

          <div v-if="socials.length" class="mt-3 flex flex-wrap gap-2 sm:mt-5 sm:gap-3">
            <a v-for="link in socials" :key="link.name" :href="link.url" :aria-label="link.name"
              class="flex size-11 sm:size-10 items-center justify-center rounded-full border border-white/15 bg-white/5 hover:border-resort-gold">
              <img :src="link.icon" alt="" class="size-4">
            </a>
          </div>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="flex flex-col items-start justify-between gap-1.5 border-t border-white/10 pt-3 text-left text-[11px] sm:gap-3 sm:pt-6 sm:text-xs text-white/80 sm:flex-row sm:text-left">
        <p v-if="settings.footer_copyright">{{ settings.footer_copyright }}</p>
        <p class="font-['Cinzel'] tracking-wider text-white/80">
          <NuxtLink to="/privacy">{{ t('Privacy','ឯកជនភាព') }}</NuxtLink> · <NuxtLink to="/terms">{{ t('Terms','លក្ខខណ្ឌ') }}</NuxtLink>
        </p>
      </div>
    </div>
  </footer>
</template>
