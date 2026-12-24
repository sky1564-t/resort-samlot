<script setup lang="ts">
import ResponsiveImage from './common/ResponsiveImage.vue'
import type { CartItem } from '~/composables/useCart'
import type { MenuProduct } from '~/types/menuProduct'
import { menuSale } from '~/utils/menuCollections'

type DemoItem = CartItem & { rateLabel: string; subtotalLabel: string }
const props = defineProps<{ items: DemoItem[]; total: string; preview: boolean }>()
const { msg } = useResortLanguage()
const { getRestaurantItems } = useApi()
// keep a trailing khmer translation together below the product name
const rows = computed(() => props.items.map(item => {
  const names = item.name.match(/^(.+?)\s*\(([^()]*[\u1780-\u17ff][^()]*)\)\s*$/u)
  return { ...item, title: names?.[1] || item.name, khmer: names?.[2] }
}))

const panel = ref<HTMLDialogElement>()
const title = ref<HTMLElement>()
const alias = ref('')
const stage = ref(1)
const busy = ref(false)
const failed = ref(false)
let run = 0

// discard the sample name and invalidate any outstanding preview
function reset() {
  run++
  alias.value = ''
  stage.value = 1
  busy.value = false
  failed.value = false
}

// keep keyboard focus inside the active step
async function go(step: number) {
  stage.value = step
  await nextTick()
  title.value?.focus()
}

// use the current cart without leaving the storefront
function open() {
  reset()
  panel.value?.showModal()
}

// compare preview selections with the published menu without posting an order
async function menuMatches() {
  const food = props.items.filter(item => item.itemType === 'food')
  if (!props.preview || !food.length) return true
  const menu: MenuProduct[] = await getRestaurantItems()
  // fail closed for stale prices, seasonal restrictions and invalid quantities
  return food.every(line => {
    const product = menu.find(item => Number(item.id) === Number(line.id))
    return product && menuSale(product).permitted && product.price != null &&
      Number(product.price) === Number(line.price) && Number.isInteger(line.quantity) &&
      line.quantity >= Math.max(1, Number(product.min_order || 1)) && line.quantity <= 99
  })
}

// animate only this dialog and never call a settlement or order endpoint
async function simulate() {
  if (busy.value || stage.value !== 2 || !alias.value.trim()) return
  const current = ++run
  busy.value = true
  failed.value = false
  try {
    const valid = await menuMatches()
    if (current !== run) return
    if (!valid) {
      failed.value = true
      return
    }
    await new Promise(resolve => setTimeout(resolve, 850))
    if (current === run && panel.value?.open) await go(3)
  } catch {
    if (current === run) failed.value = true
  } finally {
    if (current === run) busy.value = false
  }
}

onBeforeUnmount(reset)
defineExpose({ open })
</script>

<template>
  <dialog ref="panel" aria-labelledby="demo-title" @close="reset">
    <div class="demo-heading">
      <strong>{{ msg('DemoPay') }}</strong>
      <button type="button" :aria-label="msg('DemoClose')" @click="panel?.close()">×</button>
    </div>
    <CheckoutSteps :active="stage - 1" :labels="[msg('GuestDetails'), msg('Payment'), msg('Confirmation')]" />
    <svg v-if="stage === 3" class="mark" viewBox="0 0 48 48" aria-hidden="true">
      <path d="M13 24l7 7 15-15" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <h2 id="demo-title" ref="title" tabindex="-1">{{ stage === 3 ? msg('DemoDone') : stage === 2 ? msg('ReviewPayment') : msg('GuestDetails') }}</h2>
    <p>{{ stage === 3 ? msg('DemoSummary') : msg('PreviewCartHelp') }}</p>
    <p v-if="preview && items.some(item => item.itemType === 'stay')">{{ msg('DemoRoom') }}</p>
    <ul class="order-list">
      <li v-for="item in rows" :key="item.id">
        <ResponsiveImage v-if="item.image" :src="item.image" alt="" sizes="64px" :width="64" :height="64" class="thumbnail" />
        <div class="item-copy">
          <strong :lang="contentLanguage(item.title)">{{ item.title }}</strong>
          <span v-if="item.khmer" lang="km">{{ item.khmer }}</span>
          <span v-if="item.checkIn">{{ item.checkIn }} – {{ item.checkOut }}</span>
          <div class="item-price">
            <span>{{ item.quantity }} × {{ item.rateLabel || item.title }}<template v-if="item.itemType === 'stay' && item.rateLabel"> {{ msg('PerNightRate') }}</template></span>
            <strong>{{ item.subtotalLabel }}</strong>
          </div>
        </div>
      </li>
    </ul>
    <div class="order-total"><span>{{ preview ? msg('EstimatedTotal') : msg('Total') }}</span><strong>{{ total }}</strong></div>
    <form v-if="stage === 1" @submit.prevent="go(2)" autocomplete="off">
      <label>{{ msg('GuestName') }}
        <input v-model="alias" required maxlength="60" autocomplete="off" aria-describedby="demo-help">
      </label>
      <p id="demo-help">{{ msg('DemoGuest') }}</p>
      <button type="submit" :disabled="!alias.trim()">{{ msg('ContinueToPayment') }}</button>
    </form>
    <template v-else-if="stage === 2">
      <p>{{ msg('GuestName') }} · {{ alias }}</p>
      <p v-if="failed" role="alert">{{ msg('DemoUnavailable') }}</p>
      <button type="button" class="bg-resort-forest" :disabled="busy" @click="simulate">
        <span v-if="busy" class="spinner" />{{ busy ? msg('DemoBusy') : msg('DemoSubmit') }} · {{ total }}
      </button>
      <button type="button" class="secondary" :disabled="busy" @click="go(1)">{{ msg('Back') }}</button>
    </template>
    <button v-else type="button" class="bg-resort-forest" @click="panel?.close()">{{ msg('DemoClose') }}</button>
  </dialog>
</template>

<style scoped>
dialog { margin: auto; width: min(500px,94vw); max-height: 92dvh; border-radius: 14px; padding: 12px clamp(14px,4vw,26px) 24px; color: #103c30; overflow-wrap: anywhere; overscroll-behavior: contain }
dialog::backdrop { background: rgb(6 32 27 / 60%); backdrop-filter: blur(4px) }
.demo-heading { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px }
.demo-heading button { width: 44px; font-size: 24px }
dialog h2 { font: 600 21px/1.55 var(--font-ui) }
p { color: #52665d; font-size: 14px; margin-top: 6px }
p[role=alert] { color: #952c1f }
.order-list { margin-top: 16px; border-top: 1px solid #dce3dd }
.order-list li { display: flex; align-items: center; gap: 14px; padding: 16px 0; border-bottom: 1px solid #dce3dd }
.thumbnail { flex: none; width: clamp(48px, 15vw, 64px); height: auto; aspect-ratio: 1; border-radius: 10px; object-fit: cover }
.item-copy { flex: 1; min-width: 0; display: grid; gap: 3px; font-size: 14px; line-height: 1.55; color: #52665d }
.item-copy > span:lang(km) { line-height: 1.8 }
.item-copy strong { font-size: 15px; font-weight: 600; color: #103c30 }
.item-price, .order-total { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 4px 12px }
.item-price { margin-top: 4px; font-size: 13px }
.order-total { margin-top: 12px; font-size: 15px; font-weight: 600 }
.order-total strong { font-size: 20px }
form { margin-top: 18px }
input { display: block; width: 100%; border: 1px solid #b3c2b7; border-radius: 8px; min-height: 46px; padding: 8px; margin-top: 6px }
dialog > button, form button { width: 100%; font-weight: 600; margin-top: 14px; padding: 10px }
button:disabled { opacity: .6 }
.mark { width: 54px; background: #103c30; border-radius: 50%; margin-bottom: 14px }
.spinner { display: inline-block; width: 14px; height: 14px; margin-right: 8px; border: 2px solid white; border-top-color: transparent; border-radius: 50% }
@media (prefers-reduced-motion: no-preference) {
  .spinner { animation: spin .75s linear infinite }
  .mark path { stroke-dasharray: 36; animation: draw .45s ease-out }
}
@keyframes spin { to { transform: rotate(360deg) } }
@keyframes draw { from { stroke-dashoffset: 36 } }
</style>
