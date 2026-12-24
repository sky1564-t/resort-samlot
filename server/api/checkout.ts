import { guestMessage } from '../../app/utils/publicCommerce'

const SESSION_COOKIE = 'samlot_checkout'
const MEAL_BOOKING_COOKIE = 'samlot_meal_booking'
const CHECKOUT_CODE = /^SDR-[A-F0-9]{6}$/
const ORDER_CODE = /^(?:SDR-[A-F0-9]{6}|DNR-[A-F0-9]{32})$/
const VERIFIER = /^[A-Za-z0-9_-]{43}$/

// keep checkout responses scoped to the guest and translate inventory errors
export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const config = useRuntimeConfig(event)
  if (import.meta.dev && config.public.hostedCatalog && getMethod(event) === 'POST') {
    throw createError({
      statusCode: 409,
      data: { detail: 'This preview uses the hosted catalog. Use the local site to test checkout.' },
    })
  }
  const method = getMethod(event)
  if (method !== 'GET' && method !== 'POST') {
    throw createError({ statusCode: 405 })
  }

  const origin = new URL(config.checkoutOrigin || getRequestURL(event, {
    xForwardedHost: false,
    xForwardedProto: false,
  }).origin)
  const secure = origin.protocol === 'https:'
  if (!secure && !['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname)) {
    throw createError({ statusCode: 503, statusMessage: 'Checkout requires HTTPS.' })
  }

  if (method === 'POST' && (
    getHeader(event, 'origin') !== origin.origin
    || getHeader(event, 'x-checkout-request') !== '1'
    || getHeader(event, 'content-type')?.split(';')[0]?.trim() !== 'application/json'
  )) {
    throw createError({ statusCode: 403, statusMessage: 'Invalid checkout request.' })
  }

  const body = method === 'POST' ? await readBody(event) : null
  const action = method === 'GET' ? 'status' : body?.action
  const [code = '', verifier = ''] = (getCookie(event, SESSION_COOKIE) || '').split('.')
  const creating = action === 'create'
  const quoting = action === 'quote'
  const slots = action === 'meal-slots'
  // only the isolated development origin may request simulated settlement
  const simulate = action === 'test-payment-confirm'
  if (simulate && !(import.meta.dev && config.public.localMediaOnly &&
    ['127.0.0.1', 'localhost'].includes(origin.hostname) &&
    ['http://django:8000/api', 'http://127.0.0.1:8300/api'].includes(config.apiInternalBase))) {
    throw createError({ statusCode: 404 })
  }
  const sharedVerify = simulate || action === 'shared-payment-verify'
  const [bookingCode = '', bookingVerifier = ''] = (getCookie(event, MEAL_BOOKING_COOKIE) || '').split('.')
  const previousBooking = CHECKOUT_CODE.test(bookingCode) && VERIFIER.test(bookingVerifier)
    ? bookingVerifier : CHECKOUT_CODE.test(code) && VERIFIER.test(verifier) ? verifier : ''
  if (!['create', 'quote', 'meal-slots', 'shared-payment-verify', 'test-payment-confirm', 'status', 'update', 'verify'].includes(action)) {
    throw createError({ statusCode: 400 })
  }
  if (!creating && !quoting && !slots && (
    !(method === 'GET' || sharedVerify ? ORDER_CODE : CHECKOUT_CODE).test(code) || !VERIFIER.test(verifier)
    || (method === 'POST' && body?.bookingCode !== code)
  )) {
    throw createError({ statusCode: 404 })
  }

  const suffix = action === 'verify' ? 'verify/' : ''
  const path = sharedVerify ? `/bookings/checkout/${code}/verify/` : slots ? '/bookings/meal-slots/' : method === 'GET' && code.startsWith('DNR-') ? `/bookings/checkout/${code}/` : quoting ? '/bookings/quote/' : creating ? '/bookings/create/' : `/bookings/${code}/payment/${suffix}`
  const retryKey = creating ? getHeader(event, 'idempotency-key') : undefined
  const headers: Record<string, string> = {}
  if (creating && retryKey) headers['Idempotency-Key'] = retryKey
  if ((slots || ((creating || quoting) && body?.payload)) && previousBooking) headers['X-Meal-Booking-Session'] = previousBooking
  if (!creating && !quoting && !slots) headers['X-Checkout-Session'] = verifier
  const base = (config.apiInternalBase || config.public.apiBase).replace(/\/+$/, '')
  // forward only the checkout verifier and the specific command payload.
  const response = await $fetch.raw<{
    detail?: string
    booking_code?: string
  }>(base + path, {
    method,
    body: simulate ? { simulate: true } : creating || quoting || slots || action === 'update' ? body?.payload : undefined,
    headers,
    redirect: 'error',
    ignoreResponseError: true,
    retry: 0,
    timeout: 15000,
  })

  const data = response._data
  if (creating && (response.status === 201 || response.status === 200)) {
    const newCode = data?.booking_code || ''
    const token = response.headers.get('X-Checkout-Session') || ''
    if (!ORDER_CODE.test(newCode) || !VERIFIER.test(token)) {
      throw createError({ statusCode: 502, statusMessage: 'Checkout session unavailable.' })
    }
    const cookieOptions = {
      httpOnly: true,
      secure,
      sameSite: 'strict' as const,
      path: '/api/checkout',
      maxAge: 7200,
    }
    setCookie(event, SESSION_COOKIE, `${newCode}.${token}`, cookieOptions)
    if (CHECKOUT_CODE.test(newCode)) setCookie(event, MEAL_BOOKING_COOKIE, `${newCode}.${token}`, cookieOptions)
    else if (!bookingVerifier && previousBooking && CHECKOUT_CODE.test(code)) {
      setCookie(event, MEAL_BOOKING_COOKIE, `${code}.${previousBooking}`, cookieOptions)
    }
  }
  if (response.status >= 400) {
    if (typeof data?.detail === 'string') data.detail = guestMessage(data.detail)
    // expose structured validation errors while hiding upstream infrastructure details.
    throw createError({
      statusCode: response.status < 500 ? response.status : 502,
      data: response.status < 500 ? data : undefined,
    })
  }
  setResponseStatus(event, response.status)
  return data
})
