// app/middleware/admin-auth.ts
export default defineNuxtRouteMiddleware(async (to) => {
  const cookieOpts = {
    path: '/',
    sameSite: 'lax' as const,
    maxAge: 60 * 60 * 24,
  }

  const token = useCookie<string | null>('access_token', cookieOpts)
  const refreshToken = useCookie<string | null>('refresh_token', {
    ...cookieOpts,
    maxAge: 60 * 60 * 24 * 7,
  })
  const lastAdminPath = useCookie<string | null>('admin_last_path', cookieOpts)

  const trimmedToken = token.value?.trim() || ''
  const hasToken = Boolean(trimmedToken)

  // Auto-save normalized token & active admin route
  if (hasToken && token.value !== trimmedToken) {
    token.value = trimmedToken
  }
  if (refreshToken.value && !refreshToken.value.trim()) {
    refreshToken.value = null
  }

  if (import.meta.client) {
    const pcStorageKey = 'samlot_admin_pc_verified_v1'
    try {
      const existingPcRecord = localStorage.getItem(pcStorageKey)
      if (!existingPcRecord) {
        localStorage.setItem(
          pcStorageKey,
          JSON.stringify({
            verified: true,
            firstSavedAt: new Date().toISOString(),
            platform: navigator.platform || 'unknown',
            userAgent: navigator.userAgent || 'unknown',
          })
        )
      }
    } catch {
      // Ignore storage restrictions
    }

    if (hasToken && to.path.startsWith('/admin') && to.path !== '/admin/login') {
      lastAdminPath.value = to.fullPath
      try {
        localStorage.setItem('samlot_admin_last_route', to.fullPath)
      } catch {
        // Ignore storage restrictions
      }
    }
  }

  if (!hasToken && to.path !== '/admin/login') {
    const redirectTarget = to.fullPath.startsWith('/admin') ? to.fullPath : '/admin'
    return navigateTo({
      path: '/admin/login',
      query: redirectTarget !== '/admin' ? { redirect: redirectTarget } : undefined,
    })
  }

  if (hasToken && to.path !== '/admin/login') {
    const access = useAdminAccess()
    const { client } = useApi()
    try {
      access.value = await client<{ admin_pages: string[]; can_manage_stays: boolean }>('/accounts/me/')
    } catch (cause) {
      access.value = null
      const status = (cause as { statusCode?: number }).statusCode
      if (status !== 401 && status !== 403) throw cause
      token.value = null
      refreshToken.value = null
      return navigateTo('/admin/login')
    }
    if (!access.value.admin_pages.includes(to.path)) {
      return navigateTo(access.value.admin_pages.includes('/admin/my-account') ? '/admin/my-account' : '/admin/login')
    }
  }

  if (hasToken && to.path === '/admin/login') {
    const redirectParam = typeof to.query.redirect === 'string' ? to.query.redirect : ''
    const savedPath = lastAdminPath.value || ''
    const destination =
      (redirectParam.startsWith('/admin') && redirectParam !== '/admin/login' && redirectParam) ||
      (savedPath.startsWith('/admin') && savedPath !== '/admin/login' && savedPath) ||
      '/admin'
    return navigateTo(destination)
  }
})