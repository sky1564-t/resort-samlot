<script setup lang="ts">
const { items, stayItems, foodAndAddonItems, subtotal, updateQty, removeItem } = useCart()
const count = (group: typeof items.value) => group.reduce((sum, item) => sum + item.quantity, 0)
const roomCount = computed(() => count(stayItems.value))
const diningCount = computed(() => count(foodAndAddonItems.value))
const { msg } = useResortLanguage()
</script>

<template>
  <aside v-if="items.length" :aria-label="msg('SharedCart')" class="cart-dock pointer-events-none fixed inset-x-3 bottom-3 z-40 sm:left-auto sm:right-6 sm:w-[26rem]">
    <details class="pointer-events-auto rounded-[32px] border border-resort-gold/40 bg-resort-forest text-white shadow-xl p-4">
      <summary class="cursor-pointer rounded-full px-4 py-4 text-sm focus-visible:outline focus-visible:outline-resort-gold">
        <span class="inline-flex items-center gap-2 font-semibold">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
            <path d="M2 4h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1"/><circle cx="18" cy="20" r="1"/>
          </svg>
          {{ msg('Cart') }}
        </span>
        <span>
        <span v-if="roomCount" class="ml-2">{{ roomCount }} {{ roomCount === 1 ? 'room' : 'rooms' }}</span>
        <span v-if="roomCount && diningCount" class="ml-2" aria-hidden="true">&middot;</span>
        <span v-if="diningCount" class="ml-2">{{ diningCount }} {{ foodAndAddonItems.every(item => item.itemType === 'food') ? 'dining ' : '' }}{{ diningCount === 1 ? 'item' : 'items' }}</span>
        </span>
        <span aria-live="polite" class="text-right text-resort-gold"><small class="block">{{ msg('EstSubtotal') }}</small>${{ subtotal.toFixed(2) }}</span>
      </summary>
      <ul class="max-h-[40dvh] space-y-3 overflow-y-auto border-t border-white/20 p-4 text-sm">
        <li v-for="item in items" :key="item.id" class="flex flex-wrap items-center justify-between gap-2">
          <span :lang="contentLanguage(item.name)">{{ item.name }} &times; {{ item.quantity }}</span>
          <div class="flex items-center gap-3">
            <button type="button" :aria-label="`Decrease ${item.name}`" class="size-8 rounded-full border border-white/40" @click="updateQty(item.id, -1)">&minus;</button>
            <button type="button" :aria-label="`Increase ${item.name}`" :disabled="item.quantity >= (item.itemType === 'stay' ? 20 : 99)" class="size-8 rounded-full border border-white/40 disabled:opacity-50" @click="updateQty(item.id, 1)">+</button>
            <button type="button" :aria-label="`Remove ${item.name}`" class="underline" @click="removeItem(item.id)">{{ msg('Remove') }}</button>
          </div>
        </li>
      </ul>
      <nav class="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
        <NuxtLink to="/rooms#accommodations" class="underline">{{ roomCount ? msg('EditStay') : msg('AddRooms') }}</NuxtLink>
        <NuxtLink to="/rooms#full-menu" class="underline">{{ msg('AddFood') }}</NuxtLink>
        <NuxtLink to="/cart" class="rounded-full bg-resort-gold px-4 py-2 font-semibold text-resort-forest">{{ msg('ViewCart') }}</NuxtLink>
      </nav>
    </details>
  </aside>
</template>

<style scoped>
.cart-dock { bottom: calc(14px + env(safe-area-inset-bottom)); font-family: 'playfair Display'}
summary { display: grid; grid-template-columns: auto 1fr auto; align-items: center; gap: 6px; padding-block: 10px }
summary::-webkit-details-marker { display: none }
summary span:last-child { font-weight: 600; font-variant-numeric: tabular-nums }
summary small { font-weight: 400; color: white; font-size: 12px }
.cart-dock :is(button,a) {  display: inline-flex; align-items: center; justify-content: center }
</style>
