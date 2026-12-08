<!-- app/components/AppFooter.vue -->
<script setup lang="ts">
import { ref } from 'vue'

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
    statusMessage.value = 'Thank you for subscribing to Samlot Diamond Resort updates.'
  } catch {
    email.value = ''
    statusMessage.value = 'Thank you for subscribing!'
  } finally {
    isSubmitting.value = false
  }
}
</script>

<template>
  <footer
    class="relative z-10 border-t border-white/10 bg-[#0B1B20]/95 px-4 sm:px-6 md:px-8 xl:px-12 pt-14 pb-10 md:pt-16 md:pb-12 text-white backdrop-blur-md font-['Inter',sans-serif]"
  >
    <div class="mx-auto max-w-[1400px]">
      <!-- Main 4-Column Grid -->
      <div
        class="grid grid-cols-1 gap-10 pb-12 sm:grid-cols-2 lg:grid-cols-[1.2fr_1fr_1.2fr_1.4fr] lg:gap-8 xl:gap-12"
      >
        <!-- Brand Column (Matches Navbar Center Mark) -->
        <div class="flex flex-col items-center text-center sm:items-start sm:text-left">
          <NuxtLink
            to="/"
            aria-label="Samlot Diamond Resort Home"
            class="group inline-flex flex-col items-center sm:items-start focus:outline-none"
          >
            <div class="flex h-12 w-12 md:h-14 md:w-14 items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <img
                src="/logo/samlot-diamond-logo-v1.webp"
                alt="Samlot Diamond Resort"
                class="h-full w-full object-contain"
              >
            </div>
            <span class="mt-1.5 font-['Cinzel'] text-[10px] md:text-xs font-semibold uppercase tracking-[2.5px] text-[#D4AF37]">
              Samlot Diamond
            </span>
          </NuxtLink>

          <p class="mt-4 max-w-[280px] text-xs sm:text-sm leading-relaxed text-white/70">
            Mountain sanctuary stays, farm-to-table dining, and orchard moments in the heart of Samlot.
          </p>
        </div>

        <!-- Explore Column -->
        <div class="text-center sm:text-left">
          <h4 class="mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-[#D4AF37]">
            Explore
          </h4>

          <ul class="space-y-2.5 md:space-y-3">
            <li v-for="item in exploreLinks" :key="item.to">
              <NuxtLink
                :to="item.to"
                class="font-['Cinzel'] text-xs md:text-sm tracking-wide text-white/80 transition-colors hover:text-[#D4AF37]"
              >
                {{ item.label }}
              </NuxtLink>
            </li>
          </ul>
        </div>

        <!-- Contact Column -->
        <div class="text-center sm:text-left">
          <h4 class="mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-[#D4AF37]">
            Contact
          </h4>

          <p class="mb-3.5 text-xs md:text-sm leading-relaxed text-white/70">
            Chamkar Ta Chamnab, near Checkpoint 400,
            Vireak Chey Village, Samlout Commune,
            Samlout District, Battambang Province.
          </p>

          <div class="space-y-2">
            <a
              href="mailto:info@samlotdiamondresort.com"
              class="block text-xs md:text-sm text-white/80 transition-colors hover:text-[#D4AF37]"
            >
              info@samlotdiamondresort.com
            </a>

            <a
              href="tel:+855965533359"
              class="block text-xs md:text-sm font-medium text-white/90 transition-colors hover:text-[#D4AF37]"
            >
              +855 96 553 3359
            </a>
          </div>
        </div>

        <!-- Newsletter & Social Column -->
        <div class="text-center sm:text-left">
          <h4 class="mb-4 font-['Cinzel'] text-xs md:text-sm font-medium uppercase tracking-[2px] text-[#D4AF37]">
            Stay Updated
          </h4>

          <p class="mb-4 text-xs md:text-sm leading-relaxed text-white/70">
            Receive seasonal orchard harvest updates, room offers, and resort news.
          </p>

          <form
            class="flex flex-col gap-2.5 sm:flex-row lg:flex-col xl:flex-row"
            @submit.prevent="subscribe"
          >
            <input
              v-model="email"
              type="email"
              required
              placeholder="Your email address"
              class="h-11 flex-1 rounded-full border border-white/15 bg-white/5 px-4 text-xs sm:text-sm text-white outline-none transition placeholder:text-white/40 focus:border-[#D4AF37]"
            >

            <button
              type="submit"
              :disabled="isSubmitting"
              class="h-11 cursor-pointer whitespace-nowrap rounded-full bg-gradient-to-r from-[#B89248] via-[#F0D98A] to-[#C5A45A] px-5 text-xs sm:text-sm font-semibold text-[#49351C] shadow-md transition-all duration-300 hover:scale-[1.02] hover:brightness-105 disabled:opacity-60"
            >
              {{ isSubmitting ? 'Sending...' : 'Subscribe' }}
            </button>
          </form>

          <p
            v-if="statusMessage"
            :class="[
              'mt-2.5 text-xs',
              isError ? 'text-red-300' : 'text-[#D4AF37]'
            ]"
          >
            {{ statusMessage }}
          </p>

          <div class="mt-5 flex justify-center sm:justify-start gap-3">
            <a
              href="#"
              aria-label="Facebook"
              class="group flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37]/20"
            >
              <img
                src="/picture/facebook.png"
                alt="Facebook"
                class="h-4 w-4 transition-transform group-hover:scale-110"
              >
            </a>

            <a
              href="#"
              aria-label="Instagram"
              class="group flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37]/20"
            >
              <img
                src="/picture/instagram.png"
                alt="Instagram"
                class="h-4 w-4 transition-transform group-hover:scale-110"
              >
            </a>

            <a
              href="#"
              aria-label="Telegram"
              class="group flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 transition-all duration-300 hover:border-[#D4AF37] hover:bg-[#D4AF37]/20"
            >
              <img
                src="/picture/telegram.png"
                alt="Telegram"
                class="h-4 w-4 transition-transform group-hover:scale-110"
              >
            </a>
          </div>
        </div>
      </div>

      <!-- Bottom Bar -->
      <div class="flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-center text-xs text-white/50 sm:flex-row sm:text-left">
        <p>© 2026 Samlot Diamond Resort. All rights reserved.</p>
        <p class="font-['Cinzel'] tracking-wider text-white/60">
          Reserve First • Pay via Bakong KHQR, Bank Transfer or at Resort
        </p>
      </div>
    </div>
  </footer>
</template>
