<!-- app/pages/rooms/index.vue -->
<script setup lang="ts">
import StayDiningCart from '~/components/StayDiningCart.vue'
useHead({
  title: 'Stays, Dining & Offers | Samlot Diamond Resort',
})

const { initCart } = useCart()

onMounted(() => {
  initCart()
})
</script>

<template>
  <div class="w-full overflow-x-clip bg-[#FAF9F6] text-neutral-900">
    <RestaurantPage />
    <RoomTest />
    <OffersPage />
    <StayDiningCart />
  </div>
</template>
