import { isCatalogPath } from '../../../shared/catalog'

// fetch anonymous data without forwarding cookies, tokens or arbitrary query strings
export default defineEventHandler(async event => {
  if (!import.meta.dev || !useRuntimeConfig(event).public.hostedCatalog) {
    throw createError({ statusCode: 404 })
  }
  const path = getRequestURL(event).pathname.slice('/api/catalog'.length)
  if (!isCatalogPath(path)) throw createError({ statusCode: 404 })
  const params = getQuery(event)
  const query: Record<string, string> = {}
  if (path === '/bookings/availability/') {
    for (const key of ['accommodation_type', 'check_in', 'check_out']) {
      const value = params[key]
      if (typeof value !== 'string' || !/^[0-9-]{1,12}$/.test(value)) throw createError({ statusCode: 400 })
      query[key] = value
    }
  } else if (typeof params.category === 'string') {
    query.category = params.category
  }
  if (path === '/gallery/' && typeof params.page === 'string' && /^[1-9]\d{0,6}$/.test(params.page)) {
    query.page = params.page
  }
  const response = await $fetch.raw('https://api-samlot-backend.onrender.com/api' + path, {
    query, redirect: 'error', retry: 0, timeout: 20000, ignoreResponseError: true,
  })
  if (!response.ok) throw createError({ statusCode: response.status })
  return response._data
})
