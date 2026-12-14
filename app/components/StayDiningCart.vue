<script setup lang="ts">
const { items, stayItems, foodAndAddonItems, subtotal, updateQty, removeItem } = useCart()
const count = (group: typeof items.value) => group.reduce((sum, item) => sum + item.quantity, 0)
const roomCount = computed(() => count(stayItems.value))
const diningCount = computed(() => count(foodAndAddonItems.value))
</script>

<template>
  <aside v-if="items.length" aria-label="Shared cart" class="pointer-events-none fixed inset-x-3 bottom-3 z-40 sm:left-auto sm:right-6 sm:w-[26rem]">
    <details class="pointer-events-auto rounded-2xl border border-[#C8A45D]/40 bg-[#17362D] text-white shadow-xl">
      <summary class="cursor-pointer rounded-2xl px-4 py-4 text-sm focus-visible:outline focus-visible:outline-[#D4AF37]">
        <span class="ml-1 font-semibold">Cart</span>
        <span v-if="roomCount" class="ml-2">{{ roomCount }} {{ roomCount === 1 ? 'room' : 'rooms' }}</span>
        <span v-if="roomCount && diningCount" class="ml-2" aria-hidden="true">&middot;</span>
        <span v-if="diningCount" class="ml-2">{{ diningCount }} {{ foodAndAddonItems.every(item => item.itemType === 'food') ? 'dining ' : '' }}{{ diningCount === 1 ? 'item' : 'items' }}</span>
        <span class="ml-2 text-[#E7C980]">Est. ${{ subtotal.toFixed(2) }}</span>
      </summary>
      <ul class="max-h-[40dvh] space-y-3 overflow-y-auto border-t border-white/20 p-4 text-sm">
        <li v-for="item in items" :key="item.id" class="flex flex-wrap items-center justify-between gap-2">
          <span>{{ item.name }} &times; {{ item.quantity }}</span>
          <div class="flex items-center gap-3">
            <button type="button" :aria-label="`Decrease ${item.name}`" class="size-8 rounded-full border border-white/40" @click="updateQty(item.id, -1)">&minus;</button>
            <button type="button" :aria-label="`Increase ${item.name}`" :disabled="item.quantity >= (item.itemType === 'stay' ? 20 : 99)" class="size-8 rounded-full border border-white/40 disabled:opacity-50" @click="updateQty(item.id, 1)">+</button>
            <button type="button" :aria-label="`Remove ${item.name}`" class="underline" @click="removeItem(item.id)">Remove</button>
          </div>
        </li>
      </ul>
      <nav class="flex flex-wrap items-center justify-between gap-3 p-4 text-sm">
        <NuxtLink to="/rooms#accommodations" class="underline">{{ roomCount ? 'Edit stay' : 'Add rooms' }}</NuxtLink>
        <NuxtLink to="/rooms#full-menu" class="underline">Add food</NuxtLink>
        <NuxtLink to="/cart" class="rounded-full bg-[#D4AF37] px-4 py-2 font-semibold text-[#17362D]">View cart</NuxtLink>
      </nav>
    </details>
  </aside>
</template>
