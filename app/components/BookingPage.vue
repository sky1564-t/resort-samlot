<!-- app/pages/booking.vue -->
<script setup lang="ts">
import { useHead } from '#imports'

useHead({
  title: 'Book Your Stay | Samlot Diamond Resort',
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
  activeBooking,
  isCheckingPayment,
  paymentMessage,
  verifyPaymentNow,
  submitTransferReference,
  switchPaymentMethod,
  reset,
  submit,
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

const selectedRoom = computed(
  () => rooms.value.find((room) => room.name === form.room) ?? null
)

const khqrImageUrl = computed(() => {
  const payload = activeBooking.value?.khqr_payload
  if (!payload) return ''
  return `https://api.qrserver.com/v1/create-qr-code/?size=260x260&data=${encodeURIComponent(payload)}`
})

const inputClass =
  'w-full rounded-xl bg-black/30 border border-white/15 px-4 py-3 text-sm text-white outline-none transition-all placeholder:text-white/40 focus:border-[#D4AF37] focus:bg-black/45 focus:ring-2 focus:ring-[#D4AF37]/20 backdrop-blur-md'
const labelClass =
  'mb-2 block text-xs font-medium tracking-wide text-white/80'
</script>

<template>
  <div class="relative min-h-screen bg-[#0B1518] font-['Inter',sans-serif] text-white selection:bg-[#D4AF37]/30">
    <!-- Fixed background -->
    <div class="fixed inset-0 z-0">
      <img
        :src="hero?.background_image || '/picture/43.jpg'"
        :alt="hero?.title || 'Samlot Diamond Resort'"
        class="h-full w-full object-cover"
      >
      <div class="absolute inset-0 bg-[#0B1518]/65 mix-blend-multiply" />
      <div class="absolute inset-0 bg-gradient-to-b from-black/50 via-[#0B1518]/40 to-[#0B1518]/95" />
    </div>

    <!-- Main container -->
    <div class="relative z-10 mx-auto flex min-h-screen max-w-7xl flex-col px-4 pt-28 pb-16 sm:px-6 sm:pt-32 md:pb-20 lg:px-8 lg:pt-36">
      <!-- Page header -->
      <header class="mb-10 text-center sm:mb-12 lg:mb-14">
        <p class="mb-2.5 font-['Cinzel'] text-xs uppercase tracking-[0.35em] text-[#D4AF37]">
          {{ hero?.eyebrow || 'Reservation' }}
        </p>
        <h1 class="font-['Cinzel'] text-3xl font-medium tracking-tight text-white sm:text-5xl md:text-6xl">
          {{ hero?.title || 'Book Your Stay' }}
        </h1>
      </header>

      <!-- Awaiting payment -->
      <div
        v-if="status === 'awaiting_payment'"
        class="mx-auto w-full max-w-2xl rounded-3xl border border-white/20 bg-white/95 p-6 text-neutral-900 shadow-[0_30px_90px_rgba(0,0,0,0.28)] backdrop-blur-xl sm:p-8 md:p-10"
      >
        <div class="text-center">
          <p class="text-xs font-semibold uppercase tracking-[0.25em] text-[#17362D]">
            Complete Your Payment
          </p>
          <h2 class="mt-2 font-['Cinzel'] text-2xl font-medium text-neutral-900 sm:text-3xl">
            Booking Code: <span class="font-mono text-[#17362D]">{{ bookingCode }}</span>
          </h2>
          <p class="mt-2 text-sm text-neutral-600">
            {{ form.room }} • {{ form.checkIn }} → {{ form.checkOut }} ({{ nights }} night{{ nights > 1 ? 's' : '' }})
          </p>
          <p class="mt-3 font-['Cinzel'] text-2xl font-semibold text-[#C8A45D]">
            Total Due: ${{ activeBooking?.total_amount || total }}
          </p>
        </div>

        <!-- Payment method switcher -->
        <div class="mt-6 grid grid-cols-3 gap-2 rounded-2xl bg-neutral-100 p-1.5">
          <button
            type="button"
            @click="switchPaymentMethod('bakong_khqr')"
            :class="[
              'cursor-pointer rounded-xl px-2 py-2.5 text-xs font-semibold transition-all sm:text-sm',
              form.paymentMethod === 'bakong_khqr'
                ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900',
            ]"
          >
            Bakong KHQR
          </button>
          <button
            type="button"
            @click="switchPaymentMethod('bank_transfer')"
            :class="[
              'cursor-pointer rounded-xl px-2 py-2.5 text-xs font-semibold transition-all sm:text-sm',
              form.paymentMethod === 'bank_transfer'
                ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900',
            ]"
          >
            Bank Transfer
          </button>
          <button
            type="button"
            @click="switchPaymentMethod('pay_at_resort')"
            :class="[
              'cursor-pointer rounded-xl px-2 py-2.5 text-xs font-semibold transition-all sm:text-sm',
              form.paymentMethod === 'pay_at_resort'
                ? 'bg-[#17362D] text-[#D4AF37] shadow-sm'
                : 'text-neutral-600 hover:text-neutral-900',
            ]"
          >
            Pay at Resort
          </button>
        </div>

        <!-- Bakong KHQR panel -->
        <div v-if="form.paymentMethod === 'bakong_khqr'" class="mt-6 text-center">
          <div class="mx-auto inline-flex flex-col items-center rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm">
            <span class="mb-3 rounded-full bg-red-600 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-white">
              KHQR • Bakong
            </span>
            <img
              v-if="khqrImageUrl"
              :src="khqrImageUrl"
              alt="Bakong KHQR Code"
              class="h-56 w-56 rounded-xl object-contain"
            >
            <p class="mt-3 max-w-xs text-xs text-neutral-500">
              Scan with Bakong, ABA, ACLEDA, Wing, or any KHQR-supported banking app
            </p>
          </div>

          <p v-if="paymentMessage" class="mt-4 text-xs font-medium text-amber-700 sm:text-sm">
            {{ paymentMessage }}
          </p>

          <div class="mt-6 flex justify-center">
            <button
              type="button"
              :disabled="isCheckingPayment"
              @click="verifyPaymentNow"
              class="w-full cursor-pointer rounded-full bg-[#17362D] px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1f473b] disabled:opacity-50 sm:w-auto"
            >
              {{ isCheckingPayment ? 'Checking Payment...' : 'I Have Paid — Verify Now' }}
            </button>
          </div>
        </div>

        <!-- Bank transfer panel -->
        <div v-else-if="form.paymentMethod === 'bank_transfer'" class="mt-6 space-y-4">
          <div class="space-y-1.5 rounded-2xl bg-neutral-100 p-5 text-sm text-neutral-700">
            <p class="font-semibold text-neutral-900">Samlot Diamond Resort Bank Details</p>
            <p>Bank: <span class="font-medium">ABA Bank / ACLEDA Bank</span></p>
            <p>Account Name: <span class="font-medium">SAMLOT DIAMOND RESORT</span></p>
            <p>Reference Note: <span class="font-mono font-bold text-[#17362D]">{{ bookingCode }}</span></p>
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
              Transaction Reference / Receipt ID
            </label>
            <input
              v-model="form.paymentReference"
              type="text"
              placeholder="Enter bank transfer reference ID"
              class="w-full rounded-xl border border-neutral-300 bg-white px-4 py-3 text-sm text-neutral-900 outline-none focus:border-[#17362D]"
            >
          </div>

          <p v-if="paymentMessage" class="text-xs font-medium text-red-600">
            {{ paymentMessage }}
          </p>

          <button
            type="button"
            :disabled="isCheckingPayment"
            @click="submitTransferReference"
            class="w-full cursor-pointer rounded-full bg-[#17362D] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1f473b] disabled:opacity-50"
          >
            {{ isCheckingPayment ? 'Submitting...' : 'Submit Payment Reference' }}
          </button>
        </div>
      </div>

      <!-- Success state -->
      <div
        v-else-if="status === 'sent'"
        class="mx-auto w-full max-w-2xl rounded-3xl border border-white/20 bg-white/95 p-6 text-center text-neutral-900 shadow-[0_30px_90px_rgba(0,0,0,0.2)] backdrop-blur-xl sm:p-8 md:p-12"
      >
        <p class="text-xs font-semibold uppercase tracking-[0.25em] text-[#17362D]">
          {{
            activeBooking?.payment_status === 'paid'
              ? 'Reservation & Payment Confirmed'
              : 'Reservation Confirmed'
          }}
        </p>
        <h2 class="mt-3 font-['Cinzel'] text-2xl font-medium text-neutral-900 sm:text-3xl md:text-4xl">
          Thank You, {{ form.firstName }}
        </h2>
        <p class="mt-3 text-sm text-neutral-600">
          Your booking request has been received. Please save your reservation code below.
        </p>

        <div class="my-7 rounded-2xl bg-neutral-100 p-6">
          <p class="text-xs uppercase tracking-widest text-neutral-500">Booking Code</p>
          <p class="mt-2 break-all font-mono text-xl font-bold text-[#17362D] sm:text-2xl">
            {{ bookingCode }}
          </p>
          <p class="mt-3 text-xs text-neutral-600 sm:text-sm">
            {{ form.room }} • {{ form.checkIn }} → {{ form.checkOut }} ({{ nights }} night{{ nights > 1 ? 's' : '' }})
          </p>
          <p class="mt-2 font-['Cinzel'] text-xl font-semibold text-[#C8A45D]">
            Total: ${{ activeBooking?.total_amount || total }}
          </p>
          <p class="mt-3 inline-block rounded-full bg-emerald-100 px-3.5 py-1 text-xs font-semibold capitalize text-emerald-900">
            Payment: {{ (activeBooking?.payment_status || form.paymentMethod).replace('_', ' ') }}
          </p>
        </div>

        <button
          type="button"
          class="w-full cursor-pointer rounded-full bg-[#17362D] px-8 py-3.5 text-sm font-semibold text-white transition hover:bg-[#1f473b] sm:w-auto"
          @click="reset"
        >
          Make Another Reservation
        </button>
      </div>

      <!-- Loading state -->
      <div
        v-else-if="status === 'sending'"
        class="mx-auto w-full max-w-xl rounded-3xl border border-white/15 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-10"
      >
        <h2 class="font-['Cinzel'] text-2xl font-medium sm:text-3xl">
          Processing Reservation
        </h2>
        <p class="mt-3 text-sm text-white/70 sm:text-base">
          Please wait while we prepare your reservation and payment details.
        </p>
      </div>

      <!-- Error state -->
      <div
        v-else-if="status === 'error'"
        class="mx-auto w-full max-w-xl rounded-3xl border border-red-500/25 bg-white/10 p-8 text-center shadow-2xl backdrop-blur-2xl sm:p-10"
      >
        <h2 class="font-['Cinzel'] text-2xl font-medium sm:text-3xl">
          Reservation Failed
        </h2>
        <p class="mt-3 text-sm text-red-300 sm:text-base">
          {{ serverError }}
        </p>
        <button
          type="button"
          class="mt-7 w-full cursor-pointer rounded-full bg-[#D4AF37] px-8 py-3.5 text-sm font-semibold text-[#0B1518] transition hover:bg-[#c89c2b] sm:w-auto"
          @click="reset"
        >
          Try Again
        </button>
      </div>

      <!-- Booking form + sidebar -->
      <div
        v-else
        id="booking-form"
        class="grid items-start gap-6 sm:gap-8 lg:grid-cols-[1fr_360px] xl:grid-cols-[1fr_400px] lg:gap-10"
      >
        <!-- Left form card -->
        <form
          class="rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-2xl sm:p-8 md:p-10"
          @submit.prevent="submit"
        >
          <h2 class="mb-6 font-['Cinzel'] text-2xl font-medium sm:mb-8 sm:text-3xl">
            Reservation Details
          </h2>

          <!-- Room card selector -->
          <div v-if="rooms.length" class="mb-7">
            <label :class="labelClass">Choose Your Stay</label>
            <div class="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-3">
              <button
                v-for="room in rooms"
                :key="room.id"
                type="button"
                @click="form.room = room.name"
                :class="[
                  'group relative flex flex-col overflow-hidden rounded-2xl border text-left transition-all duration-200 cursor-pointer',
                  form.room === room.name
                    ? 'border-[#D4AF37] bg-[#D4AF37]/15 ring-1 ring-[#D4AF37]/50 shadow-lg'
                    : 'border-white/15 bg-black/25 hover:border-white/35 hover:bg-black/35',
                ]"
              >
                <div class="relative h-28 w-full overflow-hidden bg-black/40">
                  <img
                    :src="room.cover_image || '/picture/cam2.jpg'"
                    :alt="room.name"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  >
                  <span
                    v-if="form.room === room.name"
                    class="absolute right-2.5 top-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#D4AF37] text-[#0B1518] shadow-sm"
                  >
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" class="h-3.5 w-3.5">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                  </span>
                </div>

                <div class="flex flex-1 flex-col justify-between p-3.5">
                  <p class="font-['Cinzel'] text-sm font-medium leading-snug text-white">
                    {{ room.name }}
                  </p>
                  <p class="mt-1.5 text-xs font-semibold text-[#D4AF37]">
                    ${{ Number(room.price_per_night) }}
                    <span class="font-normal text-white/55">/ night</span>
                  </p>
                </div>
              </button>
            </div>

            <p v-if="errors.room" class="mt-2 text-xs text-red-400">{{ errors.room }}</p>
            <p v-else-if="available === true" class="mt-2.5 text-xs text-emerald-300">
              Available for your selected dates.
            </p>
            <p v-else-if="available === false" class="mt-2.5 text-xs text-red-400">
              Not available for your selected dates.
            </p>
          </div>

          <div class="grid gap-5 sm:grid-cols-2">
            <!-- Check In -->
            <div class="relative z-20">
              <label :class="labelClass">Check In</label>
              <ResortDatePicker
                v-model="form.checkIn"
                placeholder="Select check-in date"
                :min-date="todayIso"
                variant="glass"
              />
              <p v-if="errors.checkIn" class="mt-1.5 text-xs text-red-400">{{ errors.checkIn }}</p>
            </div>

            <!-- Check Out -->
            <div class="relative z-10">
              <label :class="labelClass">Check Out</label>
              <ResortDatePicker
                v-model="form.checkOut"
                placeholder="Select check-out date"
                :min-date="form.checkIn || todayIso"
                variant="glass"
                align="right"
              />
              <p v-if="errors.checkOut" class="mt-1.5 text-xs text-red-400">{{ errors.checkOut }}</p>
            </div>

            <!-- Adults -->
            <div>
              <label :class="labelClass">Adults</label>
              <input v-model.number="form.adults" type="number" min="1" :class="inputClass">
            </div>

            <!-- Children -->
            <div>
              <label :class="labelClass">Children</label>
              <input v-model.number="form.children" type="number" min="0" :class="inputClass">
            </div>

            <!-- First Name -->
            <div>
              <label :class="labelClass">First Name</label>
              <input v-model="form.firstName" type="text" placeholder="John" :class="inputClass">
              <p v-if="errors.firstName" class="mt-1.5 text-xs text-red-400">{{ errors.firstName }}</p>
            </div>

            <!-- Last Name -->
            <div>
              <label :class="labelClass">Last Name</label>
              <input v-model="form.lastName" type="text" placeholder="Doe" :class="inputClass">
              <p v-if="errors.lastName" class="mt-1.5 text-xs text-red-400">{{ errors.lastName }}</p>
            </div>

            <!-- Email -->
            <div>
              <label :class="labelClass">Email</label>
              <input v-model="form.email" type="email" placeholder="john@example.com" :class="inputClass">
            </div>

            <!-- Phone -->
            <div>
              <label :class="labelClass">Phone</label>
              <input v-model="form.phone" type="text" placeholder="+855" :class="inputClass">
              <p v-if="errors.phone" class="mt-1.5 text-xs text-red-400">{{ errors.phone }}</p>
            </div>

            <!-- Nationality -->
            <div class="sm:col-span-2">
              <label :class="labelClass">Nationality</label>
              <input v-model="form.nationality" type="text" placeholder="e.g. Cambodian" :class="inputClass">
            </div>

            <!-- Payment Method -->
            <div class="sm:col-span-2">
              <label :class="labelClass">Payment Method</label>
              <div class="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <button
                  type="button"
                  @click="form.paymentMethod = 'bakong_khqr'"
                  :class="[
                    'cursor-pointer rounded-2xl border px-4 py-3.5 text-left transition-all',
                    form.paymentMethod === 'bakong_khqr'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-white'
                      : 'border-white/15 bg-black/25 text-white/75 hover:border-white/30',
                  ]"
                >
                  <p class="text-sm font-semibold">Bakong KHQR</p>
                  <p class="mt-0.5 text-xs text-white/60">Instant QR scan</p>
                </button>

                <button
                  type="button"
                  @click="form.paymentMethod = 'bank_transfer'"
                  :class="[
                    'cursor-pointer rounded-2xl border px-4 py-3.5 text-left transition-all',
                    form.paymentMethod === 'bank_transfer'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-white'
                      : 'border-white/15 bg-black/25 text-white/75 hover:border-white/30',
                  ]"
                >
                  <p class="text-sm font-semibold">Bank Transfer</p>
                  <p class="mt-0.5 text-xs text-white/60">ABA / ACLEDA</p>
                </button>

                <button
                  type="button"
                  @click="form.paymentMethod = 'pay_at_resort'"
                  :class="[
                    'cursor-pointer rounded-2xl border px-4 py-3.5 text-left transition-all',
                    form.paymentMethod === 'pay_at_resort'
                      ? 'border-[#D4AF37] bg-[#D4AF37]/20 text-white'
                      : 'border-white/15 bg-black/25 text-white/75 hover:border-white/30',
                  ]"
                >
                  <p class="text-sm font-semibold">Pay at Resort</p>
                  <p class="mt-0.5 text-xs text-white/60">Settle at check-in</p>
                </button>
              </div>
            </div>

            <!-- Notes -->
            <div class="sm:col-span-2">
              <label :class="labelClass">Special Request</label>
              <textarea
                v-model="form.notes"
                rows="4"
                placeholder="Any special requests..."
                :class="[inputClass, 'resize-none']"
              />
            </div>
          </div>

          <!-- Server error -->
          <div
            v-if="serverError"
            class="mt-6 rounded-xl border border-red-500/30 bg-red-500/20 px-4 py-3 text-sm text-red-200"
          >
            {{ serverError }}
          </div>

          <!-- Submit button -->
          <div class="mt-8 flex justify-end">
            <button
              type="submit"
              :disabled="available === false"
              class="w-full cursor-pointer rounded-full bg-[#D4AF37] px-8 py-3.5 text-sm font-semibold tracking-wide text-[#0B1518] shadow-lg transition-all hover:bg-[#c89c2b] active:scale-[0.98] disabled:opacity-50 sm:w-auto sm:text-base"
            >
              {{
                form.paymentMethod === 'pay_at_resort'
                  ? 'Confirm Booking'
                  : 'Proceed to Payment'
              }}
            </button>
          </div>
        </form>

        <!-- Right summary sidebar -->
        <aside class="h-fit rounded-3xl border border-white/15 bg-white/10 p-6 shadow-2xl backdrop-blur-2xl sm:p-8 lg:sticky lg:top-28">
          <h3 class="font-['Cinzel'] text-2xl font-medium">Summary</h3>

          <!-- Selected room preview card -->
          <div
            v-if="selectedRoom"
            class="mt-5 overflow-hidden rounded-2xl border border-white/15 bg-black/25"
          >
            <img
              :src="selectedRoom.cover_image || '/picture/cam2.jpg'"
              :alt="selectedRoom.name"
              class="h-36 w-full object-cover"
            >
            <div class="p-4">
              <p class="font-['Cinzel'] text-base font-medium text-white">
                {{ selectedRoom.name }}
              </p>
              <p class="mt-1 text-xs text-[#D4AF37]">
                ${{ Number(selectedRoom.price_per_night) }} / night
              </p>
            </div>
          </div>

          <!-- Booking breakdown -->
          <div class="mt-6 space-y-4">
            <div class="flex items-center justify-between gap-3 border-b border-white/10 pb-3.5 text-sm">
              <p class="shrink-0 text-white/60">Room</p>
              <p class="max-w-[180px] truncate text-right font-medium">{{ form.room || 'None selected' }}</p>
            </div>
            <div class="flex items-center justify-between border-b border-white/10 pb-3.5 text-sm">
              <p class="text-white/60">Check In</p>
              <p class="font-medium">{{ form.checkIn || '-' }}</p>
            </div>
            <div class="flex items-center justify-between border-b border-white/10 pb-3.5 text-sm">
              <p class="text-white/60">Check Out</p>
              <p class="font-medium">{{ form.checkOut || '-' }}</p>
            </div>
            <div class="flex items-center justify-between border-b border-white/10 pb-3.5 text-sm">
              <p class="text-white/60">Nights</p>
              <p class="font-medium">{{ nights }}</p>
            </div>
            <div class="flex items-center justify-between border-b border-white/10 pb-3.5 text-sm">
              <p class="text-white/60">Rate</p>
              <p class="font-medium">${{ rate }} <span class="text-xs font-normal text-white/50">/ night</span></p>
            </div>
          </div>

          <!-- Total box -->
          <div class="mt-6 rounded-2xl border border-white/10 bg-black/30 p-5 backdrop-blur-md">
            <div class="flex items-center justify-between">
              <span class="text-base text-white/80">Total</span>
              <span class="font-['Cinzel'] text-3xl font-semibold text-[#D4AF37]">
                ${{ total }}
              </span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  </div>
</template>