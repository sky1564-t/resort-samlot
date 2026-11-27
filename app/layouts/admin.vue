<!-- app/layouts/admin.vue -->
<script setup lang="ts">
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

type NavIconKey =
  | 'dashboard'
  | 'bookings'
  | 'rooms'
  | 'guests'
  | 'payments'
  | 'website'
  | 'cms'
  | 'blog'
  | 'gallery'
  | 'reports'
  | 'notifications'
  | 'audits'
  | 'accounts'
  | 'ourfood'

interface NavItem {
  name: string
  to: string
  icon: NavIconKey
}

interface NavGroup {
  label: string
  items: NavItem[]
}

const navGroups: NavGroup[] = [
  {
    label: 'Operations',
    items: [
      { name: 'Dashboard', to: '/admin', icon: 'dashboard' },
      { name: 'Bookings', to: '/admin/bookings', icon: 'bookings' },
      { name: 'Rooms & Villas', to: '/admin/rooms', icon: 'rooms' },
      { name: 'Guests', to: '/admin/guests', icon: 'guests' },
      { name: 'Payments', to: '/admin/payments', icon: 'payments' },
    ],
  },
  {
    label: 'Content & Website',
    items: [
      { name: 'Website Settings', to: '/admin/website', icon: 'website' },
      { name: 'CMS Pages', to: '/admin/cms', icon: 'cms' },
      { name: 'Blog Posts', to: '/admin/blog', icon: 'blog' },
      { name: 'Gallery', to: '/admin/gallery', icon: 'gallery' },
      { name: 'Our Food', to: '/admin/ourfood', icon: 'ourfood' },
    ],
  },
  {
    label: 'System',
    items: [
      { name: 'Reports', to: '/admin/reports', icon: 'reports' },
      { name: 'Notifications', to: '/admin/notifications', icon: 'notifications' },
      { name: 'Audit Logs', to: '/admin/audits', icon: 'audits' },
      { name: 'Accounts & Staff', to: '/admin/accounts', icon: 'accounts' },
    ],
  },
]

const pageTitle = computed(() => {
  const metaTitle = route.meta?.title
  if (typeof metaTitle === 'string' && metaTitle.trim()) return metaTitle

  for (const group of navGroups) {
    const match = group.items.find((item) =>
      item.to === '/admin' ? route.path === '/admin' : route.path.startsWith(item.to)
    )
    if (match) return match.name
  }

  return 'Dashboard'
})

const isActive = (path: string) => {
  if (path === '/admin') return route.path === '/admin'
  return route.path.startsWith(path)
}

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
    if (res.refresh) {
      refreshToken.value = res.refresh
    }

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
      // Ignore network/token errors so local sign-out always completes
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

  <div v-else class="min-h-screen flex bg-[#f6f8f7] text-slate-900 selection:bg-amber-200 selection:text-emerald-950">
    <!-- Mobile Overlay -->
    <Transition
      enter-active-class="transition-opacity duration-200"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="sidebarOpen"
        class="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-[1px] lg:hidden"
        @click="sidebarOpen = false"
      />
    </Transition>

    <!-- Sidebar -->
    <aside
      :class="[
        'fixed inset-y-0 left-0 z-40 w-64 bg-black text-white flex flex-col border-r border-neutral-800 transition-transform duration-200 ease-out lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 shrink-0',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full',
      ]"
    >
      <!-- Brand Header -->
      <div class="h-16 flex items-center justify-between px-5 border-b border-emerald-800/60 bg-black/15">
        <NuxtLink to="/admin" class="flex items-center gap-3 group" @click="sidebarOpen = false">
          <div class="w-9 h-9 rounded-xl bg-white/95 p-1 flex items-center justify-center shadow-md shadow-amber-500/20 group-hover:scale-105 transition-transform overflow-hidden shrink-0">
            <img
              src="/logo/logo-b.png"
              alt="Samlot Diamond Resort"
              class="h-full w-full object-contain"
            >
          </div>
          <div>
            <p class="text-sm font-bold tracking-wide text-amber-400">SAMLOT DIAMOND</p>
            <p class="text-[10px] font-medium text-emerald-300/75 uppercase tracking-[0.18em]">
              Resort Admin
            </p>
          </div>
        </NuxtLink>

        <button
          type="button"
          aria-label="Close sidebar"
          class="lg:hidden p-1.5 rounded-lg text-emerald-300 hover:text-white hover:bg-emerald-900/80 transition-colors"
          @click="sidebarOpen = false"
        >
          <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Navigation Groups -->
      <nav class="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        <div v-for="group in navGroups" :key="group.label">
          <p class="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-emerald-300/65">
            {{ group.label }}
          </p>

          <ul class="space-y-1">
            <li v-for="item in group.items" :key="item.to">
              <NuxtLink
                :to="item.to"
                @click="sidebarOpen = false"
                :class="[
                  'group relative flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400',
                  isActive(item.to)
                    ? 'bg-amber-400 text-emerald-950 font-semibold shadow-md shadow-amber-500/20'
                    : 'text-emerald-100/85 hover:bg-emerald-900/75 hover:text-white',
                ]"
              >
                <span class="flex items-center gap-3 min-w-0">
                  <svg
                    :class="[
                      'w-4 h-4 shrink-0 transition-colors',
                      isActive(item.to)
                        ? 'text-emerald-950'
                        : 'text-emerald-300/80 group-hover:text-amber-300',
                    ]"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  >
                    <template v-if="item.icon === 'dashboard'">
                      <rect x="3" y="3" width="7" height="9" rx="1.5" />
                      <rect x="14" y="3" width="7" height="5" rx="1.5" />
                      <rect x="14" y="12" width="7" height="9" rx="1.5" />
                      <rect x="3" y="16" width="7" height="5" rx="1.5" />
                    </template>
                    <template v-else-if="item.icon === 'bookings'">
                      <rect x="3" y="4" width="18" height="18" rx="2" />
                      <path d="M16 2v4M8 2v4M3 10h18" />
                    </template>
                    <template v-else-if="item.icon === 'rooms'">
                      <path d="M3 10.5L12 3l9 7.5" />
                      <path d="M5 9.5V20h14V9.5" />
                      <path d="M9 20v-6h6v6" />
                    </template>
                    <template v-else-if="item.icon === 'guests'">
                      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
                    </template>
                    <template v-else-if="item.icon === 'payments'">
                      <rect x="2" y="5" width="20" height="14" rx="2" />
                      <path d="M2 10h20" />
                    </template>
                    <template v-else-if="item.icon === 'website'">
                      <circle cx="12" cy="12" r="10" />
                      <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
                    </template>
                    <template v-else-if="item.icon === 'cms'">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <path d="M14 2v6h6M8 13h8M8 17h6" />
                    </template>
                    <template v-else-if="item.icon === 'blog'">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </template>
                    <template v-else-if="item.icon === 'gallery'">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="M21 15l-5-5L5 21" />
                    </template>
                    <template v-else-if="item.icon === 'ourfood'">
                      <rect x="3" y="3" width="18" height="18" rx="2" />
                      <circle cx="8.5" cy="8.5" r="1.5" />
                      <path d="M21 15l-5-5L5 21" />
                    </template>
                    <template v-else-if="item.icon === 'reports'">
                      <path d="M3 3v18h18" />
                      <path d="M7 14l4-4 3 3 5-6" />
                    </template>
                    <template v-else-if="item.icon === 'notifications'">
                      <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                      <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                    </template>
                    <template v-else-if="item.icon === 'audits'">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="M9 12l2 2 4-4" />
                    </template>
                    <template v-else-if="item.icon === 'accounts'">
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 20c0-3.3 3.6-6 8-6s8 2.7 8 6" />
                    </template>
                  </svg>

                  <span class="truncate">{{ item.name }}</span>
                </span>

                <span
                  v-if="isActive(item.to)"
                  class="w-1.5 h-1.5 rounded-full bg-emerald-950 shrink-0"
                />
              </NuxtLink>
            </li>
          </ul>
        </div>
      </nav>

      <!-- Sidebar Footer / Login & Sign Out -->
      <div class="p-3.5 border-t border-emerald-800/60 bg-black/15 space-y-2">
        <button
          type="button"
          @click="openLoginModal"
          class="w-full flex items-center justify-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl bg-amber-400/15 hover:bg-amber-400/25 text-amber-300 border border-amber-400/30 transition-all duration-150 cursor-pointer"
        >
          <span>{{ accessToken ? 'Switch Admin Account' : 'Admin Login' }}</span>
        </button>

        <button
          type="button"
          @click="logout"
          class="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 text-sm font-medium rounded-xl bg-emerald-900/80 hover:bg-red-600 text-emerald-100 hover:text-white border border-emerald-700/50 hover:border-red-500 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
        >
          <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <polyline points="16 17 21 12 16 7" />
            <line x1="21" y1="12" x2="9" y2="12" />
          </svg>
          <span>Sign Out</span>
        </button>
      </div>
    </aside>

    <!-- Main Content Column -->
    <div class="flex-1 flex flex-col min-w-0">
      <!-- Topbar -->
      <header class="h-16 bg-white/95 backdrop-blur-sm border-b border-slate-200/90 px-4 lg:px-8 flex items-center justify-between sticky top-0 z-20">
        <div class="flex items-center gap-3 min-w-0">
          <button
            type="button"
            :aria-expanded="sidebarOpen"
            aria-label="Open sidebar"
            class="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors"
            @click="sidebarOpen = true"
          >
            <svg class="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <line x1="3" y1="6" x2="21" y2="6" />
              <line x1="3" y1="12" x2="21" y2="12" />
              <line x1="3" y1="18" x2="21" y2="18" />
            </svg>
          </button>

          <div class="flex items-center gap-2 min-w-0">
            <span class="hidden sm:inline-block w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
            <h1 class="text-base sm:text-lg font-semibold text-slate-800 truncate capitalize">
              {{ pageTitle }}
            </h1>
          </div>
        </div>

        <div class="flex items-center gap-3 sm:gap-4 shrink-0">
          <NuxtLink
            to="/"
            target="_blank"
            class="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50/50 hover:text-emerald-900 transition-colors"
          >
            <svg class="w-3.5 h-3.5 text-emerald-600" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="10" />
              <path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
            <span>View Live Site</span>
            <svg class="w-3.5 h-3.5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
              <polyline points="15 3 21 3 21 9" />
              <line x1="10" y1="14" x2="21" y2="3" />
            </svg>
          </NuxtLink>

          <button
            type="button"
            @click="openLoginModal"
            title="Admin Account / Login"
            class="w-9 h-9 rounded-full bg-gradient-to-br from-emerald-900 to-emerald-950 text-amber-400 border border-amber-400/30 flex items-center justify-center text-xs font-bold shadow-sm select-none cursor-pointer"
          >
            AD
          </button>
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
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      @click.self="showLoginModal = false"
    >
      <div class="w-full max-w-md rounded-2xl bg-white p-6 sm:p-8 shadow-2xl border border-slate-200">
        <div class="mb-6 flex items-start justify-between">
          <div>
            <p class="text-xs font-bold uppercase tracking-[0.2em] text-amber-600">
              Samlot Diamond Resort
            </p>
            <h2 class="mt-1 text-2xl font-bold text-slate-900">
              Admin Sign In
            </h2>
          </div>
          <button
            type="button"
            @click="showLoginModal = false"
            class="text-slate-400 hover:text-slate-700 text-lg leading-none cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div v-if="loginError" class="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-xs text-red-700">
          {{ loginError }}
        </div>

        <form @submit.prevent="handleQuickLogin" class="space-y-4">
          <div>
            <label class="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Username / Email
            </label>
            <input
              v-model="loginForm.username"
              type="text"
              required
              autocomplete="username"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-800 focus:outline-none"
            >
          </div>

          <div>
            <label class="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Password
            </label>
            <input
              v-model="loginForm.password"
              type="password"
              required
              autocomplete="current-password"
              class="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-emerald-800 focus:outline-none"
            >
          </div>

          <div class="flex items-center justify-between pt-2 gap-3">
            <NuxtLink
              to="/admin/login"
              @click="showLoginModal = false"
              class="text-xs font-medium text-emerald-800 hover:underline"
            >
              Full Login Page
            </NuxtLink>

            <button
              type="submit"
              :disabled="loginLoading"
              class="rounded-xl bg-emerald-950 px-5 py-2.5 text-sm font-semibold text-amber-400 hover:bg-emerald-900 disabled:opacity-60 cursor-pointer"
            >
              {{ loginLoading ? 'Signing in...' : 'Sign In' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>