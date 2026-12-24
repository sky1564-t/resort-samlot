<!-- app/components/ResortDatePicker.vue -->
<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string
    label?: string
    placeholder?: string
    minDate?: string
    maxDate?: string
    referenceDate?: string
    rangeStart?: string
    rangeEnd?: string
    variant?: 'pill' | 'glass' | 'admin'
    align?: 'left' | 'right'
    disabled?: boolean
  }>(),
  {
    modelValue: '',
    label: '',
    placeholder: 'Select date',
    minDate: '',
    maxDate: '',
    variant: 'admin',
    align: 'left',
    disabled: false,
  }
)

const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void
}>()

const isOpen = ref(false)
const wrapperRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement>()
const calendarId = useId()
const calendarRef = ref<HTMLElement>()
const focusedDay = ref('')

function parseIsoDate(iso?: string): Date | null {
  if (!iso) return null
  const [y, m, d] = iso.split('-').map(Number)
  if (
    y === undefined ||
    m === undefined ||
    d === undefined ||
    Number.isNaN(y) ||
    Number.isNaN(m) ||
    Number.isNaN(d)
  ) {
    return null
  }
  return new Date(y, m - 1, d)
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

function formatDisplayDate(iso: string): string {
  const d = parseIsoDate(iso)
  if (!d) return ''
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

const seedDate = parseIsoDate(props.modelValue) || parseIsoDate(props.minDate) || new Date()
const viewYear = ref(seedDate.getFullYear())
const viewMonth = ref(seedDate.getMonth())

watch(
  () => props.modelValue,
  (val) => {
    const parsed = parseIsoDate(val)
    if (parsed) {
      viewYear.value = parsed.getFullYear()
      viewMonth.value = parsed.getMonth()
    }
  }
)

watch(
  () => props.minDate,
  (minVal) => {
    const minD = parseIsoDate(minVal)
    const curD = parseIsoDate(props.modelValue)
    if (minD && curD && curD < minD) {
      emit('update:modelValue', formatIsoDate(minD))
    }
  }
)

const monthHeading = computed(() =>
  new Date(viewYear.value, viewMonth.value, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  })
)

const prevMonth = () => {
  if (viewMonth.value === 0) {
    viewMonth.value = 11
    viewYear.value -= 1
  } else {
    viewMonth.value -= 1
  }
}

const nextMonth = () => {
  if (viewMonth.value === 11) {
    viewMonth.value = 0
    viewYear.value += 1
  } else {
    viewMonth.value += 1
  }
}

interface DayCell {
  iso: string
  day: number
  inMonth: boolean
  isToday: boolean
  isSelected: boolean
  disabled: boolean
}

const daysGrid = computed<DayCell[]>(() => {
  const year = viewYear.value
  const month = viewMonth.value
  const firstWeekday = new Date(year, month, 1).getDay()
  const totalDays = new Date(year, month + 1, 0).getDate()
  const prevMonthDays = new Date(year, month, 0).getDate()

  const todayIso = props.referenceDate || formatIsoDate(new Date())
  const minIso = props.minDate || ''
  const maxIso = props.maxDate || ''
  const cells: DayCell[] = []

  const isBlocked = (iso: string) =>
    Boolean((minIso && iso < minIso) || (maxIso && iso > maxIso))

  for (let i = firstWeekday - 1; i >= 0; i--) {
    const day = prevMonthDays - i
    const iso = formatIsoDate(new Date(year, month - 1, day))
    cells.push({
      iso,
      day,
      inMonth: false,
      isToday: iso === todayIso,
      isSelected: iso === props.modelValue,
      disabled: isBlocked(iso),
    })
  }

  for (let day = 1; day <= totalDays; day++) {
    const iso = formatIsoDate(new Date(year, month, day))
    cells.push({
      iso,
      day,
      inMonth: true,
      isToday: iso === todayIso,
      isSelected: iso === props.modelValue,
      disabled: isBlocked(iso),
    })
  }

  const trailing = 42 - cells.length
  for (let day = 1; day <= trailing; day++) {
    const iso = formatIsoDate(new Date(year, month + 1, day))
    cells.push({
      iso,
      day,
      inMonth: false,
      isToday: iso === todayIso,
      isSelected: iso === props.modelValue,
      disabled: isBlocked(iso),
    })
  }

  return cells
})

// focus one enabled date when opening and let the arrow keys move between dates.
async function focusDate(iso: string) {
  focusedDay.value = iso
  await nextTick()
  calendarRef.value?.querySelector<HTMLButtonElement>(`[data-day="${iso}"]`)?.focus()
}

const toggleOpen = () => {
  if (props.disabled) return
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    const day = daysGrid.value.find(cell => cell.isSelected && !cell.disabled)
      || daysGrid.value.find(cell => cell.inMonth && !cell.disabled)
    if (day) void focusDate(day.iso)
  }
}

const tabbableDay = computed(() =>
  daysGrid.value.find(cell => cell.iso === focusedDay.value && !cell.disabled)?.iso
  || daysGrid.value.find(cell => !cell.disabled)?.iso,
)

function moveDay(event: KeyboardEvent, iso: string) {
  const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[event.key]
  if (!offset) return
  event.preventDefault()
  const date = parseIsoDate(iso)
  if (!date) return
  date.setDate(date.getDate() + offset)
  const next = formatIsoDate(date)
  if ((props.minDate && next < props.minDate) || (props.maxDate && next > props.maxDate)) return
  viewYear.value = date.getFullYear()
  viewMonth.value = date.getMonth()
  void focusDate(next)
}

function closeCalendar() {
  isOpen.value = false
  triggerRef.value?.focus()
}

const selectDay = (cell: DayCell) => {
  if (cell.disabled) return
  emit('update:modelValue', cell.iso)
  closeCalendar()
}

const selectToday = () => {
  const now = new Date()
  const todayIso = props.referenceDate || formatIsoDate(now)
  const minIso = props.minDate || ''
  const targetIso = minIso && todayIso < minIso ? minIso : todayIso
  if (props.maxDate && targetIso > props.maxDate) return
  const targetDate = parseIsoDate(targetIso) || now
  viewYear.value = targetDate.getFullYear()
  viewMonth.value = targetDate.getMonth()
  emit('update:modelValue', targetIso)
  closeCalendar()
}

const clearDate = () => {
  emit('update:modelValue', '')
  closeCalendar()
}

const handleClickOutside = (event: MouseEvent) => {
  if (wrapperRef.value && !wrapperRef.value.contains(event.target as Node)) {
    isOpen.value = false
  }
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && isOpen.value) {
    closeCalendar()
  }
}

onMounted(() => {
  document.addEventListener('click', handleClickOutside)
  document.addEventListener('keydown', handleKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('click', handleClickOutside)
  document.removeEventListener('keydown', handleKeydown)
})

const weekdays = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

// retain the compact and photo variants for existing booking panels
const triggerClass = computed(() => {
  if (props.variant === 'pill') {
    return 'w-full flex items-center justify-between gap-2 text-left cursor-pointer focus:outline-none'
  }
  if (props.variant === 'glass') {
    return 'w-full flex items-center justify-between gap-3 rounded-xl sm:rounded-2xl bg-black/25 border border-white/15 px-4 py-3 sm:py-3.5 text-left text-white transition-all hover:border-white/30 hover:bg-black/35 focus:border-[#D4AF37] focus:outline-none backdrop-blur-md cursor-pointer'
  }
  return 'resort-field w-full flex items-center justify-between gap-2 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-left text-sm text-slate-900 transition hover:border-[#1D3527] focus:border-[#1D3527] focus:outline-none cursor-pointer'
})
</script>

<template>
  <div ref="wrapperRef" class="relative select-none">
    <button
      ref="triggerRef"
      type="button"
      :disabled="disabled"
      :aria-expanded="isOpen"
      :aria-controls="isOpen ? calendarId : undefined"
      :aria-label="label ? `${label}: ${modelValue ? formatDisplayDate(modelValue) : placeholder}` : undefined"
      @click="toggleOpen"
      :class="[triggerClass, disabled ? 'opacity-50 cursor-not-allowed' : '']"
    >
      <div class="min-w-0 flex-1">
        <span
          v-if="label && variant === 'pill'"
          class="block text-[10px] uppercase tracking-wider text-neutral-500 font-bold mb-0.5"
        >
          {{ label }}
        </span>
        <span
          :class="[
            'block truncate',
            variant === 'pill'
              ? modelValue
                ? 'text-xs font-semibold text-neutral-900'
                : 'text-xs font-medium text-neutral-400'
              : variant === 'glass'
                ? modelValue
                  ? 'text-sm sm:text-base font-medium text-white'
                  : 'text-sm sm:text-base text-white/45'
                : modelValue
                  ? 'text-sm font-medium text-slate-900'
                  : 'text-sm text-slate-400'
          ]"
        >
          {{ modelValue ? formatDisplayDate(modelValue) : placeholder }}
        </span>
      </div>

      <svg
        :class="[
          'h-4 w-4 shrink-0 transition-colors',
          variant === 'pill'
            ? 'text-[#4e733c]'
            : variant === 'glass'
              ? 'text-[#D4AF37]'
              : 'text-slate-500'
        ]"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        stroke-width="1.8"
      >
        <path
          stroke-linecap="round"
          stroke-linejoin="round"
          d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
        />
      </svg>
    </button>

    <!-- Luxury Resort Calendar Popover -->
    <Transition
      enter-active-class="motion-safe:transition motion-safe:duration-150 ease-out"
      enter-from-class="opacity-0 translate-y-1 scale-95"
      enter-to-class="opacity-100 translate-y-0 scale-100"
      leave-active-class="motion-safe:transition motion-safe:duration-100 ease-in"
      leave-from-class="opacity-100 translate-y-0 scale-100"
      leave-to-class="opacity-0 translate-y-1 scale-95"
    >
      <div
        v-if="isOpen"
        :id="calendarId"
        ref="calendarRef"
        role="group"
        :aria-label="label ? `${label} calendar` : 'Calendar'"
        :class="[
          'absolute top-full z-[1060] mt-2.5 w-[min(296px,calc(100vw-2.5rem))] sm:w-80 rounded-2xl border border-[#D4AF37]/35 bg-[#121f17]/95 p-4 text-white shadow-2xl backdrop-blur-xl',
          align === 'right' ? 'right-0' : 'left-0'
        ]"
      >
        <!-- Header -->
        <div class="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
          <span aria-live="polite" class="font-serif text-sm font-bold tracking-wide text-[#D4AF37]">
            {{ monthHeading }}
          </span>

          <div class="flex items-center gap-1">
            <button
              type="button"
              @click="prevMonth"
              aria-label="Previous month"
              class="flex h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-[#D4AF37] transition cursor-pointer"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15 19l-7-7 7-7" />
              </svg>
            </button>
            <button
              type="button"
              @click="nextMonth"
              aria-label="Next month"
              class="flex h-7 w-7 items-center justify-center rounded-lg text-white/80 hover:bg-white/10 hover:text-[#D4AF37] transition cursor-pointer"
            >
              <svg class="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 5l7 7-7 7" />
              </svg>
            </button>
          </div>
        </div>

        <!-- Weekdays -->
        <div class="mb-1 grid grid-cols-7 text-center text-[11px] font-semibold tracking-wider text-white/50">
          <div aria-hidden="true" v-for="(wd, idx) in weekdays" :key="`${wd}-${idx}`" class="py-1">
            {{ wd }}
          </div>
        </div>

        <!-- Days Grid -->
        <div class="grid grid-cols-7 gap-1 text-center text-xs">
          <button
            v-for="cell in daysGrid"
            :key="cell.iso"
            type="button"
            :disabled="cell.disabled"
            :aria-label="formatDisplayDate(cell.iso)"
            :aria-pressed="cell.isSelected"
            :data-day="cell.iso"
            :tabindex="cell.iso === tabbableDay ? 0 : -1"
            @keydown="moveDay($event, cell.iso)"
            @click="selectDay(cell)"
            :class="[
              'h-8 w-full rounded-lg font-medium transition flex items-center justify-center',
              cell.disabled ? 'text-white/20 cursor-not-allowed' : 'cursor-pointer',
              cell.isSelected
                ? 'bg-[#D4AF37] text-black font-bold shadow-sm'
                : rangeStart && rangeEnd && cell.iso >= rangeStart && cell.iso <= rangeEnd
                  ? 'bg-[#D4AF37]/25 text-white'
                  : cell.isToday
                  ? 'border border-[#D4AF37]/80 text-[#D4AF37]'
                  : cell.inMonth
                    ? 'text-white hover:bg-white/10'
                    : 'text-white/30 hover:bg-white/5'
            ]"
          >
            {{ cell.day }}
          </button>
        </div>

        <!-- Footer -->
        <div class="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs font-semibold">
          <button
            type="button"
            @click="clearDate"
            class="text-white/60 hover:text-white transition cursor-pointer"
          >
            Clear
          </button>
          <button
            type="button"
            @click="selectToday"
            class="text-[#D4AF37] hover:underline transition cursor-pointer"
          >
            {{ minDate && minDate > (referenceDate || formatIsoDate(new Date())) ? 'Earliest date' : 'Today' }}
          </button>
        </div>
      </div>
    </Transition>
  </div>
</template>
