// app/composables/useBooking.ts
import { reactive, ref, computed, watch, onMounted, onUnmounted } from 'vue'
import type { Room } from '~/types/room'
import type { BookingPayload } from '~/types/booking'

export type PaymentMethod = 'bakong_khqr' | 'bank_transfer' | 'pay_at_resort'

export interface BookingAddOn {
  id: string
  label: string
  price: number
  leadTime: string
  seasonal?: boolean
  description: string
}

export interface SubmitBookingOptions {
  extraAmount?: number
  extraNotes?: string
  allowCartOnly?: boolean
}

export const BOOKING_ADDONS: BookingAddOn[] = [
  {
    id: 'bbq',
    label: 'Mountain Sunset BBQ Set (2 Pax)',
    price: 18,
    leadTime: 'Order 3h ahead',
    description: 'Grilled meats, organic farm vegetables, house sauce & drinks for 2.',
  },
  {
    id: 'breakfast',
    label: 'Morning Cloud Breakfast Set (2 Pax)',
    price: 8,
    leadTime: 'Order 1 day ahead',
    description: 'Warm morning breakfast, hot coffee or tea, and fresh seasonal fruit.',
  },
  {
    id: 'fruit',
    label: 'Golden Milk Fruit Basket',
    price: 12,
    leadTime: 'Order 2h ahead',
    seasonal: true,
    description: '100% natural Samlot Golden Milk Fruit freshly picked + orchard walk.',
  },
  {
    id: 'romantic',
    label: 'Romantic / Anniversary Floral Setup',
    price: 25,
    leadTime: 'Order 24h ahead',
    description: 'Fresh flowers, candlelight, and photo setup for birthdays or proposals.',
  },
]

const toLocalIso = (d: Date) => {
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export const useBooking = () => {
  const route = useRoute()
  const { getRooms, checkAvailability, createGuestBooking, getGuestCheckout, verifyBookingPayment, updateBookingPayment } = useApi()

  const { data: rooms } = useAsyncData<Room[]>(
    'booking-rooms',
    async () => {
      try {
        const res: any = await getRooms()
        return Array.isArray(res) ? res : (res?.results || [])
      } catch {
        return []
      }
    },
    { default: () => [] }
  )

  const initialAddOns = typeof route.query.addons === 'string'
    ? route.query.addons
        .split(',')
        .map((id) => id.trim())
        .filter((id) => BOOKING_ADDONS.some((item) => item.id === id))
    : []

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
    addons: initialAddOns as string[],
    paymentMethod: 'bakong_khqr' as PaymentMethod,
    paymentReference: '',
  })

  const rawGuests = typeof route.query.guests === 'string' ? route.query.guests.trim() : ''
  if (rawGuests === '1 Adult') {
    form.adults = 1
    form.children = 0
  } else if (rawGuests === 'Family (2A + 2C)') {
    form.adults = 2
    form.children = 2
  } else if (/^\d+$/.test(rawGuests)) {
    form.adults = Math.max(1, Number(rawGuests))
  }

  const toggleAddOn = (id: string) => {
    if (form.addons.includes(id)) {
      form.addons = form.addons.filter((item) => item !== id)
    } else {
      form.addons = [...form.addons, id]
    }
  }

  const errors = reactive<Record<string, string>>({})
  const status = ref<'idle' | 'sending' | 'awaiting_payment' | 'sent' | 'error'>('idle')
  const serverError = ref('')
  const available = ref<boolean | null>(null)
  const remainingUnits = ref<number | null>(null)
  const availabilityMessage = ref('')
  const bookingCode = ref('')
  const activeBooking = ref<any>(null)
  const isCheckingPayment = ref(false)
  const paymentMessage = ref('')

  let pollTimer: ReturnType<typeof setInterval> | null = null

  const stopPaymentPolling = () => {
    if (pollTimer) {
      clearInterval(pollTimer)
      pollTimer = null
    }
  }

  const selectedRoom = computed(() =>
    rooms.value.find((r) => r.name === form.room || r.slug === form.room) || null
  )

  const nights = computed(() => {
    if (!form.checkIn || !form.checkOut) return 0
    const start = new Date(`${form.checkIn}T00:00:00`)
    const end = new Date(`${form.checkOut}T00:00:00`)
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 0
    const diff = Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    return diff > 0 ? diff : 0
  })

  const rate = computed(() => {
    return selectedRoom.value ? Number(selectedRoom.value.price_per_night) : 0
  })

  const roomSubtotal = computed(() => {
    return nights.value * rate.value
  })

  const selectedAddOnItems = computed(() =>
    BOOKING_ADDONS.filter((item) => form.addons.includes(item.id))
  )

  const addonsTotal = computed(() =>
    selectedAddOnItems.value.reduce((sum, item) => sum + item.price, 0)
  )

  const total = computed(() => {
    return Number((roomSubtotal.value + addonsTotal.value).toFixed(2))
  })

  let availabilityRequestId = 0

  watch(
    () => [selectedRoom.value?.id, form.checkIn, form.checkOut],
    async ([roomId, checkIn, checkOut]) => {
      const currentId = ++availabilityRequestId
      available.value = null
      remainingUnits.value = null
      availabilityMessage.value = ''
      if (!roomId || !checkIn || !checkOut || nights.value <= 0) return

      try {
        const res = await checkAvailability(Number(roomId), String(checkIn), String(checkOut))
        if (currentId !== availabilityRequestId) return
        available.value = res.available
        remainingUnits.value = res.remaining_units
        availabilityMessage.value = res.message
      } catch {
        if (currentId !== availabilityRequestId) return
        available.value = null
      }
    },
    { immediate: import.meta.client }
  )

  const validate = (allowCartOnly = false) => {
    Object.keys(errors).forEach((key) => delete errors[key])

    const hasRoom = Boolean(selectedRoom.value)
    if (!hasRoom && !allowCartOnly) {
      errors.room = 'Please select a room.'
    }

    if (hasRoom) {
      if (!form.checkIn) {
        errors.checkIn = 'Please select a check-in date.'
      }
      if (!form.checkOut) {
        errors.checkOut = 'Please select a check-out date.'
      } else if (form.checkIn && nights.value <= 0) {
        errors.checkOut = 'Check-out must be after check-in.'
      }
      if (available.value === false) {
        errors.room = 'This room is not available for the selected dates.'
      }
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

    return Object.keys(errors).length === 0
  }

  const verifyPaymentNow = async () => {
    if (!bookingCode.value || isCheckingPayment.value) return
    isCheckingPayment.value = true
    try {
      const updated: any = await verifyBookingPayment(bookingCode.value)
      activeBooking.value = updated
      if (updated?.payment_status === 'paid') {
        stopPaymentPolling()
        status.value = 'sent'
      } else {
        paymentMessage.value = 'Payment not settled yet. Scan the KHQR code and check again.'
      }
    } catch (error: any) {
      if (error?.statusCode === 404) stopPaymentPolling()
      paymentMessage.value = error?.statusCode === 404 ? 'Your checkout session has ended.' : 'Unable to verify payment right now.'
    } finally {
      isCheckingPayment.value = false
    }
  }

  const startPaymentPolling = () => {
    stopPaymentPolling()
    pollTimer = setInterval(() => {
      verifyPaymentNow()
    }, 5000)
  }

  const submitTransferReference = async () => {
    if (!bookingCode.value) return
    if (!form.paymentReference.trim()) {
      paymentMessage.value = 'Please enter your bank transaction reference number.'
      return
    }
    isCheckingPayment.value = true
    try {
      const updated: any = await updateBookingPayment(bookingCode.value, {
        payment_method: 'bank_transfer',
        payment_reference: form.paymentReference.trim(),
      })
      activeBooking.value = updated
      status.value = 'sent'
    } catch {
      paymentMessage.value = 'Failed to submit payment reference.'
    } finally {
      isCheckingPayment.value = false
    }
  }

  const switchPaymentMethod = async (method: PaymentMethod) => {
    form.paymentMethod = method
    paymentMessage.value = ''
    if (!bookingCode.value) return

    isCheckingPayment.value = true
    try {
      const updated: any = await updateBookingPayment(bookingCode.value, {
        payment_method: method,
      })
      activeBooking.value = updated
      if (method === 'bakong_khqr') {
        startPaymentPolling()
      } else {
        stopPaymentPolling()
      }
      if (method === 'pay_at_resort') {
        status.value = 'sent'
      }
    } catch {
      paymentMessage.value = 'Unable to switch payment method right now.'
    } finally {
      isCheckingPayment.value = false
    }
  }

  const submit = async (options?: SubmitBookingOptions) => {
    serverError.value = ''
    paymentMessage.value = ''
    if (status.value === 'sending') return

    const allowCartOnly = Boolean(options?.allowCartOnly)
    if (!validate(allowCartOnly)) return
    if (!selectedRoom.value && !allowCartOnly) return

    const fallbackRoomId = rooms.value[0]?.id ?? 0
    const accommodationId = selectedRoom.value ? selectedRoom.value.id : fallbackRoomId
    if (!accommodationId) {
      serverError.value = 'Please select a stay option.'
      status.value = 'error'
      return
    }

    const today = new Date()
    const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
    const effectiveCheckIn = form.checkIn || toLocalIso(today)
    const effectiveCheckOut = form.checkOut || (form.checkIn ? form.checkIn : toLocalIso(tomorrow))

    const finalTotal = Number(
      (total.value + (Number(options?.extraAmount) || 0)).toFixed(2)
    )

    status.value = 'sending'
    try {
      const addOnsNote = selectedAddOnItems.value.length
        ? `Selected Add-ons: ${selectedAddOnItems.value
            .map((item) => `${item.label} (+$${item.price})`)
            .join(', ')}`
        : ''

      const combinedNotes = [
        !selectedRoom.value && form.room ? `Order Type: ${form.room}` : '',
        addOnsNote,
        options?.extraNotes?.trim() || '',
        form.notes.trim(),
      ]
        .filter(Boolean)
        .join('\n\n')

      const payload: BookingPayload & {
        accommodation_type: number
        total_amount?: number
        payment_method?: PaymentMethod
      } = {
        accommodation_type: accommodationId,
        check_in: effectiveCheckIn,
        check_out: effectiveCheckOut,
        adults: form.adults,
        children: form.children,
        total_amount: finalTotal,
        payment_method: form.paymentMethod,
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        nationality: form.nationality.trim(),
        notes: combinedNotes,
      }

      const res: any = await createGuestBooking(payload)
      bookingCode.value = res.booking_code
      activeBooking.value = res

      if (form.paymentMethod === 'pay_at_resort') {
        status.value = 'sent'
      } else {
        status.value = 'awaiting_payment'
        if (form.paymentMethod === 'bakong_khqr') {
          startPaymentPolling()
        }
      }
    } catch (err: any) {
      const details = err?.data?.data
      serverError.value =
        details?.detail ||
        details?.check_out?.[0] ||
        details?.adults?.[0] ||
        details?.accommodation_type?.[0] ||
        'Unable to submit your reservation. Please try again.'
      status.value = 'error'
    }
  }

  const reset = () => {
    stopPaymentPolling()
    status.value = 'idle'
    serverError.value = ''
    paymentMessage.value = ''
    bookingCode.value = ''
    activeBooking.value = null
    form.paymentReference = ''
    form.addons = []
    available.value = null
    remainingUnits.value = null
    availabilityMessage.value = ''
    Object.keys(errors).forEach((key) => delete errors[key])
  }

  // resume an active payment in the same browser after a refresh.
  onMounted(async () => {
    if (route.query.fromCartOrder === '1') return
    try {
      const saved: any = await getGuestCheckout()
      if (status.value !== 'idle' || saved.status !== 'pending' || saved.payment_status === 'paid') return
      if (saved.payment_method === 'pay_at_resort') return
      bookingCode.value = saved.booking_code
      activeBooking.value = saved
      form.paymentMethod = saved.payment_method
      status.value = 'awaiting_payment'
      if (saved.payment_method === 'bakong_khqr') startPaymentPolling()
    } catch {
      // a missing or expired session leaves the booking form available.
    }
  })

  onUnmounted(() => {
    stopPaymentPolling()
  })

  return {
    form,
    rooms,
    bookingAddOns: BOOKING_ADDONS,
    selectedAddOnItems,
    toggleAddOn,
    errors,
    status,
    serverError,
    available,
    remainingUnits,
    availabilityMessage,
    nights,
    rate,
    roomSubtotal,
    addonsTotal,
    total,
    bookingCode,
    activeBooking,
    isCheckingPayment,
    paymentMessage,
    verifyPaymentNow,
    submitTransferReference,
    switchPaymentMethod,
    reset,
    submit,
  }
}
