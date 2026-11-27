<script setup lang="ts">
import { useHead } from '#imports'

useHead({
  title: 'Book Your Stay | Samlot Diamond Resort'
})

const { getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-booking', async () => {
  try {
    return await getHeroByPage('booking')
  } catch {
    return null
  }
})

const {
  form,
  rooms,
  errors,
  status,
  serverError,
  available,
  nights,
  rate,
  total,
  bookingCode,
  reset,
  submit
} = useBooking()

const toLocalIso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const todayIso = toLocalIso(new Date())

watch(
  () => form.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!form.checkOut || form.checkOut <= newIn) {
      const [y, m, d] = newIn.split('-').map(Number)
      if (y && m && d) {
        form.checkOut = toLocalIso(new Date(y, m - 1, d + 1))
      }
    }
  }
)

const inputClass =
  'w-full rounded-xl sm:rounded-2xl bg-black/25 border border-white/15 px-4 py-3 sm:py-3.5 text-sm sm:text-base text-white outline-none transition-all placeholder:text-white/40 focus:border-[#D4AF37] focus:bg-black/40 backdrop-blur-md'
const labelClass =
  'mb-1.5 sm:mb-2 block text-xs sm:text-sm font-medium text-white/80 ml-1 sm:ml-2'
</script>

<template>
  <div class="relative min-h-screen bg-neutral-950 font-sans selection:bg-white/30 text-white">

    <!-- Fixed Background Image (Controlled from Hero Dashboard) -->
    <div class="fixed inset-0 z-0">
      <img
        :src="hero?.background_image || '/picture/43.jpg'"
        :alt="hero?.title || 'Background'"
        class="h-full w-full object-cover"
      >
      <div class="absolute inset-0 bg-neutral-900/60 mix-blend-multiply" />
      <div class="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/90" />
    </div>

    <!-- Main Content -->
    <div class="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col px-4 pb-12 sm:px-6 md:pb-16 lg:px-8 lg:pb-20">

      <!-- HERO -->
      <header class="mb-10 pt-[100px] text-center sm:mb-14 lg:mb-16 lg:pt-[140px]">
        <p class="mb-2 sm:mb-3 text-[10px] sm:text-xs uppercase tracking-[0.3em] sm:tracking-[0.4em] text-[#D4AF37]">
          {{ hero?.eyebrow || 'Reservation' }}
        </p>
        <h1 class="font-serif text-3xl text-white sm:text-5xl md:text-6xl lg:text-7xl">
          {{ hero?.title || 'Book Your Stay' }}
        </h1>
      </header>

      <!-- SUCCESS -->
      <div
        v-if="status === 'sent'"
        class="mx-auto w-full max-w-2xl rounded-[28px] md:rounded-[32px] xl:rounded-[36px] border border-white/20 bg-white/95 p-6 sm:p-8 md:p-12 text-center text-neutral-900 backdrop-blur-xl shadow-[0_30px_100px_rgba(0,0,0,0.12)]"
      >
        <p class="text-xs font-semibold uppercase tracking-[0.25em] text-[#4e733c]">
          Reservation Confirmed
        </p>
        <h2 class="mt-3 font-serif text-2xl sm:text-3xl md:text-4xl text-neutral-900">
          Thank You, {{ form.firstName }}
        </h2>
        <p class="mt-4 text-sm text-neutral-600">
          Your booking request has been received. Please save your reservation code below.
        </p>

        <div class="my-6 sm:my-8 rounded-2xl bg-neutral-100 p-5 sm:p-6">
          <p class="text-xs uppercase tracking-widest text-neutral-500">Booking Code</p>
          <p class="mt-2 font-mono text-xl sm:text-2xl font-bold text-[#1D3527] break-all">
            {{ bookingCode }}
          </p>
          <p class="mt-3 text-xs sm:text-sm text-neutral-600">
            {{ form.room }} • {{ form.checkIn }} → {{ form.checkOut }} ({{ nights }} night{{ nights > 1 ? 's' : '' }})
          </p>
          <p class="mt-1 text-lg font-bold text-[#D4AF37]">
            Total: ${{ total }}
          </p>
        </div>

        <button
          type="button"
          class="w-full sm:w-auto rounded-xl sm:rounded-2xl bg-[#1D3527] px-8 py-3.5 sm:py-4 text-sm sm:text-base font-semibold text-white transition-all hover:bg-[#2b4e38] cursor-pointer"
          @click="reset"
        >
          Make Another Reservation
        </button>
      </div>

      <!-- LOADING -->
      <div
        v-else-if="status === 'sending'"
        class="mx-auto w-full max-w-xl rounded-3xl sm:rounded-[2.5rem] bg-white/10 p-6 sm:p-8 md:p-10 shadow-2xl backdrop-blur-2xl border border-white/10 text-center"
      >
        <h2 class="font-serif text-xl sm:text-2xl md:text-3xl">
          Processing Reservation
        </h2>
        <p class="mt-4 text-sm sm:text-base text-white/60">
          Please wait while we submit your reservation request.
        </p>
      </div>

      <!-- ERROR -->
      <div
        v-else-if="status === 'error'"
        class="mx-auto w-full max-w-xl rounded-3xl sm:rounded-[2.5rem] bg-white/10 p-6 sm:p-8 md:p-10 shadow-2xl backdrop-blur-2xl border border-red-500/20 text-center"
      >
        <h2 class="font-serif text-xl sm:text-2xl md:text-3xl">
          Reservation Failed
        </h2>
        <p class="mt-4 text-sm sm:text-base text-red-300">
          {{ serverError }}
        </p>
        <button
          type="button"
          class="mt-8 w-full sm:w-auto rounded-xl sm:rounded-2xl bg-[#D4AF37] px-6 py-3 sm:px-8 sm:py-4 text-sm sm:text-base font-semibold text-black transition-all hover:bg-[#c89c2b] cursor-pointer"
          @click="reset"
        >
          Try Again
        </button>
      </div>

      <!-- BOOKING FORM + SIDEBAR -->
      <div
        v-else
        id="booking-form"
        class="grid gap-6 sm:gap-8 lg:grid-cols-[1fr_340px] xl:grid-cols-[1fr_400px] lg:gap-10 xl:gap-12 lg:items-start"
      >

        <!-- Form -->
        <form
          class="rounded-3xl sm:rounded-[2.5rem] bg-white/10 p-5 sm:p-8 md:p-10 shadow-2xl backdrop-blur-2xl border border-white/10"
          @submit.prevent="submit"
        >
          <h2 class="mb-6 sm:mb-8 font-serif text-xl sm:text-2xl md:text-3xl">
            Reservation Details
          </h2>

          <div class="grid gap-4 sm:gap-6 sm:grid-cols-2">

            <!-- Room -->
            <div class="col-span-1 sm:col-span-2">
              <label :class="labelClass">Room</label>
              <select v-model="form.room" :class="[inputClass, 'cursor-pointer '] ">
                <option value="" disabled class="bg-neutral-900 text-white">Select a room...</option>
                <option v-for="room in rooms" :key="room.id" :value="room.name" class="bg-neutral-900 text-white">
                  {{ room.name }} — ${{ Number(room.price_per_night) }}/night
                </option>
              </select>
              <p v-if="errors.room" class="mt-1 sm:mt-2 ml-1 text-xs sm:text-sm text-red-400">{{ errors.room }}</p>
              <p v-else-if="available === true" class="mt-2 ml-1 text-xs text-emerald-300">
                Available for your selected dates.
              </p>
              <p v-else-if="available === false" class="mt-2 ml-1 text-xs text-red-400">
                Not available for your selected dates.
              </p>
            </div>

            <!-- Check In -->
            <div class="col-span-1 relative z-20">
              <label :class="labelClass">Check In</label>
              <ResortDatePicker
                v-model="form.checkIn"
                placeholder="Select check-in date"
                :min-date="todayIso"
                variant="glass"
              />
              <p v-if="errors.checkIn" class="mt-1 sm:mt-2 ml-1 text-xs sm:text-sm text-red-400">{{ errors.checkIn }}</p>
            </div>

            <!-- Check Out -->
            <div class="col-span-1 relative z-10">
              <label :class="labelClass">Check Out</label>
              <ResortDatePicker
                v-model="form.checkOut"
                placeholder="Select check-out date"
                :min-date="form.checkIn || todayIso"
                variant="glass"
                align="right"
              />
              <p v-if="errors.checkOut" class="mt-1 sm:mt-2 ml-1 text-xs sm:text-sm text-red-400">{{ errors.checkOut }}</p>
            </div>

            <!-- Adults -->
            <div class="col-span-1">
              <label :class="labelClass">Adults</label>
              <input v-model.number="form.adults" type="number" min="1" :class="inputClass">
            </div>

            <!-- Children -->
            <div class="col-span-1">
              <label :class="labelClass">Children</label>
              <input v-model.number="form.children" type="number" min="0" :class="inputClass">
            </div>

            <!-- First Name -->
            <div class="col-span-1">
              <label :class="labelClass">First Name</label>
              <input v-model="form.firstName" type="text" placeholder="John" :class="inputClass">
              <p v-if="errors.firstName" class="mt-1 sm:mt-2 ml-1 text-xs sm:text-sm text-red-400">{{ errors.firstName }}</p>
            </div>

            <!-- Last Name -->
            <div class="col-span-1">
              <label :class="labelClass">Last Name</label>
              <input v-model="form.lastName" type="text" placeholder="Doe" :class="inputClass">
              <p v-if="errors.lastName" class="mt-1 sm:mt-2 ml-1 text-xs sm:text-sm text-red-400">{{ errors.lastName }}</p>
            </div>

            <!-- Email -->
            <div class="col-span-1">
              <label :class="labelClass">Email</label>
              <input v-model="form.email" type="email" placeholder="john@example.com" :class="inputClass">
            </div>

            <!-- Phone -->
            <div class="col-span-1">
              <label :class="labelClass">Phone</label>
              <input v-model="form.phone" type="text" placeholder="+855" :class="inputClass">
              <p v-if="errors.phone" class="mt-1 sm:mt-2 ml-1 text-xs sm:text-sm text-red-400">{{ errors.phone }}</p>
            </div>

            <!-- Nationality -->
            <div class="col-span-1 sm:col-span-2">
              <label :class="labelClass">Nationality</label>
              <input v-model="form.nationality" type="text" placeholder="e.g. Cambodian" :class="inputClass">
            </div>

            <!-- Notes -->
            <div class="col-span-1 sm:col-span-2">
              <label :class="labelClass">Special Request</label>
              <textarea v-model="form.notes" rows="4" placeholder="Any special requests..." :class="inputClass" />
            </div>
          </div>

          <!-- Errors & Submit -->
          <div v-if="serverError" class="mt-4 sm:mt-6 rounded-xl bg-red-500/20 border border-red-500/30 p-4 text-sm text-red-200">
            {{ serverError }}
          </div>

          <div class="mt-6 sm:mt-8 flex justify-end">
            <button
              type="submit"
              :disabled="available === false"
              class="w-full sm:w-auto rounded-xl sm:rounded-2xl bg-[#D4AF37] px-6 py-3.5 sm:px-8 sm:py-4 text-sm sm:text-base font-semibold text-black transition-all hover:bg-[#c89c2b] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              Confirm Booking
            </button>
          </div>
        </form>

        <!-- Sidebar Summary -->
        <aside class="lg:sticky lg:top-28 h-fit rounded-3xl sm:rounded-[2.5rem] bg-white/10 p-5 sm:p-8 shadow-2xl backdrop-blur-2xl border border-white/10">
          <h3 class="font-serif text-xl sm:text-2xl md:text-3xl">Summary</h3>
          <div class="mt-6 sm:mt-8 space-y-4 sm:space-y-6">
            <div class="flex justify-between items-center gap-3 border-b border-white/10 pb-3 sm:pb-4 text-sm sm:text-base">
              <p class="text-white/60 shrink-0">Room</p>
              <p class="font-medium text-right max-w-[160px] sm:max-w-[200px] truncate">{{ form.room || 'None selected' }}</p>
            </div>
            <div class="flex justify-between items-center border-b border-white/10 pb-3 sm:pb-4 text-sm sm:text-base">
              <p class="text-white/60">Check In</p>
              <p class="font-medium">{{ form.checkIn || '-' }}</p>
            </div>
            <div class="flex justify-between items-center border-b border-white/10 pb-3 sm:pb-4 text-sm sm:text-base">
              <p class="text-white/60">Check Out</p>
              <p class="font-medium">{{ form.checkOut || '-' }}</p>
            </div>
            <div class="flex justify-between items-center border-b border-white/10 pb-3 sm:pb-4 text-sm sm:text-base">
              <p class="text-white/60">Nights</p>
              <p class="font-medium">{{ nights }}</p>
            </div>
            <div class="flex justify-between items-center border-b border-white/10 pb-3 sm:pb-4 text-sm sm:text-base">
              <p class="text-white/60">Rate</p>
              <p class="font-medium">${{ rate }} <span class="text-xs font-normal text-white/50">/ night</span></p>
            </div>
          </div>

          <div class="mt-6 rounded-xl sm:rounded-2xl bg-black/20 p-5 sm:p-6 border border-white/5 backdrop-blur-md">
            <div class="flex items-center justify-between">
              <span class="text-base sm:text-lg text-white/80">Total</span>
              <span class="font-serif text-2xl sm:text-3xl md:text-4xl text-[#D4AF37]">
                ${{ total }}
              </span>
            </div>
          </div>
        </aside>

      </div>
    </div>
  </div>
</template>