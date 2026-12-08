<!-- app/pages/admin/login.vue -->
<script setup lang="ts">
definePageMeta({
  layout: false,
})

useHead({
  title: 'Admin Login | Samlot Diamond Resort',
})

const { client } = useApi()
const accessToken = useCookie<string | null>('access_token', { maxAge: 60 * 60 * 24 })
const refreshToken = useCookie<string | null>('refresh_token', { maxAge: 60 * 60 * 24 * 7 })

const form = reactive({
  username: '',
  password: '',
})

const loading = ref(false)
const errorMessage = ref('')

const handleLogin = async () => {
  errorMessage.value = ''
  if (loading.value) return

  const username = form.username.trim()
  if (!username || !form.password) {
    errorMessage.value = 'Username and password are required.'
    return
  }

  loading.value = true
  try {
    const res: any = await client('/accounts/login/', {
      method: 'POST',
      body: {
        username,
        password: form.password,
      },
    })

    const token = res?.access || res?.token || null
    if (!token) {
      errorMessage.value = 'Login response did not include an access token.'
      return
    }

    accessToken.value = token
    if (res?.refresh) {
      refreshToken.value = res.refresh
    }

    await navigateTo('/admin')
  } catch (err: any) {
    errorMessage.value =
      err?.data?.detail ||
      err?.data?.non_field_errors?.[0] ||
      'Invalid credentials. Please check your username and password.'
  } finally {
    loading.value = false
  }
}

const inputClass =
  'w-full rounded-xl border border-neutral-200 bg-[#FAF9F6] px-4 py-3 text-sm text-neutral-900 outline-none transition placeholder:text-neutral-400 focus:border-[#17362D] focus:bg-white focus:ring-2 focus:ring-[#17362D]/15'
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-[#F7F5F0] px-4 py-12 font-['Inter',sans-serif] text-[#17362D] selection:bg-[#D4AF37]/30">
    <div class="w-full max-w-md rounded-[2rem] border border-[#17362D]/10 bg-white p-7 sm:p-9 shadow-[0_20px_50px_-20px_rgba(23,54,45,0.16)]">
      <!-- Brand Header -->
      <div class="mb-8 text-center">
        <div class="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#17362D]/10 bg-[#FAF9F6] p-2 shadow-xs">
          <img
            src="/logo/samlot-diamond-logo-v1.webp"
            alt="Samlot Diamond Resort"
            class="h-full w-full object-contain"
          >
        </div>

        <div class="flex items-center justify-center gap-2.5">
          <span class="h-px w-6 bg-[#C8A45D]" />
          <p class="font-['Cinzel'] text-[11px] font-semibold uppercase tracking-[0.28em] text-[#9E7C38]">
            Samlot Diamond Resort
          </p>
          <span class="h-px w-6 bg-[#C8A45D]" />
        </div>

        <h1 class="mt-2 font-['Cinzel'] text-3xl font-medium text-[#17362D]">
          Admin Portal
        </h1>
        <p class="mt-1 text-xs sm:text-sm text-neutral-500">
          Sign in to manage resort operations &amp; content
        </p>
      </div>

      <!-- Error Alert -->
      <div
        v-if="errorMessage"
        class="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-700"
      >
        {{ errorMessage }}
      </div>

      <!-- Login Form -->
      <form @submit.prevent="handleLogin" class="space-y-4">
        <div>
          <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
            Username / Email
          </label>
          <input
            v-model="form.username"
            type="text"
            required
            autocomplete="username"
            placeholder="Enter admin username or email"
            :class="inputClass"
          >
        </div>

        <div>
          <label class="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
            Password
          </label>
          <input
            v-model="form.password"
            type="password"
            required
            autocomplete="current-password"
            placeholder="Enter password"
            :class="inputClass"
          >
        </div>

        <button
          type="submit"
          :disabled="loading"
          class="mt-2 w-full cursor-pointer rounded-full bg-[#17362D] py-3.5 text-xs sm:text-sm font-semibold uppercase tracking-wider text-[#D4AF37] shadow-md transition hover:bg-[#1f473b] disabled:opacity-60"
        >
          {{ loading ? 'Signing in...' : 'Sign In' }}
        </button>
      </form>

      <!-- Footer Link -->
      <div class="mt-6 border-t border-neutral-100 pt-5 text-center">
        <NuxtLink
          to="/"
          class="text-xs font-medium text-neutral-500 transition hover:text-[#17362D]"
        >
          ← Back to Resort Website
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
