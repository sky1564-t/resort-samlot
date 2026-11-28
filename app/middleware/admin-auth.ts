export default defineNuxtRouteMiddleware((to) => {
  const token = useCookie<string | null>('access_token', {
    path: '/',
    sameSite: 'lax',
  })

  const hasToken = Boolean(token.value && token.value.trim())

  if (!hasToken && to.path !== '/admin/login') {
    const redirectTarget = to.fullPath.startsWith('/admin') ? to.fullPath : '/admin'
    return navigateTo({
      path: '/admin/login',
      query: redirectTarget !== '/admin' ? { redirect: redirectTarget } : undefined,
    })
  }

  if (hasToken && to.path === '/admin/login') {
    const redirectParam = typeof to.query.redirect === 'string' ? to.query.redirect : ''
    const safeDestination =
      redirectParam.startsWith('/admin') && redirectParam !== '/admin/login'
        ? redirectParam
        : '/admin'
    return navigateTo(safeDestination)
  }
})