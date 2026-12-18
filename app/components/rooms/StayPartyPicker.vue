<script setup lang="ts">
const props = withDefaults(defineProps<{ maxAdults?: number; maxChildren?: number; maxRooms?: number; inline?: boolean }>(), {
  maxAdults: 50, maxChildren: 50, maxRooms: 20,
})
const adults = defineModel<number>('adults', { required: true })
const children = defineModel<number>('children', { required: true })
const rooms = defineModel<number>('rooms', { required: true })
const open = ref(false)
const wrapper = ref<HTMLElement>()
const trigger = ref<HTMLButtonElement>()
const popoverId = useId()
const controls = computed(() => [
  { label: 'Adults per room', count: adults, min: 1, max: props.maxAdults },
  { label: 'Children per room', count: children, min: 0, max: props.maxChildren },
  { label: 'Rooms', count: rooms, min: 1, max: props.maxRooms },
])
const guestCount = computed(() => (adults.value + children.value) * rooms.value)

// open the guest controls and return focus to the trigger when dismissed.
async function toggle() {
  open.value = !open.value
  if (open.value) {
    await nextTick()
    wrapper.value?.querySelector<HTMLButtonElement>('[data-stepper]:not(:disabled)')?.focus()
  }
}

function close() {
  if (!open.value) return
  open.value = false
  trigger.value?.focus()
}

function dismissOutside(event: PointerEvent) {
  if (!wrapper.value?.contains(event.target as Node)) open.value = false
}

onMounted(() => document.addEventListener('pointerdown', dismissOutside))
onBeforeUnmount(() => document.removeEventListener('pointerdown', dismissOutside))
</script>

<template>
  <div ref="wrapper" class="relative" @keydown.esc.stop="close">
    <button ref="trigger" type="button" :aria-expanded="open" :aria-controls="open ? popoverId : undefined" :aria-label="`Guests and rooms: ${guestCount} total guests across ${rooms} ${rooms === 1 ? 'room' : 'rooms'}`" class="flex w-full items-center justify-between gap-3 min-h-11 rounded-2xl border border-[#17362D]/20 bg-white px-4 py-3 text-left text-sm text-[#17362D] focus-visible:outline-2 focus-visible:outline-[#A98235]" @click="toggle">
      <span><strong>{{ guestCount }} {{ guestCount === 1 ? 'guest' : 'guests' }}</strong> &middot; {{ rooms }} {{ rooms === 1 ? 'room' : 'rooms' }}</span>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m6 9 6 6 6-6" /></svg>
    </button>
    <Transition enter-active-class="motion-safe:transition-opacity motion-safe:duration-150" leave-active-class="motion-safe:transition-opacity motion-safe:duration-150" enter-from-class="opacity-0" leave-to-class="opacity-0">
      <div v-if="open" :id="popoverId" role="group" aria-label="Guests and rooms" class="mt-2 space-y-3 rounded-2xl border border-[#C8A45D]/40 bg-[#FAF9F6] p-3 text-[#17362D]" :class="inline ? '' : 'absolute inset-x-0 top-full z-30 shadow-xl sm:inset-x-auto sm:right-0 sm:w-72'">
        <div v-for="control in controls" :key="control.label" class="flex items-center justify-between gap-2">
          <span class="text-sm font-medium">{{ control.label }}</span>
          <div class="flex items-center gap-2">
            <button type="button" data-stepper :aria-label="`Decrease ${control.label.toLowerCase()}`" :disabled="control.count.value <= control.min" class="size-11 rounded-full border border-[#17362D]/30 focus-visible:outline-2 disabled:opacity-40" @click="control.count.value--">&minus;</button>
            <output class="min-w-5 text-center text-sm" :aria-label="control.label">{{ control.count.value }}</output>
            <button type="button" data-stepper :aria-label="`Increase ${control.label.toLowerCase()}`" :disabled="control.count.value >= control.max" class="size-11 rounded-full bg-[#17362D] text-white focus-visible:outline-2 disabled:opacity-40" @click="control.count.value++">+</button>
          </div>
        </div>
        <p class="border-t border-[#17362D]/15 pt-3 text-xs">{{ guestCount }} total across {{ rooms }} {{ rooms === 1 ? 'room' : 'rooms' }}. Each room must fit the per-room guest count.</p>
        <button type="button" class="min-h-11 w-full rounded-full bg-[#17362D] px-4 py-2 text-sm font-medium text-white" @click="close">Done</button>
      </div>
    </Transition>
  </div>
</template>
