const SESSION_COOKIE = 'samlot_checkout'
const CHECKOUT_CODE = /^SDR-[A-F0-9]{6}$/
const ORDER_CODE = /^(?:SDR-[A-F0-9]{6}|DNR-[A-F0-9]{32})$/
const VERIFIER = /^[A-Za-z0-9_-]{43}$/

export default defineEventHandler(async (event) => {
  setResponseHeader(event, 'Cache-Control', 'private, no-store')
  const config = useRuntimeConfig(event)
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
  if (!['create', 'quote', 'status', 'update', 'verify'].includes(action)) {
    throw createError({ statusCode: 400 })
  }
  if (!creating && !quoting && (
    !(method === 'GET' ? ORDER_CODE : CHECKOUT_CODE).test(code) || !VERIFIER.test(verifier)
    || (method === 'POST' && body?.bookingCode !== code)
  )) {
    throw createError({ statusCode: 404 })
  }

  const suffix = action === 'verify' ? 'verify/' : ''
  const path = method === 'GET' && code.startsWith('DNR-') ? `/bookings/checkout/${code}/` : quoting ? '/bookings/quote/' : creating ? '/bookings/create/' : `/bookings/${code}/payment/${suffix}`
  const base = (config.apiInternalBase || config.public.apiBase).replace(/\/+$/, '')
  // forward only the checkout verifier and the specific command payload.
  const response = await $fetch.raw<{
    booking_code?: string
  }>(base + path, {
    method,
    body: creating || quoting || action === 'update' ? body?.payload : undefined,
    headers: creating || quoting ? undefined : { 'X-Checkout-Session': verifier },
    redirect: 'error',
    ignoreResponseError: true,
    retry: 0,
    timeout: 15000,
  })

  const data = response._data
  if (creating && response.status === 201) {
    const newCode = data?.booking_code || ''
    const token = response.headers.get('X-Checkout-Session') || ''
    if (!ORDER_CODE.test(newCode) || !VERIFIER.test(token)) {
      throw createError({ statusCode: 502, statusMessage: 'Checkout session unavailable.' })
    }
    setCookie(event, SESSION_COOKIE, `${newCode}.${token}`, {
      httpOnly: true,
      secure,
      sameSite: 'strict',
      path: '/api/checkout',
      maxAge: 7200,
    })
  }
  if (response.status >= 400) {
    // expose structured validation errors while hiding upstream infrastructure details.
    throw createError({
      statusCode: response.status < 500 ? response.status : 502,
      data: response.status < 500 ? data : undefined,
    })
  }
  setResponseStatus(event, response.status)
  return data
})
