<!-- app/pages/index.vue -->
<script setup lang="ts">
const settings = useWebsiteSettings()
useSeoMeta({
  title: () => settings.value.seo_title || settings.value.site_name,
  ogTitle: () => settings.value.seo_title || settings.value.site_name,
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

  </div>
</template>