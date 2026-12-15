// app/composables/useBooking.ts
import { reactive, ref, onMounted, onUnmounted } from 'vue'
import type { Room } from '~/types/room'

export type PaymentMethod = 'bakong_khqr' | 'bank_transfer' | 'pay_at_resort'

export interface BookingAddOn {
  id: string
  label: string
  price: number
  leadTime: string
  seasonal?: boolean
  description: string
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

export const useBooking = () => {
  const route = useRoute()
  const { getRooms, createGuestBooking, getGuestCheckout, verifyBookingPayment, updateBookingPayment } = useApi()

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
  const mustRequote = ref(false)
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

  const validateGuest = () => {
    Object.keys(errors).forEach(key => delete errors[key])
    if (!form.firstName.trim()) errors.firstName = 'First name is required.'
    if (!form.lastName.trim()) errors.lastName = 'Last name is required.'
    if (!form.phone.trim()) errors.phone = 'Phone number is required.'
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

  // submit the accepted quote instead of browser prices or quantities.
  const submit = async (quoteToken: string) => {
    if (status.value === 'sending' || !validateGuest()) return
    serverError.value = ''
    mustRequote.value = false
    paymentMessage.value = ''
    status.value = 'sending'
    try {
      const res = await createGuestBooking({
        quote_token: quoteToken,
        payment_method: form.paymentMethod,
        first_name: form.firstName.trim(),
        last_name: form.lastName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        notes: form.notes.trim(),
      })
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
      const detail = typeof details?.detail === 'string' ? details.detail : ''
      mustRequote.value = detail.startsWith('This quote expired or is invalid.')
        || detail.startsWith('The price or menu changed.')
        || detail.endsWith('Too few rooms remain for this stay.')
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
    toggleAddOn,
    errors,
    status,
    serverError,
    mustRequote,
    bookingCode,
    activeBooking,
    isCheckingPayment,
    paymentMessage,
    verifyPaymentNow,
    submitTransferReference,
    switchPaymentMethod,
    reset,
    submit,
    validateGuest,
  }
}
