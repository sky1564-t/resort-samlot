
<script setup lang="ts">
import { accountError, staffRoleLabel } from '~/utils/adminAccounts'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'My account' })

// Define the profile type
type Profile = { username: string; email: string; first_name: string; last_name: string; phone: string; role: string; is_superuser: boolean }
const { client } = useApi()
const { settings } = useNotifications()
const { data: account, error } = await useAsyncData('my-admin-account', () => client<Profile>('/accounts/me/'))
const telegram = ref<boolean>()
const profile = reactive({ first_name: '', last_name: '', email: '', phone: '' })

// Sync profile with account data
watch(account, value => {
  if (value) Object.assign(profile, { first_name: value.first_name, last_name: value.last_name, email: value.email, phone: value.phone })
}, { immediate: true })
const credentials = reactive({ current_password: '', password: '', confirm: '' })
const busy = ref(false)
const profileError = ref('')
const passwordError = ref('')
const notice = ref('')
const inputClass = 'mt-1 block min-h-10 w-full rounded-md border border-[#17362D]/20 px-3 py-2 text-sm'

onMounted(async () => {
  try { telegram.value = (await settings()).connected } catch { telegram.value = undefined }
})

// Save profile changes
async function saveProfile() {
  if (busy.value) return
  busy.value = true
  profileError.value = ''
  notice.value = ''
  try {
    account.value = await client<Profile>('/accounts/me/profile/', { method: 'PATCH', body: profile })
    notice.value = 'Profile saved.'
  } catch (cause) { profileError.value = accountError(cause) }
  finally { busy.value = false }
}

const accessToken = useCookie<string | null>('access_token')
const refreshToken = useCookie<string | null>('refresh_token')

// Change password
async function changePassword() {
  if (busy.value) return
  passwordError.value = ''

  // Validate new password and confirmation match
  if (credentials.password !== credentials.confirm) {
    passwordError.value = 'The new passwords must match.'
    return
  }
  // Validate new password length
  busy.value = true
  try {
    await client('/accounts/me/password/', {
      method: 'POST', body: { current_password: credentials.current_password, password: credentials.password },
    })
    accessToken.value = null
    refreshToken.value = null
    await navigateTo('/admin/login', { replace: true })
  } catch (cause) { passwordError.value = accountError(cause) }
  finally { busy.value = false }
}
</script>

<template>
  <div class="mx-auto max-w-4xl space-y-5">
    <h1 class="font-['Cinzel'] text-2xl font-semibold">My account</h1>
    <p v-if="error" role="alert" class="rounded-md bg-red-50 p-3 text-sm text-red-800">Your account could not be loaded.</p>
    <template v-if="account">
      <form class="space-y-4 rounded-xl border bg-white p-5" @submit.prevent="saveProfile">
        <h2 class="font-semibold">Profile</h2>
        <dl class="flex flex-wrap gap-x-8 gap-y-3 border-b pb-4 text-sm">
          <div><dt class="text-xs opacity-75">Username</dt><dd>{{ account.username }}</dd></div>
          <div><dt class="text-xs opacity-75">Role</dt><dd>{{ staffRoleLabel(account.role) }}<span v-if="account.is_superuser"> &middot; Superuser</span></dd></div>
          <div><dt class="text-xs opacity-75">Telegram</dt><dd>{{ telegram === undefined ? 'Status unavailable' : telegram ? 'Connected' : 'Disconnected' }} &middot; <NuxtLink to="/admin/notifications" class="underline">Manage</NuxtLink></dd></div>
        </dl>
        <p v-if="notice" role="status" class="text-sm">{{ notice }}</p>
        <p v-if="profileError" role="alert" class="text-sm text-red-800">{{ profileError }}</p>
        <fieldset :disabled="busy" class="grid gap-3 sm:grid-cols-2">
          <label class="text-sm">First name<input v-model.trim="profile.first_name" maxlength="150" :class="inputClass"></label>
          <label class="text-sm">Last name<input v-model.trim="profile.last_name" maxlength="150" :class="inputClass"></label>
          <label class="text-sm">Email<input v-model.trim="profile.email" type="email" required maxlength="254" :class="inputClass"></label>
          <label class="text-sm">Phone<input v-model.trim="profile.phone" type="tel" maxlength="20" :class="inputClass"></label>
        </fieldset>
        <button :disabled="busy" class="min-h-10 rounded-md bg-[#17362D] px-3 text-sm font-semibold text-white disabled:opacity-50">Save profile</button>
      </form>

      <form class="space-y-4 rounded-xl border bg-white p-5" @submit.prevent="changePassword">
        <h2 class="font-semibold">Change password</h2>
        <p class="text-sm">You’ll sign in again after changing your password.</p>
        <p v-if="passwordError" role="alert" class="text-sm text-red-800">{{ passwordError }}</p>
        <fieldset :disabled="busy" class="grid max-w-sm gap-3">
          <label class="text-sm">Current password<input v-model="credentials.current_password" required type="password" autocomplete="current-password" maxlength="128" :class="inputClass"></label>
          <label class="text-sm">New password<input v-model="credentials.password" required type="password" autocomplete="new-password" maxlength="128" :class="inputClass"></label>
          <label class="text-sm">Confirm new password<input v-model="credentials.confirm" required type="password" autocomplete="new-password" maxlength="128" :class="inputClass"></label>
        </fieldset>
        <button :disabled="busy" class="min-h-10 rounded-md bg-[#17362D] px-3 text-sm font-semibold text-white disabled:opacity-50">Change password</button>
      </form>
    </template>
  </div>
</template>
