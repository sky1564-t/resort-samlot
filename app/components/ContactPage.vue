<!-- app/pages/contact.vue -->
<script setup lang="ts">
const settings = useWebsiteSettings()
const mapQuery = computed(() => settings.value.address === 'Samlot District, Battambang'
  ? 'Samlout District, Battambang, Cambodia'
  : settings.value.address || settings.value.street_address)
useHead({
  title: () => 'Contact | ' + settings.value.site_name
})

const { submitContact: sendContactApi, getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-contact', async () => {
  try {
    return await getHeroByPage('contact')
  } catch {
    return null
  }
})

const toLocalIso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const todayIso = toLocalIso(new Date())

const form = reactive({
  name: '',
  phone: '',
  email: '',
  inquiry: 'General Inquiry',
  checkIn: '',
  checkOut: '',
  message: '',
  agree: false
})

watch(
  () => form.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!form.checkOut || form.checkOut < newIn) {
      form.checkOut = newIn
    }
  }
)

const inquiryTypes = [
  'General Inquiry',
  'Room Reservation',
  'Wedding Event',
  'Corporate Retreat'
]

const errors = reactive({
  name: '',
  phone: '',
  email: '',
  checkIn: '',
  checkOut: '',
  agree: '',
  backend: ''
})

const status = ref<'idle' | 'sending' | 'success' | 'error'>('idle')

const isReservation = computed(() => form.inquiry === 'Room Reservation')

const labelClass =
  'mb-1.5 block text-[11px] font-semibold uppercase tracking-[0.14em] text-neutral-500'
const inputClass =
  'w-full rounded-xl border border-neutral-200/90 bg-[#FAF9F6] px-4 py-3 text-sm text-neutral-900 outline-none transition-all placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'

const validate = () => {
  Object.keys(errors).forEach((key) => {
    errors[key as keyof typeof errors] = ''
  })

  let valid = true

  if (!form.name.trim()) {
    errors.name = 'Name is required'
    valid = false
  }
  if (!form.phone.trim()) {
    errors.phone = 'Phone is required'
    valid = false
  }
  if (!form.email.trim()) {
    errors.email = 'Email is required'
    valid = false
  }
  if (isReservation.value && form.checkIn && form.checkOut && form.checkOut < form.checkIn) {
    errors.checkOut = 'Check-out date cannot be before check-in date'
    valid = false
  }
  if (!form.agree) {
    errors.agree = 'Please accept the policy'
    valid = false
  }

  return valid
}

const submitContact = async () => {
  if (status.value === 'sending') return
  if (!validate()) return

  try {
    status.value = 'sending'
    errors.backend = ''

    await sendContactApi({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      inquiry: form.inquiry,
      check_in: isReservation.value && form.checkIn ? form.checkIn : null,
      check_out: isReservation.value && form.checkOut ? form.checkOut : null,
      message: form.message.trim()
    })

    status.value = 'success'
  } catch (err: any) {
    errors.backend =
      err?.data?.detail ||
      err?.data?.check_out?.[0] ||
      'Failed to send your message. Please try again.'
    status.value = 'error'
  }
}

const resetForm = () => {
  form.name = ''
  form.phone = ''
  form.email = ''
  form.inquiry = 'General Inquiry'
  form.checkIn = ''
  form.checkOut = ''
  form.message = ''
  form.agree = false
  errors.backend = ''
  status.value = 'idle'
}
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] pt-28 pb-24 md:pt-32 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <!-- Editorial Page Header -->
      <header class="mb-10 border-b border-[#17362D]/12 pb-7">
        <div class="mb-2 flex items-center gap-3">
          <span class="h-px w-8 bg-[#C8A45D]" />
          <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.32em] text-[#9E7C38]">
            {{ hero?.eyebrow || '1h 15m from Battambang City' }}
          </p>
        </div>
        <h1 class="font-['Cinzel'] text-3xl font-medium tracking-tight text-[#17362D] sm:text-5xl">
          {{ hero?.title || 'Contact & Directions' }}
        </h1>
        <p class="mt-2.5 max-w-2xl text-sm text-neutral-600">
          {{
            hero?.description ||
              'Reach out for room availability, private events, or directions to our mountain sanctuary in Samlot.'
          }}
        </p>
      </header>

      <div class="grid items-start gap-8 lg:grid-cols-[1.25fr_1fr]">
        <!-- Left Card: Location Map & Direct Contact Details -->
        <section class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.10)] sm:p-8">
          <div class="flex flex-wrap items-center justify-between gap-2 pb-4">
            <div>
              <p class="font-['Cinzel'] text-[10px] uppercase tracking-[0.25em] text-[#9E7C38]">
                Location
              </p>
              <h2 class="mt-0.5 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
                {{ settings.address }}
              </h2>
            </div>
            <span class="rounded-full bg-[#FAF9F6] px-3.5 py-1 text-xs font-semibold text-[#17362D] ring-1 ring-[#17362D]/15">
              Battambang, Cambodia
            </span>
          </div>

          <!-- Map Container -->
          <div class="overflow-hidden rounded-2xl border border-neutral-200/80 bg-[#FAF9F6]">
            <iframe
              v-if="mapQuery"
              :title="settings.site_name + ' location map'"
              :src="'https://www.google.com/maps?q=' + encodeURIComponent(mapQuery) + '&output=embed'"
              class="h-[290px] sm:h-[340px] w-full border-0"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            />
          </div>

          <!-- Direct Contact Details -->
          <div class="mt-6 border-t border-neutral-100 pt-6">
            <h3 class="font-['Cinzel'] text-sm font-semibold uppercase tracking-[0.2em] text-[#17362D]">
              Direct Contact Details
            </h3>

            <div class="mt-4 space-y-3.5 text-sm text-neutral-700">
              <p v-if="settings.public_hours" class="whitespace-pre-line">{{ settings.public_hours }}</p>
              <a v-if="settings.map_url" :href="settings.map_url" class="inline-block font-semibold underline">Get directions</a>
              <div class="flex items-start gap-3">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="mt-0.5 h-4 w-4 shrink-0 text-[#C8A45D]">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2.2" />
                </svg>
                <p class="leading-relaxed">
                  {{ settings.street_address }}
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                <a
                  v-if="settings.phone" :href="'tel:' + settings.phone.replace(/[^+0-9]/g, '')"
                  class="inline-flex items-center gap-2 font-medium text-[#17362D] transition hover:text-[#C8A45D]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4 shrink-0 text-[#C8A45D]">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                  </svg>
                  <span>{{ settings.phone }}</span>
                </a>

                <a
                  v-if="settings.email" :href="'mailto:' + settings.email"
                  class="inline-flex items-center gap-2 font-medium text-[#17362D] transition hover:text-[#C8A45D]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4 shrink-0 text-[#C8A45D]">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 7l9 6 9-6" />
                  </svg>
                  <span>{{ settings.email }}</span>
                </a>
              </div>
            </div>
          </div>
        </section>

        <!-- Right Card: Direct Reservation & Event Desk Form -->
        <form
          class="rounded-[2rem] border border-[#17362D]/10 bg-white p-6 shadow-[0_18px_48px_-20px_rgba(23,54,45,0.12)] sm:p-8"
          @submit.prevent="submitContact"
        >
          <div v-if="status === 'success'" class="py-14 text-center">
            <div class="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#17362D] text-[#D4AF37] shadow-md">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="h-7 w-7">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 class="font-['Cinzel'] text-3xl font-medium text-[#17362D]">
              Thank You
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-neutral-600">
              Your inquiry has been sent. Our desk will reply shortly.
            </p>
            <button
              type="button"
              @click="resetForm"
              class="mt-7 cursor-pointer rounded-full bg-[#17362D] px-7 py-3 text-xs font-semibold uppercase tracking-wider text-[#D4AF37] transition hover:bg-[#1f473b]"
            >
              Send Another Message
            </button>
          </div>

          <div v-else class="space-y-4">
            <div class="border-b border-neutral-200/80 pb-4 text-center">
              <p class="font-['Cinzel'] text-[10px] uppercase tracking-[0.25em] text-[#C8A45D]">
                Guest Desk
              </p>
              <h2 class="mt-1 font-['Cinzel'] text-2xl font-medium leading-snug text-[#17362D] sm:text-3xl">
                Direct Reservation &amp; Event Desk
              </h2>
            </div>

            <div
              v-if="errors.backend || status === 'error'"
              class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {{ errors.backend || 'Failed to send your message. Please try again.' }}
            </div>

            <div>
              <label :class="labelClass">Full Name</label>
              <input
                v-model="form.name"
                type="text"
                placeholder="Your full name"
                aria-label="Full Name"
                :class="inputClass"
              >
              <p v-if="errors.name" class="mt-1 pl-1 text-xs text-red-600">{{ errors.name }}</p>
            </div>

            <div>
              <label :class="labelClass">Phone / Telegram</label>
              <input
                v-model="form.phone"
                type="tel"
                placeholder="+855"
                aria-label="Phone / Telegram"
                :class="inputClass"
              >
              <p v-if="errors.phone" class="mt-1 pl-1 text-xs text-red-600">{{ errors.phone }}</p>
            </div>

            <div>
              <label :class="labelClass">Email</label>
              <input
                v-model="form.email"
                type="email"
                placeholder="guest@example.com"
                aria-label="Email"
                :class="inputClass"
              >
              <p v-if="errors.email" class="mt-1 pl-1 text-xs text-red-600">{{ errors.email }}</p>
            </div>

            <div>
              <label :class="labelClass">Inquiry Type</label>
              <div class="relative">
                <select
                  v-model="form.inquiry"
                  aria-label="Inquiry Type"
                  :class="[inputClass, 'appearance-none pr-11 cursor-pointer']"
                >
                  <option v-for="type in inquiryTypes" :key="type" :value="type">
                    {{ type }}
                  </option>
                </select>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="2"
                  class="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#17362D]/75"
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>
            </div>

            <div v-if="isReservation" class="grid gap-3.5 pt-1 sm:grid-cols-2">
              <div>
                <label :class="labelClass">Check In</label>
                <ResortDatePicker
                  v-model="form.checkIn"
                  placeholder="Check-in date"
                  :min-date="todayIso"
                  variant="admin"
                />
                <p v-if="errors.checkIn" class="mt-1 pl-1 text-xs text-red-600">{{ errors.checkIn }}</p>
              </div>
              <div>
                <label :class="labelClass">Check Out</label>
                <ResortDatePicker
                  v-model="form.checkOut"
                  placeholder="Check-out date"
                  :min-date="form.checkIn || todayIso"
                  variant="admin"
                  align="right"
                />
                <p v-if="errors.checkOut" class="mt-1 pl-1 text-xs text-red-600">{{ errors.checkOut }}</p>
              </div>
            </div>

            <div>
              <label :class="labelClass">Message</label>
              <textarea
                v-model="form.message"
                rows="4"
                placeholder="Tell us about your stay, group size, or event..."
                aria-label="Message"
                :class="[inputClass, 'resize-none']"
              />
            </div>

            <div class="pt-1">
              <label class="flex cursor-pointer items-center gap-2.5 text-xs text-neutral-700">
                <input
                  v-model="form.agree"
                  type="checkbox"
                  class="h-4 w-4 rounded border-neutral-300 accent-[#17362D] cursor-pointer"
                >
                <span>I agree to the Privacy Policy.</span>
              </label>
              <p v-if="errors.agree" class="mt-1 pl-1 text-xs text-red-600">{{ errors.agree }}</p>
            </div>

            <div class="pt-2">
              <button
                type="submit"
                :disabled="status === 'sending'"
                class="w-full rounded-full bg-[#17362D] py-3.5 text-sm font-semibold tracking-wide text-[#D4AF37] shadow-md transition hover:bg-[#1f473b] disabled:opacity-60 cursor-pointer"
              >
                {{ status === 'sending' ? 'Sending...' : 'Send to Telegram Desk' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>