<!-- app/layouts/default.vue -->
<script setup lang="ts">
import '~/assets/resort.css'
import '~/assets/typography.css'
import type { WebsiteSettings } from '~/utils/websiteSettings'

const { locale, msg } = useResortLanguage()
// keep the document language in sync for assistive technology
useHead(() => ({ htmlAttrs: { lang: locale.value } }))

const preview = import.meta.dev && useRuntimeConfig().public.hostedCatalog
const settings = useWebsiteSettings()
const { client } = useApi()
if (import.meta.server) prepareHomeCatalog()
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
  <div :lang="locale" class="resort-site flex min-h-screen flex-col">
    <CommonNavbar />

    <main class="flex-1 w-full">
      <slot />
    </main>

    <p v-if="preview" class="bg-resort-forest px-4 py-3 text-center text-sm text-white">
      {{ msg('PublicCatalogPreviewCheckoutIsDisabled') }}
    </p>
    <CommonFooter />
  </div>
</template>