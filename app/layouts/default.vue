<!-- app/layouts/default.vue -->
<script setup lang="ts">
const { initCart } = useCart()

onMounted(() => {
  initCart()
})
</script>

<template>
  <div class="flex min-h-screen flex-col bg-[#0B1B20] text-white font-['Inter',sans-serif]">
    <CommonNavbar />

    <main class="flex-1 w-full">
      <slot />
    </main>

    <CommonFooter />
  </div>
</template>