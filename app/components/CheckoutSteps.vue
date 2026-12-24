<script setup lang="ts">
defineProps<{ labels: string[]; active: number }>()
const { msg } = useResortLanguage()
</script>

<template>
  <ol class="checkout-steps" :aria-label="msg('CheckoutProgress')">
    <li v-for="(label, index) in labels" :key="index" :class="{ complete: index < active }"
      :aria-current="index === active ? 'step' : undefined">
      <span aria-hidden="true">{{ index < active ? '✓' : index + 1 }}</span>{{ label }}
    </li>
  </ol>
</template>
