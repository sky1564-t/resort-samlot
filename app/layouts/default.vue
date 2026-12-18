<!-- app/layouts/default.vue -->
<script setup lang="ts">
import type { WebsiteSettings } from '~/utils/websiteSettings'

const settings = useWebsiteSettings()
const { client } = useApi()
const { data } = await useAsyncData('website-settings', () => client<WebsiteSettings>('/website/settings/'))
watch(data, value => {
  if (value) settings.value = value
}, { immediate: true })

const sharingImage = computed(() => {
  const image = settings.value.images.sharing_image
  return image?.variants.at(-1)?.url || image?.url
})
useSeoMeta({
  description: () => settings.value.seo_description || undefined,
  ogSiteName: () => settings.value.site_name,
  ogDescription: () => settings.value.seo_description || undefined,
  ogImage: () => sharingImage.value,
  twitterImage: () => sharingImage.value,
})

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