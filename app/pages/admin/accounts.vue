<script setup lang="ts">
import { accountError, staffRoleLabel, type StaffAccount } from '~/utils/adminAccounts'
import type { PaginatedResponse } from '~/composables/useApi'

definePageMeta({ layout: 'admin', middleware: ['admin-auth', 'staff-admin'], title: 'Staff accounts' })

type Option = { id: number; name: string }
type Directory = PaginatedResponse<StaffAccount> & { summary: { total: number; active: number; inactive: number } }
const { client } = useApi()
const directory = shallowRef<Directory>()
const options = ref<{ roles: [string, string][]; groups: Option[]; permissions: Option[] }>()
const search = ref('')
const role = ref('')
const status = ref('')
const page = ref(1)
const pending = ref(false)
const saving = ref(false)
const error = ref('')
const formError = ref('')
const notice = ref('')
const editor = ref<HTMLDialogElement>()
const confirmation = ref<HTMLDialogElement>()
const selected = ref<StaffAccount>()
const action = ref<StaffAccount>()
const permissionSearch = ref('')
const form = reactive({ username: '', email: '', first_name: '', last_name: '', role: 'receptionist', password: '',
  groups: [] as number[], user_permissions: [] as number[], is_active: true })
const permissionRows = computed(() => options.value?.permissions.filter(
  item => item.name.toLowerCase().includes(permissionSearch.value.trim().toLowerCase()),
) || [])
const fieldClass = 'mt-1 block min-h-10 w-full rounded-md border border-[#17362D]/20 px-3 py-2 text-sm'
const buttonClass = 'min-h-10 rounded-md border border-[#17362D]/20 bg-white px-3 text-sm font-semibold disabled:opacity-50'
let request = 0

async function load(nextPage = page.value) {
  const current = ++request
  pending.value = true
  error.value = ''
  try {
    const response = await client<Directory>('/accounts/staff/', { query: { page: nextPage, search: search.value, role: role.value, status: status.value } })
    if (request !== current) return
    page.value = nextPage
    directory.value = response
  } catch (cause) {
    if (request === current) error.value = accountError(cause)
  } finally {
    if (request === current) pending.value = false
  }
}

async function loadOptions() {
  try {
    options.value = await client<NonNullable<typeof options.value>>('/accounts/staff/options/')
  } catch (cause) { error.value = accountError(cause) }
}

function openEditor(account?: StaffAccount, activate = false) {
  selected.value = account
  formError.value = ''
  permissionSearch.value = ''
  Object.assign(form, {
    username: account?.username || '', email: account?.email || '',
    first_name: account?.first_name || '', last_name: account?.last_name || '',
    role: account?.role || 'receptionist', password: '',
    groups: [...(account?.groups || [])], user_permissions: [...(account?.user_permissions || [])],
    is_active: activate || (account?.is_active ?? true),
  })
  editor.value?.showModal()
}

async function save() {
  if (saving.value) return
  saving.value = true
  formError.value = ''
  const account = selected.value
  try {
    const { password, role: nextRole, ...fields } = form
    await client(account ? '/accounts/staff/' + account.id + '/' : '/accounts/staff/', {
      method: account ? 'PATCH' : 'POST',
      body: { ...fields, ...(!account || nextRole !== account.role ? { role: nextRole } : {}), ...(password ? { password } : {}) },
    })
    editor.value?.close()
    notice.value = account ? 'Staff account updated.' : 'Staff account created.'
    await load(1)
  } catch (cause) { formError.value = accountError(cause) }
  finally { saving.value = false }
}

function confirmLifecycle(account: StaffAccount) {
  action.value = account
  formError.value = ''
  confirmation.value?.showModal()
}

async function updateLifecycle() {
  const account = action.value
  if (!account || saving.value) return
  if (!account.is_active) {
    confirmation.value?.close()
    openEditor(account, true)
    return
  }
  saving.value = true
  formError.value = ''
  try {
    await client('/accounts/staff/' + account.id + '/', { method: 'PATCH', body: { is_active: false } })
    confirmation.value?.close()
    notice.value = 'Staff account deactivated.'
    await load(1)
  } catch (cause) { formError.value = accountError(cause) }
  finally { saving.value = false }
}

onMounted(async () => {
  await load(1)
  await loadOptions()
})
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-['Cinzel'] text-2xl font-semibold">Staff accounts</h1>
      <button type="button" :disabled="!options" class="min-h-10 rounded-md bg-[#17362D] px-4 text-sm font-semibold text-white disabled:opacity-50" @click="openEditor()">Add staff member</button>
    </header>
    <dl v-if="directory" class="grid grid-cols-3 gap-2 sm:gap-4">
      <div v-for="item in [{ label: 'Total staff', value: directory.summary.total }, { label: 'Active', value: directory.summary.active }, { label: 'Inactive', value: directory.summary.inactive }]" :key="item.label" class="rounded-lg border bg-white p-3 sm:p-4">
        <dt class="text-sm">{{ item.label }}</dt><dd class="mt-1 text-xl font-semibold tabular-nums">{{ item.value }}</dd>
      </div>
    </dl>
    <p v-if="notice" role="status" class="rounded-md bg-emerald-50 p-3 text-sm">{{ notice }}</p>
    <p v-if="error" role="alert" class="rounded-md bg-red-50 p-3 text-sm text-red-800">{{ error }}</p>
    <section class="overflow-hidden rounded-xl border bg-white" aria-label="Staff directory">
      <form class="flex flex-wrap items-end gap-3 border-b p-4" @submit.prevent="load(1)">
        <label class="min-w-40 flex-1 text-sm font-medium">Search staff<input v-model="search" type="search" :class="fieldClass" placeholder="Name, username, or email"></label>
        <label class="text-sm font-medium">Role<select v-model="role" :class="fieldClass"><option value="">All roles</option><option v-for="[value, label] in options?.roles" :key="value" :value="value">{{ label }}</option></select></label>
        <label class="text-sm font-medium">Status<select v-model="status" :class="fieldClass"><option value="">All statuses</option><option value="active">Active</option><option value="inactive">Inactive</option></select></label>
        <button :class="buttonClass" :disabled="pending">Apply filters</button>
      </form>
      <p v-if="pending" role="status" class="p-4 text-sm">Loading staff accounts...</p>
      <p v-else-if="directory && !directory.results.length" class="p-5 text-sm">No staff accounts match the filters.</p>
      <div v-else-if="directory" class="overflow-x-auto">
        <table class="w-full min-w-[42rem] text-left text-sm">
          <thead class="border-b bg-[#FAF9F6]"><tr><th scope="col" class="p-3">Account</th><th scope="col" class="p-3">Role</th><th scope="col" class="p-3">Status</th><th scope="col" class="p-3">Telegram</th><th scope="col" class="p-3 text-right">Actions</th></tr></thead>
          <tbody class="divide-y">
            <tr v-for="account in directory.results" :key="account.id">
              <td class="p-3"><strong>{{ [account.first_name, account.last_name].filter(Boolean).join(' ') || account.username }}</strong><p class="text-xs text-[#17362D]/75">{{ account.username }} &middot; {{ account.email }}</p></td>
              <td class="p-3">{{ account.is_superuser ? 'Superuser' : staffRoleLabel(account.role) }}</td>
              <td class="p-3"><span class="rounded-md px-2 py-1 text-xs font-semibold" :class="account.is_active ? 'bg-emerald-50' : 'bg-gray-100'">{{ account.is_active ? 'Active' : 'Inactive' }}</span></td>
              <td class="p-3">{{ account.telegram_connected ? 'Connected' : 'Disconnected' }}</td>
              <td class="p-3"><div class="flex justify-end gap-2"><button type="button" :class="buttonClass" :disabled="!options" @click="openEditor(account)">Edit</button><button type="button" :class="buttonClass" :disabled="!options" @click="confirmLifecycle(account)">{{ account.is_active ? 'Deactivate' : 'Activate' }}</button></div></td>
            </tr>
          </tbody>
        </table>
      </div>
      <nav v-if="directory?.next || directory?.previous" aria-label="Staff pages" class="flex items-center justify-end gap-2 border-t p-3">
        <button type="button" :class="buttonClass" :disabled="pending || !directory.previous" @click="load(page - 1)">Previous</button>
        <span class="text-sm">Page {{ page }}</span>
        <button type="button" :class="buttonClass" :disabled="pending || !directory.next" @click="load(page + 1)">Next</button>
      </nav>
    </section>

    <dialog ref="editor" aria-labelledby="staff-editor-title" class="m-auto max-h-[90dvh] w-[min(94vw,42rem)] rounded-xl bg-white p-5 text-[#17362D] shadow-xl backdrop:bg-black/40" @close="form.password = ''">
      <h2 id="staff-editor-title" class="text-lg font-semibold">{{ selected ? 'Edit staff member' : 'Add staff member' }}</h2>
      <p v-if="formError" role="alert" class="mt-3 text-sm text-red-800">{{ formError }}</p>
      <form class="mt-4 space-y-4" @submit.prevent="save">
        <fieldset :disabled="saving" class="grid gap-3 sm:grid-cols-2">
          <label class="text-sm">Username<input v-model.trim="form.username" required maxlength="150" :class="fieldClass"></label>
          <label class="text-sm">Email<input v-model.trim="form.email" type="email" required maxlength="254" :class="fieldClass"></label>
          <label class="text-sm">First name<input v-model.trim="form.first_name" maxlength="150" :class="fieldClass"></label>
          <label class="text-sm">Last name<input v-model.trim="form.last_name" maxlength="150" :class="fieldClass"></label>
          <label class="text-sm">Role<select v-model="form.role" :class="fieldClass"><option v-if="selected && !options?.roles.some(([key]) => key === selected?.role)" :value="selected.role">{{ staffRoleLabel(selected.role) }}</option><option v-for="[value, label] in options?.roles" :key="value" :value="value">{{ label }}</option></select></label>
          <label class="text-sm">{{ selected ? 'New password' : 'Initial password' }}<input v-model="form.password" type="password" autocomplete="new-password" maxlength="128" :required="!selected || (!selected.is_active && form.is_active)" :class="fieldClass"></label>
          <p v-if="selected?.is_active" class="text-xs sm:col-span-2">Leave the password blank to keep it. Setting a new password signs the user out.</p>
          <fieldset class="rounded-md border p-3 sm:col-span-2">
            <legend class="px-1 text-sm font-semibold">Permission groups</legend>
            <p v-if="!options?.groups.length" class="text-xs">No groups configured.</p>
            <div class="grid max-h-32 gap-2 overflow-auto sm:grid-cols-2"><label v-for="group in options?.groups" :key="group.id" class="flex items-start gap-2 text-sm"><input v-model="form.groups" type="checkbox" :value="group.id">{{ group.name }}</label></div>
          </fieldset>
          <fieldset class="rounded-md border p-3 sm:col-span-2">
            <legend class="px-1 text-sm font-semibold">Direct permissions</legend>
            <input v-model="permissionSearch" type="search" aria-label="Search permissions" placeholder="Search permissions" :class="fieldClass">
            <div class="mt-3 grid max-h-44 gap-2 overflow-auto"><label v-for="permission in permissionRows" :key="permission.id" class="flex items-start gap-2 text-sm"><input v-model="form.user_permissions" type="checkbox" :value="permission.id">{{ permission.name }}</label></div>
          </fieldset>
        </fieldset>
        <div class="flex justify-end gap-2">
          <button type="button" :class="buttonClass" :disabled="saving" @click="editor?.close()">Cancel</button>
          <button type="submit" :disabled="saving" class="min-h-10 rounded-md bg-[#17362D] px-3 text-sm font-semibold text-white">{{ saving ? 'Saving...' : 'Save account' }}</button>
        </div>
      </form>
    </dialog>

    <dialog ref="confirmation" aria-labelledby="staff-action-title" class="m-auto w-[min(94vw,26rem)] rounded-xl bg-white p-5 text-[#17362D] backdrop:bg-black/40">
      <h2 id="staff-action-title" class="text-lg font-semibold">{{ action?.is_active ? 'Deactivate' : 'Activate' }} {{ action?.username }}?</h2>
      <p class="mt-2 text-sm">{{ action?.is_active ? 'This signs the user out and disconnects Telegram.' : 'Set a new password before restoring access.' }}</p>
      <p v-if="formError" role="alert" class="mt-2 text-sm text-red-800">{{ formError }}</p>
      <div class="mt-4 flex justify-end gap-2"><button type="button" :class="buttonClass" :disabled="saving" @click="confirmation?.close()">Cancel</button><button type="button" :class="buttonClass" :disabled="saving" @click="updateLifecycle">{{ action?.is_active ? 'Deactivate account' : 'Continue' }}</button></div>
    </dialog>
  </div>
</template>
