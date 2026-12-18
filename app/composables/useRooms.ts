// app/composables/useRooms.ts
import type { Room } from '~/types/room'

export const useRooms = () => {
  const api = useApi()
  let requestId = 0

  const availability = ref<{
    available: boolean
    remaining_units: number
    message: string
  } | null>(null)

  const availabilityStatus = ref<
    'idle' | 'checking' | 'available' | 'unavailable' | 'error'
  >('idle')

  const getRooms = async () => {
    return (await api.getRooms()) as Room[]
  }

  const checkAvailability = async (
    roomId: number,
    checkIn: string,
    checkOut: string
  ) => {
    if (!roomId || !checkIn || !checkOut) {
      availabilityStatus.value = 'idle'
      return null
    }

    const current = ++requestId
    try {
      availabilityStatus.value = 'checking'

      const response = await api.checkAvailability(
        roomId,
        checkIn,
        checkOut
      )

      if (current !== requestId) return null
      availability.value = response
      availabilityStatus.value = Boolean(response?.available)
        ? 'available'
        : 'unavailable'

      return response
    } catch (error) {
      if (current === requestId) availabilityStatus.value = 'error'
      throw error
    }
  }

  const resetAvailability = () => {
    requestId++
    availability.value = null
    availabilityStatus.value = 'idle'
  }

  return {
    availability,
    availabilityStatus,
    getRooms,
    checkAvailability,
    resetAvailability,
  }
}
