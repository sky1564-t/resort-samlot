<script setup lang="ts">
const { kh, t } = useResortLanguage()
const props = defineProps<{
  item: { price: number | null, name: string, orderable: boolean, minimum: number }
  quantity: number
}>()
const emit = defineEmits<{ change: [quantity: number] }>()
const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

// restore the accepted quantity after typing or clearing the field
async function editQuantity(event: Event) {
  const input = event.target as HTMLInputElement
  if (Number.isFinite(input.valueAsNumber)) emit('change', input.valueAsNumber)
  await nextTick()
  input.value = String(props.quantity)
}
</script>

<template>
  <div class="purchase">
    <strong class="type-price">{{ item.price === null ? 'Price unavailable' : money.format(item.price) }}</strong>
    <div v-if="quantity" role="group" :aria-label="item.name" class="stepper">
      <button type="button" :aria-label="(quantity <= item.minimum ? 'Remove ' : 'Decrease ') + item.name"
        @click="emit('change', quantity <= item.minimum ? 0 : quantity - 1)">&minus;</button>
      <input type="number" min="0" max="99" inputmode="numeric" :value="quantity"
        :aria-label="'Quantity for ' + item.name" @change="editQuantity($event)">
      <button type="button" :disabled="!item.orderable || quantity >= 99"
        :aria-label="'Increase ' + item.name" @click="emit('change', quantity + 1)">+</button>
    </div>
    <button v-else type="button" class="buy" :disabled="!item.orderable"
      :aria-label="(item.orderable ? t('Add to Cart: ','បន្ថែមទៅកន្ត្រក ') : t('Unavailable: ','មិនមានលក់ ')) + item.name" @click="emit('change', item.minimum)">
      <svg v-if="item.orderable" aria-hidden="true" viewBox="0 0 16 16"><path d="M8 2v12M2 8h12"/></svg>
      {{ item.orderable ? t('Add to Cart','បន្ថែមទៅកន្ត្រក') : t('Unavailable','មិនមានលក់') }}
    </button>
  </div>
</template>

<style scoped>
.purchase {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: auto;
  padding: 12px var(--pad) var(--pad);
  color: var(--resort-forest);
}
.buy, .stepper {
  display: flex;
  width: 132px;
  min-height: 44px;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-control);
}
.buy { background: var(--action); color: var(--resort-surface); gap: 7px; font: 600 14px/1.4 var(--font-ui) }
.buy svg { color: var(--resort-gold) }
.buy:disabled { color: var(--resort-muted); background: var(--resort-sage) }
.stepper { background: var(--resort-sage); justify-content: space-between }
.stepper button { width: 44px; height: 44px; font-size: 20px }
.stepper button:disabled { opacity: .45 }
.stepper input { width: 34px; min-height: 44px; min-width: 0; background: transparent; text-align: center; appearance: textfield; font-variant-numeric: tabular-nums }
.stepper input::-webkit-inner-spin-button, .stepper input::-webkit-outer-spin-button { appearance: none }
svg { width: 16px; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; fill: none }
.buy:enabled:hover { background: var(--action-hover) }
@media(prefers-reduced-motion:no-preference) { .buy { transition: background-color var(--quick) } }
@media(max-width: 620px) {
  .purchase { align-items: stretch; flex-direction: column; padding-top: 8px }
  .buy, .stepper { width: 100%; min-height: 44px }
  .stepper button { height: 44px; width: 44px }
}
</style>
