export default defineNuxtRouteMiddleware(() => {
  if (!useAdminAccess().value?.admin_pages.includes('/admin/accounts')) {
    return navigateTo('/admin/my-account')
  }
})
