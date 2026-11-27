<!-- app/components/home/FeaturedRooms.vue -->
<script setup lang="ts">
import type { Room } from '~/types/room'

const { getRooms } = useApi()

const { data: rooms, pending } = await useAsyncData<Room[]>(
  'home-featured-rooms',
  async () => {
    try {
      const list = await getRooms()
      return Array.isArray(list) ? list.slice(0, 3) : []
    } catch {
      return []
    }
  },
  { default: () => [] }
)

const fallbackRooms = [
  { id: 'fallback-1', name: 'Forest View Suite' },
  { id: 'fallback-2', name: 'Family Villa' },
  { id: 'fallback-3', name: 'Mountain Retreat' },
]

const displayedRooms = computed(() =>
  rooms.value.length ? rooms.value : fallbackRooms
)
</script>

<template>
  <section class="py-24">
    <div class="mx-auto max-w-7xl px-6">
      <h2 class="mb-10 text-center font-['Cinzel'] text-5xl">
        Featured Rooms
      </h2>

      <div v-if="pending" class="grid gap-8 md:grid-cols-3">
        <div v-for="n in 3" :key="n" class="h-24 animate-pulse rounded-3xl bg-neutral-200 p-6" />
      </div>

      <div v-else class="grid gap-8 md:grid-cols-3">
        <NuxtLink
          v-for="room in displayedRooms"
          :key="room.id"
          :to="{ path: '/booking', query: { room: room.name } }"
          class="rounded-3xl bg-white p-6 shadow transition hover:-translate-y-1 hover:shadow-md"
        >
          {{ room.name }}
        </NuxtLink>
      </div>
    </div>
  </section>
</template>