<script setup lang="ts">
useHead({
  title: 'Contact | Samlot Diamond Resort'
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

const label = 'mb-1.5 block text-xs font-medium text-[#10373F]/80'
const input =
  'w-full rounded-lg border border-transparent bg-white px-4 py-3 text-sm text-neutral-900 outline-none shadow-xs transition placeholder:text-neutral-500 focus:border-[#10373F]'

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
</script>

<template>
  <div class="relative min-h-screen overflow-hidden bg-gradient-to-b  from-white via-[#EDF2EE] to-[#D5DFD8] pt-28 md:pt-36 pb-20 font-['Inter',sans-serif] text-neutral-900">
    <!-- Soft Atmospheric Background Image -->
    <div
      class="pointer-events-none absolute inset-0 bg-cover bg-center blur-xs"
      :style="{ backgroundImage: `url('${hero?.background_image || '/picture/34.jpg'}')` }"
    />

    <div class="relative z-10 mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
      <div class="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
        <!-- Left Card: Location & Direct Contact Details -->
        <section class="relative rounded-3xl bg-white p-6 sm:p-8 shadow-[0_18px_45px_-15px_rgba(16,55,63,0.16)]">
          <!-- Top Gold Distance Badge -->
          <div class="absolute -top-4 left-1/2 -translate-x-1/2">
            <span class="inline-flex items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-[#C8A45D] to-[#B69049] px-5 py-1.5 text-xs font-semibold text-neutral-900 shadow-md">
              <svg viewBox="0 0 24 24" fill="currentColor" class="h-3.5 w-3.5">
                <path d="M5 11l1.5-4.5h11L19 11m-1.5 5a1.5 1.5 0 01-1.5-1.5 1.5 1.5 0 011.5-1.5 1.5 1.5 0 011.5 1.5 1.5 1.5 0 01-1.5 1.5m-11 0A1.5 1.5 0 015 14.5 1.5 1.5 0 016.5 13 1.5 1.5 0 018 14.5 1.5 1.5 0 016.5 16M18.92 6c-.2-.58-.76-1-1.42-1h-11c-.66 0-1.22.42-1.42 1L3 12v8a1 1 0 001 1h1a1 1 0 001-1v-1h12v1a1 1 0 001 1h1a1 1 0 001-1v-8l-2.08-6z" />
              </svg>
              <span>{{ hero?.eyebrow || '1h 15m from Battambang City' }}</span>
            </span>
          </div>

          <h1 class="mt-2 font-['Cinzel'] text-2xl sm:text-3xl font-medium text-neutral-900">
            {{ hero?.title || 'Samlot District, Battambang' }}
          </h1>

          <!-- Map Container -->
          <div class="mt-5 overflow-hidden rounded-2xl border border-neutral-200/80 bg-[#E6ECE5]">
            <iframe
              title="Samlot Diamond Resort Location Map"
              src="https://www.google.com/maps?q=Samlout+District,+Battambang,+Cambodia&output=embed"
              class="h-[290px] sm:h-[340px] w-full border-0"
              loading="lazy"
              referrerpolicy="no-referrer-when-downgrade"
            />
          </div>

          <!-- Direct Contact Details -->
          <div class="mt-6">
            <h2 class="text-sm sm:text-base font-semibold text-neutral-900">
              Direct Contact Details
            </h2>

            <div class="mt-4 space-y-3 text-sm text-neutral-700">
              <div class="flex items-start gap-2.5">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="mt-0.5 h-4 w-4 shrink-0 text-[#10373F]">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 21s-6-5.686-6-10a6 6 0 1112 0c0 4.314-6 10-6 10z" />
                  <circle cx="12" cy="11" r="2.2" />
                </svg>
                <p class="leading-relaxed">
                  Chamkar Ta Chamnab, near Checkpoint 400, Samlout District, Battambang Province
                </p>
              </div>

              <div class="flex flex-wrap items-center gap-x-6 gap-y-2 pt-1">
                <a
                  href="tel:+855965533359"
                  class="inline-flex items-center gap-2 font-medium text-neutral-800 transition hover:text-[#10373F]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4 shrink-0 text-[#10373F]">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                  </svg>
                  <span>+855 96 553 3359</span>
                </a>

                <a
                  href="mailto:info@samlotdiamondresort.com"
                  class="inline-flex items-center gap-2 font-medium text-neutral-800 transition hover:text-[#10373F]"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-4 w-4 shrink-0 text-[#10373F]">
                    <rect x="3" y="5" width="18" height="14" rx="2" />
                    <path stroke-linecap="round" stroke-linejoin="round" d="M3 7l9 6 9-6" />
                  </svg>
                  <span>info@samlotdiamondresort.com</span>
                </a>
              </div>
            </div>
          </div>
        </section>

<!-- Right Card: Direct Reservation & Event Desk Form -->
        <form
          class="rounded-3xl border border-white/40 bg-[#BCCBC7]/85 p-7 sm:p-9 shadow-[0_20px_50px_-15px_rgba(16,55,63,0.18)] backdrop-blur-md"
          @submit.prevent="submitContact"
        >
          <div v-if="status === 'success'" class="py-20 text-center">
            <div class="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-[#10373F] text-[#D4AF37] shadow-md">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" class="h-7 w-7">
                <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <h2 class="font-['Cinzel'] text-3xl font-medium text-[#10373F]">
              Thank You
            </h2>
            <p class="mt-2.5 text-sm leading-relaxed text-[#10373F]/80">
              Your inquiry has been sent. Our desk will reply shortly.
            </p>
          </div>

          <div v-else class="space-y-4">
            <h2 class="mb-6 text-center font-['Cinzel'] text-2xl sm:text-3xl font-medium leading-snug text-[#10373F]">
              Direct Reservation<br>&amp; Event Desk
            </h2>

            <div
              v-if="errors.backend"
              class="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
            >
              {{ errors.backend }}
            </div>

            <div>
              <input
                v-model="form.name"
                type="text"
                placeholder="Full Name"
                aria-label="Full Name"
                :class="[input, 'rounded-xl py-3.5 focus:border-[#10373F]/40 focus:ring-2 focus:ring-[#10373F]/15']"
              >
              <p v-if="errors.name" class="mt-1.5 pl-1 text-xs text-red-700">{{ errors.name }}</p>
            </div>

            <div>
              <input
                v-model="form.phone"
                type="tel"
                placeholder="Phone / Telegram"
                aria-label="Phone / Telegram"
                :class="[input, 'rounded-xl py-3.5 focus:border-[#10373F]/40 focus:ring-2 focus:ring-[#10373F]/15']"
              >
              <p v-if="errors.phone" class="mt-1.5 pl-1 text-xs text-red-700">{{ errors.phone }}</p>
            </div>

            <div>
              <input
                v-model="form.email"
                type="email"
                placeholder="Email"
                aria-label="Email"
                :class="[input, 'rounded-xl py-3.5 focus:border-[#10373F]/40 focus:ring-2 focus:ring-[#10373F]/15']"
              >
              <p v-if="errors.email" class="mt-1.5 pl-1 text-xs text-red-700">{{ errors.email }}</p>
            </div>

            <div class="relative">
              <select
                v-model="form.inquiry"
                aria-label="Inquiry Type"
                :class="[input, 'appearance-none rounded-xl py-3.5 pr-11 cursor-pointer focus:border-[#10373F]/40 focus:ring-2 focus:ring-[#10373F]/15']"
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
                class="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#10373F]/75"
              >
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>

            <div v-if="isReservation" class="grid gap-3.5 pt-1 sm:grid-cols-2">
              <div>
                <label :class="label">Check In</label>
                <ResortDatePicker
                  v-model="form.checkIn"
                  placeholder="Check-in date"
                  :min-date="todayIso"
                  variant="admin"
                />
                <p v-if="errors.checkIn" class="mt-1.5 pl-1 text-xs text-red-700">{{ errors.checkIn }}</p>
              </div>
              <div>
                <label :class="label">Check Out</label>
                <ResortDatePicker
                  v-model="form.checkOut"
                  placeholder="Check-out date"
                  :min-date="form.checkIn || todayIso"
                  variant="admin"
                  align="right"
                />
                <p v-if="errors.checkOut" class="mt-1.5 pl-1 text-xs text-red-700">{{ errors.checkOut }}</p>
              </div>
            </div>

            <div>
              <textarea
                v-model="form.message"
                rows="4"
                placeholder="Message"
                aria-label="Message"
                :class="[input, 'resize-none rounded-xl py-3.5 focus:border-[#10373F]/40 focus:ring-2 focus:ring-[#10373F]/15']"
              />
            </div>

            <div class="pt-1">
              <label class="flex cursor-pointer items-center gap-2.5 text-xs text-[#10373F]">
                <input
                  v-model="form.agree"
                  type="checkbox"
                  class="h-4 w-4 rounded border-neutral-300 accent-[#10373F] cursor-pointer"
                >
                <span>I agree to the Privacy Policy.</span>
              </label>
              <p v-if="errors.agree" class="mt-1.5 pl-1 text-xs text-red-700">{{ errors.agree }}</p>
            </div>

            <div class="pt-2">
              <button
                type="submit"
                :disabled="status === 'sending'"
                class="w-full rounded-full bg-[#10373F] py-3.5 text-sm font-medium tracking-wide text-white shadow-[0_10px_24px_-8px_rgba(16,55,63,0.5)] transition hover:bg-[#174852] disabled:opacity-60 cursor-pointer"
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