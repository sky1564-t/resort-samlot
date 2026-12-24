<script setup lang="ts">
import type { Room } from '~/types/room'

const props = defineProps<{ room: Room, expandable?: boolean }>()
const { t, msg } = useResortLanguage()

const icons = {
  guests: 'M14 21v-2a5 5 0 0 0-5-5H7a5 5 0 0 0-5 5v2M8 3a4 4 0 1 1 0 8 4 4 0 1 1 0-8M16 4a4 4 0 0 1 0 7.5M17 14a5 5 0 0 1 5 5v2',
  bed: 'M3 6v14m18 0v-7a4 4 0 0 0-4-4h-4v6M3 15h18M8 8a2.5 2.5 0 1 1 0 5 2.5 2.5 0 1 1 0-5',
  area: 'M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6M8 16l8-8m-4 0h4v4m-4 4H8v-4',
  wifi: 'M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0M8 16a6 6 0 0 1 8 0M12 20h.01',
  view: 'M2 19 10 5l5 9 3-5 5 10zM7 10l3 2 2-2',
  breakfast: 'M4 7h13v6a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6zM17 8h2a3 3 0 0 1 0 6h-2M2 21h18M8 2v2m5-2v2',
  other: 'm4 12 5 5L20 6',
}

// keep adult and child limits distinct and show only amenities supplied by the listing
function features(room: Room) {
  const facts: { icon: keyof typeof icons, text: string }[] = []
  const { max_adults: adults, max_children: children } = room
  const capacity = []
  if (adults) capacity.push(t(adults + (adults === 1 ? ' adult' : ' adults'), 'មនុស្សធំ ' + adults))
  if (children || (props.expandable && children === 0)) capacity.push(t(children + (children === 1 ? ' child' : ' kids'), 'កុមារ ' + children))
  if (capacity.length) facts.push({ icon: 'guests', text: capacity.join(' + ') })
  if (room.bed_type) facts.push({ icon: 'bed', text: room.bed_type.toLowerCase() === 'king bed' ? t('King bed', 'គ្រែធំ King') : room.bed_type })
  if (room.size_sqm) facts.push({ icon: 'area', text: room.size_sqm + ' m²' })
  const split = facts.length
  for (const text of Array.isArray(room.amenities) ? room.amenities : []) {
    if (!text?.trim()) continue
    switch (text.trim().toLowerCase()) {
      case 'free wifi': facts.push({ icon: 'wifi', text: t('Free WiFi', 'វ៉ាយហ្វាយឥតគិតថ្លៃ') }); break
      case 'wifi': facts.push({ icon: 'wifi', text: 'WiFi' }); break
      case 'mountain view': facts.push({ icon: 'view', text: t('Mountain view', 'ទេសភាពភ្នំ') }); break
      case 'breakfast': facts.push({ icon: 'breakfast', text: t('Breakfast', 'អាហារពេលព្រឹក') }); break
      default: facts.push({ icon: 'other', text })
    }
  }
  return { facts, split }
}

// separate extra amenities only on the stays page
const listing = computed(() => features(props.room))
</script>

<template>
  <div class="room-facts">
    <ul>
      <li v-for="(fact, index) in listing.facts.slice(0, expandable ? listing.split : undefined)" :key="index">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[fact.icon]" /></svg>
        <span :lang="contentLanguage(fact.text)">{{ fact.text }}</span>
      </li>
    </ul>
    <details v-if="expandable && listing.facts.length > listing.split">
      <summary class="cursor-pointer text-sm font-medium">{{ msg('Amenities') }}</summary>
      <ul>
        <li v-for="(fact, index) in listing.facts.slice(listing.split)" :key="index">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="icons[fact.icon]" /></svg>
          <span :lang="contentLanguage(fact.text)">{{ fact.text }}</span>
        </li>
      </ul>
    </details>
  </div>
</template>

<style scoped>
.room-facts { container-type:inline-size; margin:16px 0 20px }
.room-facts span { min-width:0; overflow-wrap:anywhere }
details { margin-top:12px }
details ul { margin-top:10px }
ul { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px 12px; margin:0 }
li { display:flex; align-items:flex-start; gap:8px; font-size:clamp(13px,3.6cqw,15px); line-height:1.55; color:var(--resort-ink) }
svg { flex:none; width:18px; height:18px; fill:none; stroke:currentColor; stroke-width:1.65; stroke-linecap:round; stroke-linejoin:round }
li svg { color:var(--resort-botanical); margin-top:2px }
@container (max-width:350px) {
  li { gap:5px }
  ul { column-gap:6px }
  li svg { width:16px; height:16px }
}
</style>
