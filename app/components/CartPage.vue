<!-- app/pages/cart.vue -->
<script setup lang="ts">
import SharedCartCheckout from './SharedCartCheckout.vue'
import { getCartItemTotal } from '~/composables/useCart'

useHead({ title: 'Your Order | Samlot Diamond Resort' })

const { items, stayItems, foodAndAddonItems, initCart, updateQty, removeItem, clearCart, itemCount } = useCart()
const staysSubtotal = computed(() => stayItems.value.reduce((sum, item) => sum + getCartItemTotal(item), 0))
const diningSubtotal = computed(() => foodAndAddonItems.value.reduce((sum, item) => sum + getCartItemTotal(item), 0))
const receipt = ref('')
const submitting = ref(false)
const { getGuestCheckout } = useApi()

// recover the dining confirmation from the scoped checkout cookie after a refresh.
onMounted(async () => {
  initCart()
  if (items.value.length) return
  try {
    const result = await getGuestCheckout()
    if (!items.value.length && result?.dining_status) receipt.value = result.booking_code
  } catch {
    // an empty cart can have no active checkout session.
  }
})
</script>

<template>
  <div class="min-h-screen bg-[#F7F5F0] pt-28 pb-24 md:pt-32 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">

      <!-- Editorial Header -->
      <header class="mb-10 flex flex-col gap-5 border-b border-[#17362D]/12 pb-7 md:flex-row md:items-end md:justify-between">
        <div>
          <div class="mb-2 flex items-center gap-3">
            <span class="h-px w-8 bg-[#C8A45D]" />
            <p class="font-['Cinzel'] text-[11px] uppercase tracking-[0.32em] text-[#9E7C38]">
              Samlot Diamond Resort
            </p>
          </div>
          <h1 class="font-['Cinzel'] text-3xl font-medium tracking-tight text-[#17362D] sm:text-4xl">
            Your Order Cart
          </h1>
        </div>

        <div class="flex items-center gap-5 text-xs font-semibold uppercase tracking-wider">
          <NuxtLink to="/rooms#accommodations" class="text-[#17362D] transition hover:text-[#C8A45D]">Browse rooms</NuxtLink>
          <NuxtLink to="/rooms#full-menu" class="text-[#17362D] transition hover:text-[#C8A45D]">
            ← Back to Menu
          </NuxtLink>
        </div>
      </header>

      <section v-if="receipt" role="status" class="rounded-3xl bg-white p-8 text-[#17362D]">
        <h2 class="font-['Cinzel'] text-2xl">Reservation received</h2>
        <p class="mt-3">Confirmation reference: <strong>{{ receipt }}</strong></p>
        <p class="mt-2 text-sm">No online payment was collected.</p>
      </section>

      <!-- Empty State -->
      <div
        v-else-if="!items.length"
        class="mx-auto max-w-xl rounded-[2rem] border border-[#17362D]/10 bg-white p-12 text-center shadow-sm sm:p-16"
      >
        <div class="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-[#C8A45D]/40 bg-[#F7F5F0] text-[#17362D]">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" class="h-7 w-7">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 8h12l-1 11.5a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8L6 8Z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
        </div>

        <h2 class="font-['Cinzel'] text-2xl font-medium text-[#17362D] sm:text-3xl">
          Your cart is empty
        </h2>
        <p class="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-neutral-500">
          Begin curating your stay with our mountain tents, homestay cabins, dining sets, and fresh Samlot orchard harvests.
        </p>

        <div class="mt-9 flex flex-wrap justify-center gap-3.5">
          <NuxtLink
            to="/rooms"
            class="rounded-full border border-[#17362D]/25 px-7 py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#17362D] transition hover:border-[#17362D] hover:bg-[#17362D]/5"
          >
            Explore Stays
          </NuxtLink>
        </div>
      </div>

      <!-- Stacked Flow: 1. Items First -> 2. Order & Payment After -->
      <div v-else class="space-y-8">
        <!-- STEP 1: Cart Items -->
        <section class="space-y-6">
          <div class="flex flex-wrap items-center justify-between gap-4 border-b border-[#17362D]/10 pb-4 text-xs">
            <p class="font-medium text-neutral-500">
              <strong class="font-semibold text-[#17362D]">{{ itemCount }}</strong>
              item{{ itemCount > 1 ? 's' : '' }} in your cart
            </p>

            <button
              type="button"
              :disabled="submitting" @click="clearCart"
              class="cursor-pointer font-medium text-neutral-400 transition hover:text-red-600"
            >
              Clear all
            </button>
          </div>

          <!-- Stays Group -->
          <div v-if="stayItems.length" class="space-y-3">
            <div class="flex items-baseline justify-between px-1">
              <h2 class="font-['Cinzel'] text-xs font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
                Stays &amp; Accommodations
              </h2>
              <span class="font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                ${{ staysSubtotal.toFixed(2) }}
              </span>
            </div>

            <div class="space-y-3">
              <article
                v-for="item in stayItems"
                :key="`${item.id}-${item.checkIn || ''}-${item.checkOut || ''}`"
                class="group flex flex-col gap-4 rounded-3xl border border-[#17362D]/10 bg-white p-4 shadow-[0_8px_24px_-12px_rgba(23,54,45,0.08)] sm:flex-row sm:items-center sm:p-5"
              >
                <div class="h-28 w-full shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:h-24 sm:w-32">
                  <img
                    :src="item.image || '/picture/cam2.jpg'"
                    :alt="item.name"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  >
                </div>

                <div class="flex min-w-0 flex-1 flex-col justify-between gap-3">
                  <div class="flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <span class="inline-block rounded-full bg-[#17362D]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#17362D]">
                        Stay
                      </span>
                      <h3 class="mt-1 truncate font-['Cinzel'] text-lg font-medium text-[#17362D]">
                        {{ item.name }}
                      </h3>
                      <p
                        v-if="item.checkIn && item.checkOut"
                        class="mt-0.5 text-xs text-neutral-500"
                      >
                        {{ item.checkIn }} <span class="mx-1 text-[#C8A45D]">→</span> {{ item.checkOut }}
                        <span class="mx-1.5 text-neutral-300">|</span>
                        {{ item.nights || 1 }} night{{ (item.nights || 1) > 1 ? 's' : '' }}
                      </p>
                    </div>

                    <div class="shrink-0 text-right">
                      <p class="font-['Cinzel'] text-lg font-semibold text-[#C8A45D]">
                        ${{ getCartItemTotal(item).toFixed(2) }}
                      </p>
                      <p class="text-[11px] text-neutral-400">
                        ${{ Number(item.price).toFixed(0) }} / night
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between border-t border-neutral-100 pt-2.5">
                    <div class="inline-flex items-center rounded-full border border-[#17362D]/15 bg-[#F7F5F0] px-1 py-0.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        :disabled="submitting" @click="updateQty(item.id, -1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        −
                      </button>
                      <span class="w-7 text-center text-xs font-semibold text-[#17362D]">
                        {{ item.quantity }}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        :disabled="submitting" @click="updateQty(item.id, 1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      :disabled="submitting" @click="removeItem(item.id)"
                      class="cursor-pointer text-xs text-neutral-400 underline-offset-4 transition hover:text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>

          <!-- Dining & Orchards Group -->
          <div v-if="foodAndAddonItems.length" class="space-y-3">
            <div class="flex items-baseline justify-between px-1">
              <h2 class="font-['Cinzel'] text-xs font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
                Dining &amp; Orchard Harvests
              </h2>
              <span class="font-['Cinzel'] text-sm font-semibold text-[#17362D]">
                ${{ diningSubtotal.toFixed(2) }}
              </span>
            </div>

            <div class="space-y-3">
              <article
                v-for="item in foodAndAddonItems"
                :key="item.id"
                class="group flex flex-col gap-4 rounded-3xl border border-[#17362D]/10 bg-white p-4 shadow-[0_8px_24px_-12px_rgba(23,54,45,0.08)] sm:flex-row sm:items-center sm:p-5"
              >
                <div class="h-24 w-full shrink-0 overflow-hidden rounded-2xl bg-neutral-100 sm:h-20 sm:w-28">
                  <img
                    :src="item.image || '/picture/f1.jpg'"
                    :alt="item.name"
                    class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  >
                </div>

                <div class="flex min-w-0 flex-1 flex-col justify-between gap-2.5">
                  <div class="flex items-start justify-between gap-4">
                    <div class="min-w-0">
                      <span class="inline-block rounded-full bg-[#17362D]/10 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#17362D]">
                        {{ item.itemType === 'addon' ? 'Add-on' : 'Dining & Orchard' }}
                      </span>
                      <h3 class="mt-1 truncate font-['Cinzel'] text-base font-medium text-[#17362D]">
                        {{ item.name }}
                      </h3>
                      <p v-if="item.lead_time" class="mt-0.5 text-xs text-neutral-500">
                        ត្រូវកុម្មង់មុន: <span class="font-medium text-[#17362D]">{{ item.lead_time }}</span>
                      </p>
                    </div>

                    <div class="shrink-0 text-right">
                      <p class="font-['Cinzel'] text-base font-semibold text-[#C8A45D]">
                        ${{ getCartItemTotal(item).toFixed(2) }}
                      </p>
                      <p v-if="item.quantity > 1" class="text-[11px] text-neutral-400">
                        ${{ Number(item.price).toFixed(2) }} each
                      </p>
                    </div>
                  </div>

                  <div class="flex items-center justify-between border-t border-neutral-100 pt-2.5">
                    <div class="inline-flex items-center rounded-full border border-[#17362D]/15 bg-[#F7F5F0] px-1 py-0.5">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        :disabled="submitting" @click="updateQty(item.id, -1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        −
                      </button>
                      <span class="w-7 text-center text-xs font-semibold text-[#17362D]">
                        {{ item.quantity }}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        :disabled="submitting" @click="updateQty(item.id, 1)"
                        class="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-sm text-[#17362D] transition hover:bg-white"
                      >
                        +
                      </button>
                    </div>

                    <button
                      type="button"
                      :disabled="submitting" @click="removeItem(item.id)"
                      class="cursor-pointer text-xs text-neutral-400 underline-offset-4 transition hover:text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            </div>
          </div>
        </section>

        <SharedCartCheckout v-model:submitting="submitting" @confirmed="receipt = $event" />
      </div>
    </div>
  </div>
</template>
