import type { DiningStatus, StaffDiningOrder } from '~/types/dining'
// app/composables/useApi.ts
import type { BookingPayload } from '~/types/booking'
import type { CheckoutConfirmation, StayQuote, StaySelection } from '~/types/quote'
import type { Room } from '~/types/room'
import type { AsyncData, NuxtError, UseFetchOptions } from 'nuxt/app'
import type { FarmFeature } from '~/types/farm'
import type { HeroSection } from '~/types/hero'
import type { GalleryImage } from '~/types/gallery'
import type { Experience } from '~/types/experience'

export interface PaginatedResponse<T> {
  count: number
  next: string | null
  previous: string | null
  results: T[]
}

export interface CustomerOrderRecord {
  id: number | string
  name?: string
  guest_name?: string
  phone?: string
  email?: string
  inquiry?: string
  status?: string
  total_amount?: number | string
  items?: Array<{
    id?: number | string
    name: string
    price: number | string
    quantity: number
    itemType?: string
  }>
  message?: string
  created_at?: string
  [key: string]: any
}

type ListOrPaginated<T> = T[] | PaginatedResponse<T>

function unwrapList<T>(data: ListOrPaginated<T> | null | undefined): T[] {
  if (!data) return []
  if (Array.isArray(data)) return data
  return Array.isArray(data.results) ? data.results : []
}

// share the configured client across public and staff requests
export const useApi = () => {
  let checkoutRetry: { quote: string; key: string } | undefined
  const config = useRuntimeConfig()
  const route = useRoute()
  const accessToken = useCookie<string | null>('access_token')
  const refreshToken = useCookie<string | null>('refresh_token')

  const browserBase = config.public.apiBase.replace(/\/+$/, '')
  const internalBase = import.meta.server ? config.apiInternalBase : ''
  const baseURL = internalBase || browserBase

  const client = $fetch.create({
    baseURL,
    // load the local preview allowlist only while developing
    async onRequest({ request, options }) {
      // only public reads use the preview gateway; never forward account headers
      if (import.meta.dev && config.public.hostedCatalog && !route.path.startsWith('/admin')
        && (options.method || 'GET') === 'GET' && typeof request === 'string'
        && (await import('#shared/catalog')).isCatalogPath(request)) {
        options.baseURL = '/api/catalog'
        options.headers = new Headers({ Accept: 'application/json' })
        options.credentials = 'omit'
        options.retry = 0
        return
      }
      const headers = new Headers(options.headers)
      headers.set('Accept', 'application/json')
      // keep django's absolute media links reachable from the host browser.
      if (internalBase) headers.set('X-Forwarded-Host', new URL(browserBase).host)

      const isFormData = typeof FormData !== 'undefined' && options.body instanceof FormData
      if (!isFormData && !headers.has('Content-Type')) {
        headers.set('Content-Type', 'application/json')
      }

      if (accessToken.value && !headers.has('Authorization')) {
        headers.set('Authorization', `Bearer ${accessToken.value}`)
      }

      options.headers = headers
    },
    async onResponseError({ response }) {
      if (response.status === 401) {
        accessToken.value = null
        refreshToken.value = null
        if (import.meta.client && route.path.startsWith('/admin') && route.path !== '/admin/login') {
          await navigateTo('/admin/login')
        }
      }
    },
  })

  const useApiFetch = <T>(
    url: string | (() => string),
    options: UseFetchOptions<T, T, any, T> = {}
  ): AsyncData<T, NuxtError | undefined> => {
    return useFetch<T>(url, {
      ...options,
      $fetch: client as any,
    } as any) as AsyncData<T, NuxtError | undefined>
  }

  /* Payments */
  const getPayments = (params?: { status?: string; method?: string; reference?: string }) => {
    const query: Record<string, string> = {}
    if (params?.status && params.status !== 'all') query.status = params.status
    if (params?.method && params.method !== 'all') query.method = params.method
    if (params?.reference) query.reference = params.reference
    return client('/payments/', { query })
  }

  const createPayment = (formData: FormData) => {
    return client('/payments/', {
      method: 'POST',
      body: formData,
    })
  }

  const verifyPayment = (id: number, status: 'paid' | 'failed' | 'refunded') => {
    return client(`/payments/${id}/verify/`, {
      method: 'POST',
      body: { status },
    })
  }

  /* Inquiries & Customer Orders */
  const submitContact = (payload: Record<string, any>) => {
    return client('/cms/inquiries/', {
      method: 'POST',
      body: payload,
    })
  }

  const getContacts = async (status?: string): Promise<CustomerOrderRecord[]> => {
    const query: Record<string, string> = {}
    if (status && status !== 'all') query.status = status
    const res = await client<ListOrPaginated<CustomerOrderRecord>>('/cms/inquiries/', { query })
    return unwrapList(res)
  }

  const getCartOrders = async (status?: string): Promise<CustomerOrderRecord[]> => {
    const list = await getContacts(status)
    return list.filter((row) => {
      const inquiryText = String(row?.inquiry || '').toLowerCase()
      const messageText = String(row?.message || '').toLowerCase()
      return (
        Array.isArray(row?.items) ||
        row?.total_amount !== undefined ||
        inquiryText.includes('order') ||
        inquiryText.includes('cart') ||
        messageText.includes('cart') ||
        messageText.includes('order')
      )
    })
  }

  return {
    client,
    useApiFetch,
    getPayments,
    createPayment,
    verifyPayment,

    /* Experiences */
    async getExperiences(): Promise<Experience[]> {
      const res = await client<ListOrPaginated<Experience>>('/cms/experiences/')
      return unwrapList(res)
    },

    createExperience(formData: FormData): Promise<Experience> {
      return client<Experience>('/cms/experiences/', {
        method: 'POST',
        body: formData,
      })
    },

    updateExperience(id: number, formData: FormData): Promise<Experience> {
      return client<Experience>(`/cms/experiences/${id}/`, {
        method: 'PATCH',
        body: formData,
      })
    },

    deleteExperience(id: number): Promise<void> {
      return client<void>(`/cms/experiences/${id}/`, {
        method: 'DELETE',
      })
    },

    /* Farm Features */
    async getFarmFeatures(): Promise<FarmFeature[]> {
      const res = await client<ListOrPaginated<FarmFeature>>('/cms/farm/')
      return unwrapList(res)
    },

    createFarmFeature(formData: FormData): Promise<FarmFeature> {
      return client<FarmFeature>('/cms/farm/', {
        method: 'POST',
        body: formData,
      })
    },

    updateFarmFeature(id: number, formData: FormData): Promise<FarmFeature> {
      return client<FarmFeature>(`/cms/farm/${id}/`, {
        method: 'PATCH',
        body: formData,
      })
    },

    deleteFarmFeature(id: number): Promise<void> {
      return client<void>(`/cms/farm/${id}/`, {
        method: 'DELETE',
      })
    },

    /* Rooms / Accommodations */
    async getRooms(): Promise<Room[]> {
      const res = await client<ListOrPaginated<Room>>('/rooms/accommodations/')
      return unwrapList(res)
    },

    getRoom(slug: string): Promise<Room> {
      return client<Room>(`/rooms/${encodeURIComponent(slug)}/`)
    },

    createRoom(formData: FormData): Promise<Room> {
      return client<Room>('/rooms/accommodations/', {
        method: 'POST',
        body: formData,
      })
    },

    updateRoom(id: number, formData: FormData): Promise<Room> {
      return client<Room>(`/rooms/accommodations/${id}/`, {
        method: 'PATCH',
        body: formData,
      })
    },

    deleteRoom(id: number): Promise<void> {
      return client<void>(`/rooms/accommodations/${id}/`, {
        method: 'DELETE',
      })
    },

    /* Heroes */
    async getHeroes(): Promise<HeroSection[]> {
      const res = await client<ListOrPaginated<HeroSection>>('/website/heroes/')
      return unwrapList(res)
    },

    async getHeroByPage(page: string): Promise<HeroSection | null> {
      const response = await client.raw<HeroSection>(`/website/heroes/page/${encodeURIComponent(page)}/`, {
        ignoreResponseError: true,
        retry: 0,
      })
      // a missing hero uses the page's existing fallback.
      if (response.status === 404) return null
      if (!response.ok) throw createError({ statusCode: response.status, statusMessage: 'Could not load page hero.' })
      return response._data ?? null
    },

    createHero(formData: FormData): Promise<HeroSection> {
      return client<HeroSection>('/website/heroes/', {
        method: 'POST',
        body: formData,
      })
    },

    updateHero(id: number, formData: FormData): Promise<HeroSection> {
      return client<HeroSection>(`/website/heroes/${id}/`, {
        method: 'PATCH',
        body: formData,
      })
    },

    deleteHero(id: number): Promise<void> {
      return client<void>(`/website/heroes/${id}/`, {
        method: 'DELETE',
      })
    },

    /* Bookings */
    async getBookings(status?: string, reference?: string) {
      const query: Record<string, string> = {}
      if (status && status !== 'all') query.status = status
      if (reference) query.reference = reference
      const res = await client<ListOrPaginated<any>>('/bookings/', { query })
      return unwrapList(res)
    },

    createBooking(payload: BookingPayload) {
      return client('/bookings/create/', {
        method: 'POST',
        body: payload,
      })
    },

    // keep staff diagnostics private and block uncertain rooms on every public screen
    async checkAvailability(roomId: number, checkIn: string, checkOut: string) {
      const result = await client<{
        available: boolean
        remaining_units: number
        message: string
        inventory_status?: 'available' | 'unavailable' | 'inactive' | 'unreconciled' | 'inventory_review'
        nightly_rate?: string | null
      }>('/bookings/availability/', {
        method: 'GET',
        query: {
          accommodation_type: roomId,
          check_in: checkIn,
          check_out: checkOut,
        },
      })
      if (route.path.startsWith('/admin')) return result
      if (needsInquiry(result.inventory_status)) {
        return { ...result, available: false, remaining_units: 0, nightly_rate: null, message: inquiryMessage }
      }
      return result
    },

    checkInBooking(id: number) {
      return client(`/bookings/${id}/check-in/`, {
        method: 'POST',
      })
    },

    checkOutBooking(id: number) {
      return client(`/bookings/${id}/check-out/`, {
        method: 'POST',
      })
    },

    verifySharedPayment(bookingCode: string) {
      return $fetch<CheckoutConfirmation>('/api/checkout', {
        method: 'POST',
        headers: { 'X-Checkout-Request': '1' },
        body: { action: 'shared-payment-verify', bookingCode },
      })
    },

    getStaffSettlement<T>(query: { page: number; reference?: string }) {
      return client<T>('/payments/checkout-settlement/', { query })
    },

    reconcileStaffPayment(body: Record<string, string>) {
      return client('/payments/checkout-settlement/', { method: 'POST', body })
    },

    getMealSlots(date: string, food: NonNullable<StaySelection['food']>) {
      return $fetch<{ enabled: boolean; times: string[]; room_service: boolean }>('/api/checkout', {
        method: 'POST',
        headers: { 'X-Checkout-Request': '1' },
        body: { action: 'meal-slots', payload: { date, food } },
      })
    },

    quoteStay(payload: StaySelection) {
      return $fetch<StayQuote>('/api/checkout', {
        method: 'POST',
        headers: { 'X-Checkout-Request': '1' },
        body: { action: 'quote', payload },
      })
    },

    createGuestBooking(payload: { quote_token: string; first_name: string; last_name: string; phone: string; email: string; notes: string; payment_method: string }) {
      // keep the retry key in memory so retries of this quote recover the same checkout.
      if (checkoutRetry?.quote !== payload.quote_token) {
        checkoutRetry = { quote: payload.quote_token, key: crypto.randomUUID() }
      }
      return $fetch<CheckoutConfirmation>('/api/checkout', {
        method: 'POST',
        headers: { 'X-Checkout-Request': '1', 'Idempotency-Key': checkoutRetry.key },
        body: { action: 'create', payload },
      })
    },

    getGuestCheckout() {
      return $fetch<CheckoutConfirmation>('/api/checkout')
    },

    verifyBookingPayment(bookingCode: string) {
      return $fetch('/api/checkout', {
        method: 'POST',
        headers: { 'X-Checkout-Request': '1' },
        body: { action: 'verify', bookingCode },
      })
    },

    updateBookingPayment(
      bookingCode: string,
      payload: { payment_method?: string; payment_reference?: string },
    ) {
      return $fetch('/api/checkout', {
        method: 'POST',
        headers: { 'X-Checkout-Request': '1' },
        body: { action: 'update', bookingCode, payload },
      })
    },

    /* Contact Inquiries & Cart Orders */
    getContacts,
    getCartOrders,
    submitContact,
    createContactInquiry: submitContact,

    updateContactStatus(id: number, status: string) {
      return client(`/cms/inquiries/${id}/`, {
        method: 'PATCH',
        body: { status },
      })
    },

    deleteContact(id: number) {
      return client(`/cms/inquiries/${id}/`, {
        method: 'DELETE',
      })
    },

    /* Restaurant */
    getDiningOrders(query: Record<string, string | number>) {
      return client<PaginatedResponse<StaffDiningOrder> & { counts: Record<DiningStatus, number>; can_update: boolean }>('/bookings/dining-orders/', { query })
    },

    updateDiningStatus(reference: string, status: DiningStatus) {
      return client(`/bookings/checkout/${encodeURIComponent(reference)}/dining-status/`, { method: 'POST', body: { status } })
    },

    async getRestaurantItems(category?: string) {
      const query: Record<string, string> = {}
      if (category && category.toLowerCase() !== 'all') query.category = category
      const res = await client<ListOrPaginated<any>>('/cms/restaurant/', { query })
      return unwrapList(res)
    },

    createRestaurantItem(formData: FormData) {
      return client('/cms/restaurant/', { method: 'POST', body: formData })
    },

    updateRestaurantItem(id: number, formData: FormData) {
      return client(`/cms/restaurant/${id}/`, { method: 'PATCH', body: formData })
    },

    deleteRestaurantItem(id: number) {
      return client(`/cms/restaurant/${id}/`, { method: 'DELETE' })
    },

    /* Offers */
    async getOffers() {
      const res = await client<ListOrPaginated<any>>('/cms/offers/')
      return unwrapList(res)
    },

    createOffer(formData: FormData) {
      return client('/cms/offers/', { method: 'POST', body: formData })
    },

    updateOffer(id: number, formData: FormData) {
      return client(`/cms/offers/${id}/`, { method: 'PATCH', body: formData })
    },

    deleteOffer(id: number) {
      return client(`/cms/offers/${id}/`, { method: 'DELETE' })
    },

    /* Events */
    async getEvents() {
      const res = await client<ListOrPaginated<any>>('/cms/events/')
      return unwrapList(res)
    },

    createEvent(formData: FormData) {
      return client('/cms/events/', { method: 'POST', body: formData })
    },

    updateEvent(id: number, formData: FormData) {
      return client(`/cms/events/${id}/`, { method: 'PATCH', body: formData })
    },

    deleteEvent(id: number) {
      return client(`/cms/events/${id}/`, { method: 'DELETE' })
    },

    /* Gallery */
    // keep pagination metadata for the scrolling gallery
    getGalleryPage(page: number, signal: AbortSignal) {
      return client<ListOrPaginated<GalleryImage>>('/gallery/', { query: { page }, signal, retry: 0 })
    },

    async getGallery(category?: string): Promise<GalleryImage[]> {
      const query: Record<string, string> = {}
      if (category && category.toLowerCase() !== 'all') query.category = category
      const res = await client<ListOrPaginated<GalleryImage>>('/gallery/', { query })
      return unwrapList(res)
    },

    getGalleryItem(id: number): Promise<GalleryImage> {
      return client<GalleryImage>(`/gallery/${id}/`)
    },

    uploadGalleryImage(formData: FormData): Promise<GalleryImage> {
      return client<GalleryImage>('/gallery/', {
        method: 'POST',
        body: formData,
      })
    },

    updateGalleryImage(id: number, formData: FormData): Promise<GalleryImage> {
      return client<GalleryImage>(`/gallery/${id}/`, {
        method: 'PATCH',
        body: formData,
      })
    },

    deleteGalleryImage(id: number): Promise<void> {
      return client<void>(`/gallery/${id}/`, {
        method: 'DELETE',
      })
    },

    /* Our Food */
    async getOurFood(all = false): Promise<GalleryImage[]> {
      const res = await client<ListOrPaginated<GalleryImage>>('/cms/ourfood/', {
        query: all ? { all: 'true' } : undefined,
      })
      return unwrapList(res)
    },

    uploadOurFood(formData: FormData): Promise<GalleryImage> {
      return client<GalleryImage>('/cms/ourfood/', {
        method: 'POST',
        body: formData,
      })
    },

    updateOurFood(id: number, formData: FormData): Promise<GalleryImage> {
      return client<GalleryImage>(`/cms/ourfood/${id}/`, {
        method: 'PATCH',
        body: formData,
      })
    },

    deleteOurFood(id: number): Promise<void> {
      return client<void>(`/cms/ourfood/${id}/`, {
        method: 'DELETE',
      })
    },
  }
}
