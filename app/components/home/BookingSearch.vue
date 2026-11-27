<!-- app/components/home/BookingSearch.vue -->
<script setup lang="ts">
const route = useRoute()
const { form } = useBooking()

const toLocalIso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

const todayIso = toLocalIso(new Date())
const tomorrowIso = toLocalIso(new Date(Date.now() + 86400000))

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

const handleSearch = async () => {
  const target = import.meta.client ? document.getElementById('booking-form') : null
  if (target) {
    target.scrollIntoView({ behavior: 'smooth' })
    return
  }

  const query: Record<string, string> = {}
  if (form.checkIn) query.checkIn = form.checkIn
  if (form.checkOut) query.checkOut = form.checkOut
  if (form.adults) query.adults = String(form.adults)

  if (route.path !== '/booking') {
    await navigateTo({ path: '/booking', query })
  }
}

const inputClass =
  'w-full bg-transparent px-3 pb-3 pt-1 text-sm sm:text-base text-white outline-none transition-all placeholder:text-white/50 focus:bg-white/5 cursor-pointer'
const labelClass =
  'block text-xs font-medium uppercase tracking-wider text-[#D4AF37] mb-1 px-3 pt-3'
</script>

<template>
  <div class="relative z-30 mx-auto w-full max-w-5xl px-4 sm:px-6">
    <form
      @submit.prevent="handleSearch"
      class="flex flex-col overflow-visible rounded-3xl sm:rounded-full bg-neutral-950/75 shadow-2xl backdrop-blur-2xl border border-white/15 md:flex-row md:items-center"
    >
      <!-- Check In -->
      <div class="flex-1 border-b border-white/10 md:border-b-0 md:border-r">
        <label :class="labelClass">Check In</label>
        <div class="px-3 pb-2.5">
          <ResortDatePicker
            v-model="form.checkIn"
            placeholder="Add date"
            :min-date="todayIso"
            variant="pill"
            class="[&_span:last-child]:text-white [&_svg]:text-[#D4AF37]"
          />
        </div>
      </div>

      <!-- Check Out -->
      <div class="flex-1 border-b border-white/10 md:border-b-0 md:border-r">
        <label :class="labelClass">Check Out</label>
        <div class="px-3 pb-2.5">
          <ResortDatePicker
            v-model="form.checkOut"
            placeholder="Add date"
            :min-date="form.checkIn || tomorrowIso"
            variant="pill"
            align="right"
            class="[&_span:last-child]:text-white [&_svg]:text-[#D4AF37]"
          />
        </div>
      </div>

      <!-- Guests (Adults) -->
      <div class="flex-1 border-b border-white/10 md:border-b-0 md:border-r">
        <label :class="labelClass">Guests</label>
        <select v-model.number="form.adults" :class="inputClass" style="appearance: none;">
          <option :value="1" class="bg-neutral-900 text-white">1 Adult</option>
          <option :value="2" class="bg-neutral-900 text-white">2 Adults</option>
          <option :value="3" class="bg-neutral-900 text-white">3 Adults</option>
          <option :value="4" class="bg-neutral-900 text-white">4 Adults</option>
          <option :value="5" class="bg-neutral-900 text-white">5+ Adults</option>
        </select>
      </div>

      <!-- Submit Button -->
      <div class="p-2 md:p-3">
        <button
          type="submit"
          class="w-full rounded-2xl sm:rounded-full bg-[#D4AF37] px-8 py-4 sm:py-3 text-sm font-semibold text-black transition-all hover:bg-[#c89c2b] active:scale-95 md:w-auto cursor-pointer"
        >
          Check Availability
        </button>
      </div>
    </form>
  </div>
</template>