<script setup lang="ts">
const { msg } = useResortLanguage()
</script>

<template>
  <nav class="checkout-links" :aria-label="msg('TermsLink')">
    <NuxtLink to="/privacy" target="_blank" rel="noopener">{{ msg('PrivacyPolicy') }}</NuxtLink>
    <NuxtLink to="/terms" target="_blank" rel="noopener">{{ msg('TermsLink') }}</NuxtLink>
    <NuxtLink to="/contact" target="_blank" rel="noopener">{{ msg('ContactUs') }}</NuxtLink>
  </nav>
</template>
