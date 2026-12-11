// app/composables/useRooms.ts
import type { Room } from '~/types/room'

export const useRooms = () => {
  const api = useApi()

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

    try {
      availabilityStatus.value = 'checking'

      const response = await api.checkAvailability(
        roomId,
        checkIn,
        checkOut
      )

      availability.value = response
      availabilityStatus.value = Boolean(response?.available)
        ? 'available'
        : 'unavailable'

      return response
    } catch (error) {
      availabilityStatus.value = 'error'
      throw error
    }
  }

  const resetAvailability = () => {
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
