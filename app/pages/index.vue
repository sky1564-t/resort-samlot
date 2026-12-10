<!-- app/pages/index.vue -->
<script setup lang="ts">
import FarmPage from '~/components/FarmPgae.vue'
useHead({
  title: 'Samlot Diamond Resort | Luxury Mountain Retreat in Battambang',
})

const { initCart } = useCart()

onMounted(() => {
  initCart()
})
</script>

<template>
  <div class="w-full overflow-x-clip bg-[#0B1B20] text-white">
    <HomeHeroSection />
    <HomeResortView />
    <HomeOurFood />
    <HomeRoomSection />
    <FarmPage />
  </div>
</template>
