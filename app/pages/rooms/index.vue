<!-- app/pages/rooms/index.vue -->
<script setup lang="ts">
import StayDiningCart from '~/components/StayDiningCart.vue'
useHead({
  title: 'Stays, Dining & Orchard | Samlot Diamond Resort',
})

const { initCart } = useCart()

onMounted(() => {
  initCart()
})
const { msg } = useResortLanguage()
</script>

<template>
  <div class="w-full overflow-x-clip bg-resort-ivory text-resort-ink">
    <h1 class="sr-only">{{ msg('StaysDiningOrchard') }}</h1>
    <RestaurantPage />
    <RoomTest />
    <OffersPage />
    <StayDiningCart />
  </div>
</template>
