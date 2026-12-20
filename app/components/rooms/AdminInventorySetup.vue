<script setup lang="ts">
import type { Room } from '~/types/room'

const { room } = defineProps<{ room: Room }>()
const emit = defineEmits<{ close: []; updated: [] }>()
const { client } = useApi()
const endpoint = `/rooms/accommodations/${room.id}/inventory-setup/`

interface InventorySetup {
  declared_count: number
  active_count: number
  enabled: boolean
  published: boolean
  units: { id: number; unit_number: string; is_active: boolean; status: string }[]
  legacy_count: number
  legacy_bookings: { id: number; booking_code: string; check_in: string; check_out: string }[]
  can_manage: boolean
  can_add_unit: boolean
  can_assign: boolean
}

const inventory = ref<InventorySetup>()
const unitNumber = ref('')
const assignments = reactive<Record<number, number | ''>>({})
const pending = ref(true)
const error = ref('')
const feedback = ref('')
const canEnable = computed(() => inventory.value && inventory.value.can_manage && inventory.value.active_count > 0
  && inventory.value.declared_count === inventory.value.units.length
  && (!inventory.value.legacy_count || inventory.value.can_assign))

// load the staff-only inventory report for this listing.
async function load() {
  pending.value = true
  error.value = ''
  try {
    inventory.value = await client<InventorySetup>(endpoint)
  } catch (cause: unknown) {
    const response = cause as { statusCode?: number }
    error.value = response.statusCode === 403 ? 'You do not have permission to view physical inventory.' : 'Inventory could not be loaded.'
  } finally {
    pending.value = false
  }
}

// submit the selected inventory action and replace the report with the server result.
async function save(operation: 'add_unit' | 'enable' | 'disable') {
  if (pending.value) return
  pending.value = true
  error.value = ''
  feedback.value = ''
  try {
    inventory.value = await client<InventorySetup>(endpoint, {
      method: 'POST',
      body: operation === 'add_unit' ? { operation, unit_number: unitNumber.value.trim() }
        : operation === 'enable' ? { operation, assignments: Object.entries(assignments)
          .filter(([, unit]) => unit !== '').map(([booking, unit]) => ({ booking_id: Number(booking), unit_id: unit })) }
          : { operation },
    })
    if (operation === 'add_unit') unitNumber.value = ''
    if (operation === 'enable') Object.keys(assignments).forEach(id => delete assignments[Number(id)])
    feedback.value = operation === 'add_unit' ? 'Physical unit added.'
      : operation === 'enable' ? 'Online inventory enabled.' : 'Online inventory paused. Existing reservations are retained.'
    emit('updated')
  } catch (cause: unknown) {
    const response = cause as { data?: { detail?: string; unit_number?: string[] } }
    error.value = response.data?.detail || response.data?.unit_number?.[0] || 'Inventory could not be updated.'
  } finally {
    pending.value = false
  }
}

onMounted(load)
</script>

<template>
  <section aria-label="Physical inventory setup" class="rounded-2xl border border-[#17362D]/15 bg-white p-5 sm:p-6">
    <header class="flex flex-wrap items-start justify-between gap-3 border-b border-[#17362D]/10 pb-4">
      <div>
        <h3 class="font-['Cinzel'] text-xl font-semibold">{{ room.name }}</h3>
        <p class="mt-1 text-sm text-neutral-600">Physical inventory and online booking</p>
      </div>
      <button type="button" class="min-h-11 rounded-lg border px-3 text-sm" @click="emit('close')">Close</button>
    </header>
    <p v-if="error" role="alert" class="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800">{{ error }}</p>
    <p v-if="feedback" role="status" class="mt-4 text-sm font-medium">{{ feedback }}</p>
    <p v-if="pending && !inventory" role="status" class="mt-4 text-sm">Loading inventory…</p>
    <button v-else-if="!inventory" type="button" class="mt-4 min-h-11 text-sm underline" @click="load">Reload inventory</button>

    <div v-if="inventory" class="mt-4 space-y-5">
      <dl class="grid grid-cols-2 gap-3 rounded-lg bg-[#FAF9F6] p-4 text-sm sm:grid-cols-4">
        <div><dt>Declared units</dt><dd class="font-semibold">{{ inventory.declared_count }}</dd></div>
        <div><dt>Registered units</dt><dd class="font-semibold">{{ inventory.units.length }}</dd></div>
        <div><dt>Active units</dt><dd class="font-semibold">{{ inventory.active_count }}</dd></div>
        <div><dt>Online booking</dt><dd class="font-semibold">{{ !inventory.enabled ? 'Needs setup' : inventory.published ? 'Enabled' : 'Listing inactive' }}</dd></div>
      </dl>
      <p v-if="inventory.declared_count !== inventory.units.length" class="text-sm text-amber-900">The declared count must match the registered units. Add missing units or correct the count under Edit.</p>
      <p v-else-if="!inventory.enabled && !inventory.active_count" class="text-sm text-amber-900">At least one physical unit must be active to enable online booking.</p>
      <ul v-if="inventory.units.length" class="divide-y text-sm">
        <li v-for="unit in inventory.units" :key="unit.id" class="flex justify-between gap-3 py-2">
          <span class="break-all font-medium">{{ unit.unit_number }}</span>
          <span class="capitalize">{{ unit.is_active ? unit.status : 'Inactive' }}</span>
        </li>
      </ul>
      <form v-if="inventory.can_add_unit && !inventory.enabled" class="flex flex-wrap items-end gap-2" @submit.prevent="save('add_unit')">
        <label class="min-w-0 grow text-sm font-medium">
          Physical unit identifier
          <input v-model="unitNumber" required maxlength="50" class="mt-1 block min-h-11 w-full rounded-lg border px-3" placeholder="e.g. Yellow Tent 1">
        </label>
        <button type="submit" :disabled="pending || !unitNumber.trim()" class="min-h-11 rounded-lg border px-4 text-sm font-semibold disabled:opacity-50">Add unit</button>
      </form>
      <fieldset v-if="inventory.legacy_count" :disabled="pending" class="space-y-3 border-t pt-4 text-sm">
        <legend class="font-semibold">Existing stays to review ({{ inventory.legacy_count }})</legend>
        <p v-if="!inventory.can_assign">A staff member with booking permissions must review these stays.</p>
        <template v-else>
          <p>Assign an active unit when more than one unit fits. Django checks the full stay before enabling booking.</p>
          <label v-for="booking in inventory.legacy_bookings" :key="booking.id" class="block">
            <span>{{ booking.booking_code }} · {{ booking.check_in }} to {{ booking.check_out }}</span>
            <select v-model="assignments[booking.id]" class="mt-1 block min-h-11 w-full rounded-lg border px-3">
              <option value="">Use the only available unit</option>
              <option v-for="unit in inventory.units.filter(unit => unit.is_active)" :key="unit.id" :value="unit.id">{{ unit.unit_number }}</option>
            </select>
          </label>
        </template>
      </fieldset>
      <div v-if="inventory.can_manage" class="border-t pt-4">
        <button v-if="inventory.enabled" type="button" :disabled="pending" class="min-h-11 rounded-lg border px-4 text-sm font-semibold disabled:opacity-50" @click="save('disable')">Pause online booking</button>
        <button v-else type="button" :disabled="pending || !canEnable" class="min-h-11 rounded-lg bg-[#17362D] px-4 text-sm font-semibold text-white disabled:opacity-50" @click="save('enable')">Enable online booking</button>
      </div>
    </div>
  </section>
</template>
