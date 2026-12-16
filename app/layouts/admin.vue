<!-- app/layouts/admin.vue -->
<script setup lang="ts">
import AdminNotificationBell from '~/components/AdminNotificationBell.vue'
const route = useRoute()
const { client } = useApi()
const sidebarOpen = ref(false)
const showLoginModal = ref(false)

const accessToken = useCookie<string | null>('access_token', { maxAge: 60 * 60 * 24 })
const refreshToken = useCookie<string | null>('refresh_token', { maxAge: 60 * 60 * 24 * 7 })

const isLoginPage = computed(() => route.path === '/admin/login')

const loginForm = reactive({
  username: '',
  password: '',
})
const loginLoading = ref(false)
const loginError = ref('')

interface NavChild {
  name: string
  to: string
}

interface NavItem {
  name: string
  to: string
  children?: NavChild[]
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  { label: 'Overview', items: [{ name: 'Dashboard', to: '/admin' }] },
  {
    label: 'Accommodation',
    items: [
      { name: 'Reception', to: '/admin/reception' },
      { name: 'Bookings', to: '/admin/bookings' },
      { name: 'Rooms & Villas', to: '/admin/rooms' },
      { name: 'Guests', to: '/admin/guests' },
    ],
  },
  {
    label: 'Restaurant',
    items: [
      { name: 'Kitchen Orders', to: '/admin/kitchen' },
      { name: 'Restaurant Menu', to: '/admin/restaurant' },
    ],
  },
  {
    label: 'Finance',
    items: [
      { name: 'Payments', to: '/admin/payments' },
      { name: 'Checkout reconciliation', to: '/admin/settlement' },
      { name: 'Reports', to: '/admin/reports' },
    ],
  },
  {
    label: 'Content & Website',
    items: [
      { name: 'Website Hero Banners', to: '/admin/hero' },
      {
        name: 'CMS Pages',
        to: '/admin/cms',
        children: [
          { name: 'Overview & Analytics', to: '/admin/cms' },
          { name: 'Experiences', to: '/admin/experiences' },
          { name: 'The Resort Farm', to: '/admin/farm' },
          { name: 'Our Food Gallery', to: '/admin/ourfood' },
          { name: 'Special Offers', to: '/admin/offers' },
          { name: 'Events', to: '/admin/events' },
          { name: 'Contact Inquiries', to: '/admin/contacts' },
        ],
      },
      { name: 'Blog Posts', to: '/admin/blog' },
      { name: 'Gallery', to: '/admin/gallery' },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Notifications', to: '/admin/notifications' },
      { name: 'Audit Logs', to: '/admin/audits' },
      { name: 'Accounts & Staff', to: '/admin/accounts' },
    ],
  },
]

const isExactActive = (path: string) => route.path === path

const isActive = (path: string) => {
  if (path === '/admin' || path === '/admin/cms') return route.path === path
  return route.path === path || route.path.startsWith(`${path}/`)
}

const isParentActive = (item: NavItem) => {
  if (isActive(item.to)) return true
  return item.children?.some((child) => isActive(child.to)) ?? false
}

const openMenus = ref<Record<string, boolean>>({
  '/admin/cms': true,
})

const toggleSubmenu = (key: string) => {
  openMenus.value[key] = !openMenus.value[key]
}

watch(
  () => route.path,
  () => {
    for (const group of navGroups) {
      for (const item of group.items) {
        if (item.children && isParentActive(item)) {
          openMenus.value[item.to] = true
        }
      }
    }
  },
  { immediate: true }
)

const pageTitle = computed(() => {
  const metaTitle = route.meta?.title
  if (typeof metaTitle === 'string' && metaTitle.trim()) return metaTitle

  for (const group of navGroups) {
    for (const item of group.items) {
      if (item.children) {
        const childMatch = item.children.find((c) => isActive(c.to))
        if (childMatch) return childMatch.name
      }
      if (isActive(item.to)) return item.name
    }
  }

  return 'Dashboard'
})

const openLoginModal = () => {
  loginForm.username = ''
  loginForm.password = ''
  loginError.value = ''
  showLoginModal.value = true
}

const handleQuickLogin = async () => {
  loginError.value = ''
  if (loginLoading.value) return
  if (!loginForm.username.trim() || !loginForm.password) {
    loginError.value = 'Username and password are required.'
    return
  }

  loginLoading.value = true
  try {
    const res: any = await client('/accounts/login/', {
      method: 'POST',
      body: {
        username: loginForm.username.trim(),
        password: loginForm.password,
      },
    })

    accessToken.value = res.access || res.token || null
    if (res.refresh) refreshToken.value = res.refresh

    showLoginModal.value = false
    await navigateTo('/admin')
  } catch (err: any) {
    loginError.value =
      err?.data?.detail || 'Invalid credentials. Please check your username and password.'
  } finally {
    loginLoading.value = false
  }
}

const logout = async () => {
  const currentRefresh = refreshToken.value
  if (currentRefresh && accessToken.value) {
    try {
      await client('/accounts/logout/', {
        method: 'POST',
        body: { refresh: currentRefresh },
      })
    } catch {
      // Ignore network errors so local sign-out always completes
    }
  }
  accessToken.value = null
  refreshToken.value = null
  await navigateTo('/admin/login')
}
</script>

<template>
  <template v-if="isLoginPage">
    <slot />
  </template>

  <div v-else class="min-h-screen flex bg-[#F7F5F0] text-[#17362D] font-['Inter',sans-serif] selection:bg-[#D4AF37]/30">
    <!-- Mobile Overlay -->
    <div
      v-if="sidebarOpen"
      class="fixed inset-0 z-30 bg-black/50 lg:hidden"
      @click="sidebarOpen = false"
    />

    <!-- Sticky Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-40 w-64 bg-[#17362D] text-white flex flex-col border-r border-white/10 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
      ]"
    >
      <!-- Brand Header -->
      <div class="h-16 shrink-0 flex items-center justify-between px-5 border-b border-white/10">
        <NuxtLink to="/admin" class="flex items-center gap-3" @click="sidebarOpen = false">
          <div class="w-9 h-9 rounded-lg bg-white p-1 flex items-center justify-center overflow-hidden shrink-0">
            <img
              src="/logo/samlot-diamond-logo-v1.webp"
              alt="Samlot Diamond Resort"
              class="h-full w-full object-contain"
            >
          </div>
          <div class="leading-tight">
            <p class="font-['Cinzel'] text-sm font-semibold tracking-[0.14em] text-white">SAMLOT</p>
            <p class="text-[10px] font-medium text-[#D4AF37] uppercase tracking-[0.2em]">
              Diamond Admin
            </p>
          </div>
        </NuxtLink>

        <button
          type="button"
          aria-label="Close sidebar"
          class="lg:hidden p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 cursor-pointer"
          @click="sidebarOpen = false"
        >
          ✕
        </button>
      </div>

      <!-- Navigation Groups -->
      <nav class="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div v-for="group in navGroups" :key="group.label">
          <p class="px-3 mb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#C8A45D]">
            {{ group.label }}
          </p>

          <ul class="space-y-1">
            <li v-for="item in group.items" :key="item.to">
              <!-- Expandable Parent Item -->
              <template v-if="item.children?.length">
                <button
                  type="button"
                  @click="toggleSubmenu(item.to)"
                  :class="[
                    'w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition cursor-pointer',
                    isParentActive(item)
                      ? 'bg-white/10 text-white'
                      : 'text-white/75 hover:bg-white/10 hover:text-white',
                  ]"
                >
                  <span class="truncate">{{ item.name }}</span>
                  <span class="text-xs text-[#D4AF37]">
                    {{ openMenus[item.to] ? '−' : '+' }}
                  </span>
                </button>

                <ul
                  v-if="openMenus[item.to]"
                  class="mt-1 ml-4 pl-3 border-l border-[#C8A45D]/40 space-y-0.5"
                >
                  <li v-for="child in item.children" :key="child.to">
                    <NuxtLink
                      :to="child.to"
                      @click="sidebarOpen = false"
                      :class="[
                        'block px-3 py-2 rounded-lg text-xs font-medium transition',
                        (child.to === '/admin/cms' ? isExactActive(child.to) : isActive(child.to))
                          ? 'bg-white text-[#17362D] font-semibold shadow-xs'
                          : 'text-white/70 hover:bg-white/10 hover:text-white',
                      ]"
                    >
                      {{ child.name }}
                    </NuxtLink>
                  </li>
                </ul>
              </template>

              <!-- Standard Link -->
              <NuxtLink
                v-else
                :to="item.to"
                @click="sidebarOpen = false"
                :class="[
                  'block px-3 py-2.5 rounded-xl text-sm font-medium transition',
                  isActive(item.to)
                    ? 'bg-white text-[#17362D] font-semibold shadow-xs'
                    : 'text-white/75 hover:bg-white/10 hover:text-white',
                ]"
              >
                {{ item.name }}
              </NuxtLink>
            </li>
          </ul>
        </div>
      </nav>

      <!-- Sidebar Footer -->
      <div class="p-3.5 shrink-0 border-t border-white/10 space-y-2">
        <button
          v-if="!accessToken"
          type="button"
          @click="openLoginModal"
          class="w-full px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#D4AF37] text-[#17362D] hover:bg-[#c89c2b] transition cursor-pointer"
        >
          Admin Login
        </button>

        <button
          type="button"
          @click="logout"
          class="w-full px-3.5 py-2.5 text-sm font-medium rounded-xl bg-white/10 hover:bg-white text-white hover:text-[#17362D] transition cursor-pointer"
        >
          Sign Out
        </button>
      </div>
    </aside>

    <!-- Main Content Column -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Sticky Topbar -->
      <header class="h-16 bg-white border-b border-[#17362D]/10 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            aria-label="Open sidebar"
            class="lg:hidden px-2.5 py-1.5 rounded-lg border border-neutral-200 text-xs font-semibold text-[#17362D] hover:bg-[#FAF9F6] cursor-pointer"
            @click="sidebarOpen = true"
          >
            Menu
          </button>

          <h1 class="font-['Cinzel'] text-base sm:text-lg font-semibold text-[#17362D] truncate">
            {{ pageTitle }}
          </h1>
        </div>

        <div class="flex shrink-0 items-center gap-2">
          <AdminNotificationBell v-if="accessToken" :key="accessToken" />
          <NuxtLink to="/" target="_blank" class="hidden rounded-full border border-[#17362D]/20 bg-[#FAF9F6] px-3.5 py-1.5 text-xs font-semibold text-[#17362D] hover:bg-[#17362D] hover:text-white sm:inline-block">
            View live site
          </NuxtLink>
        </div>
      </header>

      <!-- Page Slot -->
      <main class="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto">
        <slot />
      </main>
    </div>

    <!-- Quick Admin Login Modal -->
    <div
      v-if="showLoginModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      @click.self="showLoginModal = false"
    >
      <div class="w-full max-w-md rounded-[2rem] bg-white p-6 sm:p-8 shadow-2xl border border-[#17362D]/10">
        <div class="mb-6 flex items-start justify-between">
          <div>
            <p class="font-['Cinzel'] text-[10px] font-semibold uppercase tracking-[0.25em] text-[#9E7C38]">
              Samlot Diamond Resort
            </p>
            <h2 class="mt-1 font-['Cinzel'] text-2xl font-medium text-[#17362D]">
              Admin Sign In
            </h2>
          </div>
          <button
            type="button"
            @click="showLoginModal = false"
            class="text-neutral-400 hover:text-[#17362D] text-lg leading-none cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div v-if="loginError" class="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
          {{ loginError }}
        </div>

        <form @submit.prevent="handleQuickLogin" class="space-y-4">
          <div>
            <label class="mb-1.5 block text-xs font-medium text-neutral-600">
              Username / Email
            </label>
            <input
              v-model="loginForm.username"
              type="text"
              required
              autocomplete="username"
              class="w-full rounded-xl border border-neutral-200 bg-[#FAF9F6] px-4 py-2.5 text-sm text-neutral-900 focus:border-[#17362D] focus:bg-white focus:outline-none"
            >
          </div>

          <div>
            <label class="mb-1.5 block text-xs font-medium text-neutral-600">
              Password
            </label>
            <input
              v-model="loginForm.password"
              type="password"
              required
              autocomplete="current-password"
              class="w-full rounded-xl border border-neutral-200 bg-[#FAF9F6] px-4 py-2.5 text-sm text-neutral-900 focus:border-[#17362D] focus:bg-white focus:outline-none"
            >
          </div>

          <div class="flex justify-end pt-2">
            <button
              type="submit"
              :disabled="loginLoading"
              class="rounded-full bg-[#17362D] px-6 py-2.5 text-sm font-semibold text-[#D4AF37] hover:bg-[#1f473b] disabled:opacity-60 cursor-pointer transition"
            >
              {{ loginLoading ? 'Signing in...' : 'Sign In' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
