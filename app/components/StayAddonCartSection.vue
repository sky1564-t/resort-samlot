<!-- app/components/StayAddonCartSection.vue -->
<script setup lang="ts">
import type { Room } from '~/types/room'

const { getRooms } = useApi()
const { items, addItem, updateQty, itemCount, subtotal, initCart } = useCart()

const { data: apiRooms } = await useAsyncData<Room[]>(
  'stay-cart-rooms',
  async () => {
    try {
      const res: any = await getRooms()
      return Array.isArray(res) ? res : (res?.results || [])
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const fallbackStays = [
  {
    id: 'stay-yellow-camping',
    name: 'Yellow Camping',
    price: 15,
    image: '/picture/cam-yellow.jpg',
    unitLabel: '/ night',
  },
  {
    id: 'stay-white-camping-1',
    name: 'white Camping',
    price: 20,
    image: '/picture/cam-white-1.jpg',
    unitLabel: '/ night',
  },
  {
    id: 'stay-white-camping-2',
    name: 'White Camping',
    price: 20,
    image: '/picture/cam-white-2.jpg',
    unitLabel: '/ night',
  },
]

const stayOptions = computed(() => {
  if (apiRooms.value.length) {
    return apiRooms.value.map((r) => ({
      id: `stay-${r.id}`,
      name: r.name,
      price: Number(r.price_per_night),
      image: r.cover_image || '/picture/cam2.jpg',
      unitLabel: '/ night',
    }))
  }
  return fallbackStays
})

const addOns = [
  { id: 'addon-bbq', name: 'Mountain Sunset BBQ', price: 18, image: '/picture/f1.jpg' },
  { id: 'addon-breakfast', name: 'Morning Cloud Breakfast', price: 8, image: '/picture/f8.jpg' },
  { id: 'addon-fruit', name: 'Golden Milk Fruit Basket', price: 12, image: '/picture/f1.jpg' },
  { id: 'addon-romantic', name: 'Romantic Event Setup', price: 25, image: '/picture/f8.jpg' },
]

const getQty = (id: number | string) =>
  items.value.find((i) => i.id === id)?.quantity || 0

const addStayToCart = (stay: { id: number | string; name: string; price: number; image: string; unitLabel: string }) => {
  addItem({
    id: stay.id,
    name: stay.name,
    price: stay.price,
    image: stay.image,
    itemType: 'stay',
    unitLabel: stay.unitLabel,
  })
}

const toggleAddonInCart = (addon: { id: string; name: string; price: number; image: string }) => {
  if (getQty(addon.id) > 0) {
    updateQty(addon.id, -getQty(addon.id))
  } else {
    addItem({
      id: addon.id,
      name: addon.name,
      price: addon.price,
      image: addon.image,
      itemType: 'addon',
      unitLabel: 'add-on',
    })
  }
}

onMounted(() => {
  initCart()
})
</script>

<template>
  <div class="space-y-7 text-white">
    <!-- Choose Your Stay -->
    <div>
      <div class="mb-3 flex items-center justify-between gap-2">
        <p class="text-sm text-white/85">
          Choose Your Stay <span class="text-white/50">(Optional for cart/add-on orders)</span>
        </p>
        <NuxtLink
          v-if="itemCount > 0"
          to="/cart"
          class="rounded-full bg-resort-gold px-3.5 py-1 text-xs font-semibold text-[#0B1518] transition hover:bg-[#c89c2b]"
        >
          Go to Cart ({{ itemCount }} • ${{ subtotal.toFixed(2) }}) →
        </NuxtLink>
      </div>

      <div class="grid gap-4 sm:grid-cols-3">
        <div
          v-for="stay in stayOptions"
          :key="stay.id"
          :class="[
            'group flex flex-col overflow-hidden rounded-2xl border bg-[#1c2020]/90 transition',
            getQty(stay.id) > 0
              ? 'border-resort-gold ring-1 ring-resort-gold/50'
              : 'border-white/10 hover:border-white/25'
          ]"
        >
          <div class="aspect-[16/10] w-full overflow-hidden bg-black/40">
            <img
              :src="stay.image"
              :alt="stay.name"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            >
          </div>

          <div class="flex flex-1 flex-col justify-between p-4">
            <div>
              <h3 class="font-['Cinzel'] text-base font-medium text-white">
                {{ stay.name }}
              </h3>
              <p class="mt-1 text-sm font-medium text-resort-gold">
                ${{ stay.price }} <span class="text-xs text-white/55">{{ stay.unitLabel }}</span>
              </p>
            </div>

            <div class="mt-4 flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                @click="addStayToCart(stay)"
                class="w-full cursor-pointer rounded-xl bg-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-resort-gold hover:text-[#0B1518]"
              >
                {{ getQty(stay.id) > 0 ? `+ Add Another (${getQty(stay.id)} in cart)` : '+ Add to Cart' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Farm & Dining Add-ons -->
    <div class="rounded-2xl border border-white/10 bg-[#181b1b]/90 p-5">
      <p class="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-resort-gold">
        Farm &amp; Dining Add-ons
      </p>

      <div class="grid gap-3 sm:grid-cols-2">
        <label
          v-for="addon in addOns"
          :key="addon.id"
          :class="[
            'flex cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-sm transition',
            getQty(addon.id) > 0
              ? 'border-resort-gold bg-resort-gold/15 text-white'
              : 'border-white/10 bg-black/25 text-white/85 hover:border-white/25'
          ]"
        >
          <span class="flex items-center gap-3">
            <input
              type="checkbox"
              :checked="getQty(addon.id) > 0"
              @change="toggleAddonInCart(addon)"
              class="h-4 w-4 rounded border-white/30 accent-resort-gold cursor-pointer"
            >
            <span>{{ addon.name }}</span>
          </span>
          <span class="font-semibold text-resort-gold">+${{ addon.price }}</span>
        </label>
      </div>
    </div>
  </div>
</template>