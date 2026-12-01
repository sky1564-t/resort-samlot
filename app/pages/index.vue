<!-- app/pages/index.vue -->
<script setup lang="ts">
import OurFood from '~/components/home/OurFood.vue';

useHead({
  title: 'Samlot Diamond Resort | Luxury Mountain Retreat in Battambang',
})
</script>

<template>
  <div>
    
    <HomeHeroSection />
    <HomeIntroHomeEditorial />

    <HomeResortView />
    <HomeOurFood />
    
  </div>
</template>