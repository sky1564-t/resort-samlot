// restrict development pages to the local app and api, including media and payment resources.
export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  if (!import.meta.dev || !config.apiInternalBase) return

  const api = new URL(config.public.apiBase).origin
  setResponseHeader(event, 'Content-Security-Policy', [
    "default-src 'self'",
    "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' ${api} data: blob:`,
    `media-src 'self' ${api} blob:`,
    `connect-src 'self' ${api} ${api.replace(/^http/, 'ws')}`,
    "font-src 'self' data:",
    "frame-src 'self'",
    "form-action 'self'",
    "base-uri 'self'",
  ].join('; '))
})
