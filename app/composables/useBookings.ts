// app/composables/useBooking.ts
import type { Room } from '~/types/room'
import type { Booking, BookingPayload } from '~/types/booking'

export const useBooking = () => {
  const route = useRoute()
  const { getRooms, checkAvailability, createBooking } = useApi()

  const { data: rooms } = useAsyncData<Room[]>(
    'booking-rooms',
    () => getRooms(),
    { default: () => [] }
  )

  const form = reactive({
    room: (route.query.room as string) || '',
    checkIn: (route.query.checkIn as string) || '',
    checkOut: (route.query.checkOut as string) || '',
    adults: 2,
    children: 0,
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    nationality: '',
    notes: '',
  })

  if (route.query.guests === '1 Adult') {
    form.adults = 1
    form.children = 0
  } else if (route.query.guests === 'Family (2A + 2C)') {
    form.adults = 2
    form.children = 2
  }

  const errors = reactive<Record<string, string>>({})
  const status = ref<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const serverError = ref('')
  const available = ref<boolean | null>(null)
  const bookingCode = ref('')

  const selectedRoom = computed(() =>
    rooms.value.find((r) => r.name === form.room || r.slug === form.room) || null
  )

  const nights = computed(() => {
    if (!form.checkIn || !form.checkOut) return 0
    const start = new Date(form.checkIn)
    const end = new Date(form.checkOut)
    const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    return diff > 0 ? diff : 0
  })

  const rate = computed(() => {
    return selectedRoom.value ? Number(selectedRoom.value.price_per_night) : 0
  })

  const total = computed(() => {
    return nights.value * rate.value
  })

  let availabilityRequestId = 0

  watch(
    () => [selectedRoom.value?.id, form.checkIn, form.checkOut],
    async ([roomId, checkIn, checkOut]) => {
      available.value = null
      if (!roomId || !checkIn || !checkOut || nights.value <= 0) return

      const currentId = ++availabilityRequestId
      try {
        const res: any = await checkAvailability(Number(roomId), String(checkIn), String(checkOut))
        if (currentId !== availabilityRequestId) return
        available.value = Boolean(res?.available)
      } catch {
        if (currentId !== availabilityRequestId) return
        available.value = null
      }
    }
  )

  const validate = () => {
    Object.keys(errors).forEach((key) => delete errors[key])

    if (!form.room || !selectedRoom.value) {
      errors.room = 'Please select a room.'
    }
    if (!form.checkIn) {
      errors.checkIn = 'Please select a check-in date.'
    }
    if (!form.checkOut) {
      errors.checkOut = 'Please select a check-out date.'
    } else if (form.checkIn && nights.value <= 0) {
      errors.checkOut = 'Check-out must be after check-in.'
    }
    if (form.adults < 1) {
      errors.adults = 'At least one adult is required.'
    } else if (selectedRoom.value && form.adults > selectedRoom.value.max_adults) {
      errors.adults = `Maximum ${selectedRoom.value.max_adults} adults allowed for this room.`
    }
    if (form.children < 0) {
      errors.children = 'Children count cannot be negative.'
    } else if (selectedRoom.value && form.children > selectedRoom.value.max_children) {
      errors.children = `Maximum ${selectedRoom.value.max_children} children allowed for this room.`
    }
    if (!form.firstName.trim()) {
      errors.firstName = 'First name is required.'
    }
    if (!form.lastName.trim()) {
      errors.lastName = 'Last name is required.'
    }
    if (!form.phone.trim()) {
      errors.phone = 'Phone number is required.'
    }
    if (available.value === false) {
      errors.room = 'This room is not available for the selected dates.'
    }

    return Object.keys(errors).length === 0
  }

  const submit = async () => {
    serverError.value = ''
    if (status.value === 'sending') return
    if (!validate() || !selectedRoom.value) return

    status.value = 'sending'
    try {
      const payload: BookingPayload & { accommodation_type: number; total_amount?: number } = {
        accommodation_type: selectedRoom.value.id,
        check_in: form.checkIn,
        check_out: form.checkOut,
        adults: form.adults,
        children: form.children,
        total_amount: total.value,
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        nationality: form.nationality.trim(),
        notes: form.notes.trim(),
      }

      const res = (await createBooking(payload as BookingPayload)) as Booking
      bookingCode.value = res.booking_code
      status.value = 'sent'
    } catch (err: any) {
      serverError.value =
        err?.data?.detail ||
        err?.data?.check_out?.[0] ||
        err?.data?.adults?.[0] ||
        err?.data?.accommodation_type?.[0] ||
        'Unable to submit your reservation. Please try again.'
      status.value = 'error'
    }
  }

  const reset = () => {
    status.value = 'idle'
    serverError.value = ''
    bookingCode.value = ''
    available.value = null
    Object.keys(errors).forEach((key) => delete errors[key])
  }

  return {
    form,
    rooms,
    errors,
    status,
    serverError,
    available,
    nights,
    rate,
    total,
    bookingCode,
    reset,
    submit,
  }
}