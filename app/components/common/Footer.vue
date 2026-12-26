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
  <footer
    :lang="kh ? 'km' : 'en'"
    class="site-footer relative z-10 bg-resort-forest text-white font-['playfair_display']"
  >
    <div class="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12 lg:py-14">
      <!-- Main 3-Column Grid -->
      <div class="grid grid-cols-1 gap-8 sm:grid-cols-2 sm:gap-10 lg:grid-cols-3 lg:gap-10 xl:gap-12">
        <!-- Brand Column -->
        <div class="flex min-w-0 flex-col items-start text-left sm:col-span-2 lg:col-span-1">
          <NuxtLink
            to="/"
            :aria-label="(settings.site_name || settings.brand_name || 'Samlot') + ' — ' + t('Home', 'ទំព័រដើម')"
            class="group inline-flex items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold sm:flex-col sm:items-start sm:gap-1.5"
          >
            <div class="flex size-10 shrink-0 items-center justify-center transition-transform duration-300 group-hover:scale-105 sm:size-12 md:size-14">
              <CommonResponsiveImage
                :src="settings.images?.logo?.url"
                :variants="settings.images?.logo?.variants"
                sizes="(min-width: 768px) 56px, (min-width: 640px) 48px, 40px"
                loading="lazy"
                fallback="/logo/samlot-diamond-logo-v1.webp"
                :alt="settings.site_name || settings.brand_name || 'Samlot'"
                class="h-full w-full object-contain"
              />
            </div>
            <span
              :lang="contentLanguage(settings.brand_name)"
              :class="[
                'text-resort-gold',
                kh
                  ? 'text-xs font-semibold tracking-normal md:text-sm'
                  : `font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[2.5px] md:text-xs`
              ]"
            >
              {{ settings.brand_name }}
            </span>
          </NuxtLink>

          <p
            v-if="settings.footer_description"
            :lang="contentLanguage(settings.footer_description)"
            class="mt-3 max-w-xs break-words text-xs leading-relaxed text-white/75 sm:mt-4 sm:text-sm"
          >
            {{ settings.footer_description }}
          </p>
        </div>

        <!-- Explore Column -->
        <nav :aria-label="t('Explore', 'ស្វែងយល់')" class="min-w-0 text-left">
          <h4
            :class="[
              'mb-3 text-resort-gold sm:mb-4',
              kh
                ? 'text-sm font-semibold tracking-normal'
                : `font-['Cinzel'] text-xs font-medium uppercase tracking-[2px] md:text-sm`
            ]"
          >
            {{ t('Explore', 'ស្វែងយល់') }}
          </h4>

          <ul class="grid grid-cols-2 gap-x-4 gap-y-0.5 sm:gap-x-6 sm:gap-y-1">
            <li v-for="item in exploreLinks" :key="item.to" class="min-w-0">
              <NuxtLink
                :to="item.to"
                :class="[
                  'inline-flex min-h-10 items-center rounded-sm text-xs text-white/80 transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold sm:min-h-8 md:text-sm',
                  kh ? 'font-normal tracking-normal' : `font-['Cinzel'] tracking-wide`
                ]"
              >
                <span class="break-words">{{ t(item.label, item.km) }}</span>
              </NuxtLink>
            </li>
          </ul>
        </nav>

        <!-- Contact Column -->
        <div class="min-w-0 text-left">
          <h4
            :class="[
              'mb-3 text-resort-gold sm:mb-4',
              kh
                ? 'text-sm font-semibold tracking-normal'
                : `font-['Raleway'] text-xs font-medium uppercase tracking-[2px] md:text-sm`
            ]"
          >
            {{ t('Contact', 'ទំនាក់ទំនង') }}
          </h4>

          <address class="min-w-0 space-y-2.5  text-xs not-italic leading-relaxed text-white/80 md:text-sm">
            <div v-if="settings.street_address || settings.map_url" class="flex items-start gap-2.5">
              <svg
                aria-hidden="true"
                class="mt-0.5 size-4 shrink-0 text-resort-gold"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
              >
                <path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" />
                <circle cx="12" cy="10" r="2.5" />
              </svg>
              <a
                v-if="settings.map_url && /^https?:\/\//i.test(settings.map_url)"
                :href="settings.map_url"
                target="_blank"
                rel="noopener noreferrer"
                :lang="settings.street_address ? contentLanguage(settings.street_address) : (kh ? 'km' : 'en')"
                class="min-w-0 font-['Raleway'] rounded-sm [overflow-wrap:anywhere] transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold"
              >
                {{ settings.street_address || t('Get directions', 'មើលទីតាំង') }}
              </a>
              <NuxtLink
                v-else
                :to="settings.map_url || '/contact'"
                :lang="settings.street_address ? contentLanguage(settings.street_address) : (kh ? 'km' : 'en')"
                class="min-w-0 rounded-sm [overflow-wrap:anywhere] transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold"
              >
                {{ settings.street_address || t('Get directions', 'មើលទីតាំង') }}
              </NuxtLink>
            </div>

            <a
              v-if="settings.email"
              :href="'mailto:' + settings.email"
              class="flex min-w-0 items-start gap-2.5 rounded-sm transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold"
            >
              <svg
                aria-hidden="true"
                class="mt-0.5 size-4 shrink-0 text-resort-gold"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
              >
                <rect x="3" y="5" width="18" height="14" rx="2" />
                <path d="m3 7 9 6 9-6" />
              </svg>
              <span class="min-w-0 [overflow-wrap:anywhere]">{{ settings.email }}</span>
            </a>

            <a
              v-if="settings.phone"
              :href="'tel:' + settings.phone.replace(/[^+0-9]/g, '')"
              class="flex items-start gap-2.5 rounded-sm transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold"
            >
              <svg
                aria-hidden="true"
                class="mt-0.5 size-4 shrink-0 text-resort-gold"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
                stroke-linejoin="round"
              >
                <path d="M7 3H4a1 1 0 0 0-1 1 17 17 0 0 0 17 17 1 1 0 0 0 1-1v-3l-5-2-2 2a13 13 0 0 1-7-7l2-2z" />
              </svg>
              <span>{{ settings.phone }}</span>
            </a>

            <div v-if="settings.public_hours" class="flex items-start gap-2.5 text-white/75">
              <svg
                aria-hidden="true"
                class="mt-0.5 size-4 shrink-0 text-resort-gold"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.7"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              <p class="min-w-0 whitespace-pre-line break-words" :lang="contentLanguage(settings.public_hours)">
                {{ settings.public_hours }}
              </p>
            </div>
          </address>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="mt-8 flex flex-col items-start justify-between gap-2 text-[11px] text-white/75 sm:mt-10 sm:flex-row sm:items-center sm:gap-4 sm:text-xs lg:mt-12 border-t border-white/10 p-4">
        <p v-if="settings.footer_copyright" :lang="contentLanguage(settings.footer_copyright)">
          {{ settings.footer_copyright }}
        </p>
        <span v-else aria-hidden="true" />

        <nav
          :aria-label="t('Legal', 'ផ្នែកច្បាប់')"
          :class="[
            'flex items-center gap-2 text-white/80',
            kh ? 'tracking-normal' : `font-['Cinzel'] tracking-wider`
          ]"
        >
          <NuxtLink
            to="/privacy"
            class="inline-flex min-h-9 items-center rounded-sm transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold sm:min-h-0"
          >
            {{ t('Privacy', 'ឯកជនភាព') }}
          </NuxtLink>
          <span aria-hidden="true" class="text-white/40">·</span>
          <NuxtLink
            to="/terms"
            class="inline-flex min-h-9 items-center rounded-sm transition-colors hover:text-resort-gold focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-resort-gold sm:min-h-0"
          >
            {{ t('Terms', 'លក្ខខណ្ឌ') }}
          </NuxtLink>
        </nav>
      </div>
    </div>
  </footer>
</template>