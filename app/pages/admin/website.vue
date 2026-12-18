<script setup lang="ts">
import { websiteDefaults, type WebsiteImageSlot, type WebsiteSettings } from '~/utils/websiteSettings'

definePageMeta({ layout: 'admin', middleware: ['admin-auth'], title: 'Website Settings' })

type FieldKey = keyof typeof websiteDefaults
type Field = { key: FieldKey; label: string; max: number; type?: 'email' | 'url'; multiline?: boolean; required?: boolean }
const tabs: { name: string; fields: Field[]; image?: WebsiteImageSlot }[] = [
  { name: 'General', fields: [
    { key: 'site_name', label: 'Website name', max: 120, required: true },
    { key: 'public_hours', label: 'Visitor information', max: 250, multiline: true },
  ] },
  { name: 'Branding', image: 'logo', fields: [
    { key: 'brand_name', label: 'Short brand name', max: 80, required: true },
  ] },
  { name: 'Contact & location', fields: [
    { key: 'email', label: 'Public email', max: 254, type: 'email' },
    { key: 'phone', label: 'Public phone number', max: 40 },
    { key: 'address', label: 'Location heading', max: 250 },
    { key: 'street_address', label: 'Street address', max: 250 },
    { key: 'map_url', label: 'Directions link', max: 500, type: 'url' },
  ] },
  { name: 'Social links', fields: [
    { key: 'facebook_url', label: 'Facebook URL', max: 500, type: 'url' },
    { key: 'instagram_url', label: 'Instagram URL', max: 500, type: 'url' },
    { key: 'telegram_url', label: 'Public Telegram URL', max: 500, type: 'url' },
  ] },
  { name: 'SEO', image: 'sharing_image', fields: [
    { key: 'seo_title', label: 'Homepage title', max: 120 },
    { key: 'seo_description', label: 'Default SEO description', max: 320, multiline: true },
  ] },
  { name: 'Footer', fields: [
    { key: 'footer_description', label: 'Footer description', max: 500, multiline: true },
    { key: 'footer_copyright', label: 'Copyright line', max: 250 },
  ] },
]
const sectionHelp = [
  'Set the public site name and visitor information shown on the contact page.',
  'Manage the name and logo used in the site header and footer.',
  'Update the public contact details, address, and directions link.',
  'Add links to the resort\'s public social accounts.',
  'Set the homepage search title and default social sharing content.',
  'Edit the description and copyright shown at the bottom of public pages.',
]
const imageLabels = { logo: 'Website logo', sharing_image: 'Social sharing image' }
const slots: WebsiteImageSlot[] = ['logo', 'sharing_image']
const { client } = useApi()
const publicSettings = useWebsiteSettings()
const active = ref(0)
const current = computed(() => tabs[active.value]!)
const saved = ref<WebsiteSettings>()
const draft = reactive({ ...websiteDefaults })
const uploads = reactive<Partial<Record<WebsiteImageSlot, File>>>({})
const previews = reactive<Partial<Record<WebsiteImageSlot, string>>>({})
const removals = reactive<Partial<Record<WebsiteImageSlot, boolean>>>({})
const errors = ref<Record<string, string>>({})
const message = ref('')
const problem = ref('')
const loading = ref(true)
const saving = ref(false)
const dirty = computed(() => !!saved.value && (
  (Object.keys(websiteDefaults) as FieldKey[]).some(key => draft[key] !== saved.value?.[key]) ||
  slots.some(slot => uploads[slot] || removals[slot])
))
const inputClass = 'block w-full rounded-md border border-[#17362D]/25 bg-white px-3 py-2.5 text-base leading-6 text-[#17362D] shadow-sm placeholder:text-[#17362D]/55 focus-visible:border-[#866737] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#AD883E]/30 aria-invalid:border-red-600 aria-invalid:focus-visible:ring-red-200 disabled:bg-[#F5F4F0] sm:text-sm'

// release temporary preview urls when an image changes or the editor closes.
function clearPreview(slot: WebsiteImageSlot) {
  if (previews[slot]) URL.revokeObjectURL(previews[slot])
  delete previews[slot]
  delete uploads[slot]
}

function reset(settings: WebsiteSettings) {
  saved.value = settings
  for (const key of Object.keys(websiteDefaults) as FieldKey[]) draft[key] = settings[key]
  for (const slot of slots) {
    clearPreview(slot)
    delete removals[slot]
  }
  errors.value = {}
}

async function loadSettings() {
  loading.value = true
  problem.value = ''
  try {
    reset(await client<WebsiteSettings>('/website/settings/admin/'))
  } catch (error) {
    problem.value = (error as { statusCode?: number }).statusCode === 403
      ? 'You do not have permission to manage website settings.'
      : 'Website settings could not be loaded.'
  } finally {
    loading.value = false
  }
}

function selectImage(slot: WebsiteImageSlot, event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  clearPreview(slot)
  delete removals[slot]
  delete errors.value[slot]
  uploads[slot] = file
  previews[slot] = URL.createObjectURL(file)
}

function imagePreview(slot: WebsiteImageSlot) {
  return previews[slot] || (!removals[slot] && saved.value?.images[slot]?.url) || ''
}

// save all edited tabs together and open the first tab with a validation error.
async function saveSettings() {
  if (!dirty.value || saving.value) return
  saving.value = true
  message.value = ''
  problem.value = ''
  errors.value = {}
  try {
    const form = new FormData()
    for (const key of Object.keys(websiteDefaults) as FieldKey[]) {
      if (draft[key] !== saved.value?.[key]) form.set(key, draft[key])
    }
    for (const slot of slots) {
      const file = uploads[slot]
      if (file) form.set(slot, file)
      else if (removals[slot]) form.set('remove_' + slot, 'true')
    }
    const result = await client<WebsiteSettings>('/website/settings/admin/', { method: 'PATCH', body: form })
    reset(result)
    publicSettings.value = result
    message.value = 'Website settings saved.'
  } catch (error) {
    const data = (error as { data?: Record<string, unknown> }).data
    for (const [key, value] of Object.entries(data || {})) {
      if (Array.isArray(value) && typeof value[0] === 'string') errors.value[key] = value[0]
    }
    const tab = tabs.findIndex(section => section.fields.some(field => errors.value[field.key]) ||
      (section.image && errors.value[section.image]))
    if (tab >= 0) active.value = tab
    problem.value = tab >= 0 ? 'Review the highlighted fields.' : 'Website settings could not be saved.'
  } finally {
    saving.value = false
  }
}

function confirmUnload(event: BeforeUnloadEvent) {
  if (!dirty.value) return
  event.preventDefault()
  event.returnValue = ''
}

onBeforeRouteLeave(() => !dirty.value || window.confirm('Leave without saving your website settings?'))
onMounted(() => {
  window.addEventListener('beforeunload', confirmUnload)
  void loadSettings()
})
onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', confirmUnload)
  slots.forEach(clearPreview)
})
</script>

<template>
  <div class="mx-auto max-w-6xl space-y-5 text-[#17362D]">
    <header class="flex flex-wrap items-center justify-between gap-3">
      <h1 class="font-['Cinzel'] text-2xl font-semibold sm:text-3xl">Website settings</h1>
      <NuxtLink to="/admin/hero" class="rounded-md border border-[#17362D]/20 bg-white px-3 py-2 text-sm font-semibold hover:bg-[#F7F5EE]">Manage hero banners</NuxtLink>
    </header>

    <p v-if="loading" role="status" class="rounded-xl border border-[#17362D]/15 bg-white p-5 text-sm">Loading website settings...</p>
    <p v-if="problem" role="alert" class="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
      {{ problem }} <button v-if="!saved && !loading" type="button" class="font-semibold underline" @click="loadSettings">Retry</button>
    </p>

    <form v-if="saved" class="grid rounded-xl border border-[#17362D]/15 bg-white md:grid-cols-[12rem_minmax(0,1fr)]" @submit.prevent="saveSettings">
      <nav aria-label="Settings sections" class="min-w-0 border-b border-[#17362D]/10 bg-[#FAF9F6] p-2 md:rounded-l-xl md:border-b-0 md:border-r md:p-3">
        <div class="flex gap-1 overflow-x-auto pb-1 md:grid md:overflow-visible md:pb-0">
          <button
            v-for="(tab, index) in tabs"
            :key="tab.name"
            type="button"
            :aria-pressed="active === index"
            class="min-h-10 shrink-0 rounded-md border-l-2 px-3 text-left text-sm font-semibold focus-visible:outline-[#997a35]"
            :class="active === index ? 'border-[#AD883E] bg-[#EBF0EB]' : 'border-transparent hover:bg-[#F1EFE8]'"
            @click="active = index"
          >
            {{ tab.name }}
          </button>
        </div>
      </nav>

      <div class="min-w-0">
        <section aria-labelledby="website-settings-section" class="p-4 sm:p-6 lg:px-8">
          <header class="mb-6 border-b border-[#17362D]/10 pb-4">
            <h2 id="website-settings-section" class="text-lg font-semibold">{{ current.name }}</h2>
            <p class="mt-1 text-sm text-[#17362D]/75">{{ sectionHelp[active] }}</p>
          </header>
          <fieldset :disabled="saving" class="grid max-w-2xl gap-5 sm:grid-cols-2">
            <legend class="sr-only">{{ current.name }} settings</legend>
            <div v-for="field in current.fields" :key="field.key" class="min-w-0 space-y-1.5" :class="{ 'sm:col-span-2': field.multiline || field.type === 'url' || current.fields.length <= 2 }">
              <div class="flex flex-wrap items-baseline justify-between gap-x-3">
                <label :for="field.key" class="text-sm font-semibold">{{ field.label }}</label>
                <span v-if="field.required" class="text-xs text-[#17362D]/75">Required</span>
              </div>
              <textarea v-if="field.multiline" :id="field.key" v-model="draft[field.key]" :maxlength="field.max"
                :class="[inputClass, 'min-h-28 resize-y']" :aria-invalid="!!errors[field.key]"
                :aria-describedby="errors[field.key] ? field.key + '-error ' + field.key + '-length' : field.key + '-length'" rows="3" />
              <input v-else :id="field.key" v-model="draft[field.key]" :type="field.type || 'text'" :required="field.required"
                :maxlength="field.max" :class="[inputClass, 'min-h-11']" :aria-invalid="!!errors[field.key]" :aria-describedby="errors[field.key] ? field.key + '-error' : undefined">
              <div v-if="errors[field.key] || field.multiline" class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
                <p v-if="errors[field.key]" :id="field.key + '-error'" class="text-sm text-red-800">{{ errors[field.key] }}</p>
                <p v-if="field.multiline" :id="field.key + '-length'" class="ml-auto text-xs tabular-nums text-[#17362D]/75">{{ draft[field.key].length }} / {{ field.max }} characters</p>
              </div>
            </div>

            <div v-if="current.image" :key="current.image" class="grid items-start gap-4 rounded-lg border border-[#17362D]/15 bg-[#FAF9F6] p-4 sm:col-span-2 sm:grid-cols-[8rem_minmax(0,1fr)]">
              <div class="grid h-24 place-items-center rounded-md border border-[#17362D]/10 bg-white px-2">
                <img v-if="imagePreview(current.image)" :src="imagePreview(current.image)" :alt="imageLabels[current.image]" class="max-h-20 max-w-full object-contain">
                <span v-else class="text-center text-xs text-[#17362D]/75">No custom image</span>
              </div>
              <div class="min-w-0 space-y-2">
                <label :for="current.image" class="block text-sm font-semibold">{{ imageLabels[current.image] }}</label>
                <p class="text-xs text-[#17362D]/75">JPEG, PNG, WebP, or GIF</p>
                <input :id="current.image" type="file" accept="image/jpeg,image/png,image/webp,image/gif"
                  class="w-full min-w-0 text-sm file:mr-2 file:rounded-md file:border file:border-[#17362D]/20 file:bg-white file:px-2.5 file:py-1.5 file:font-semibold"
                  @change="selectImage(current.image, $event)">
                <button v-if="imagePreview(current.image)" type="button" class="block text-sm text-red-800 underline"
                  @click="clearPreview(current.image); removals[current.image] = !!saved.images[current.image]">Remove image</button>
                <p v-if="errors[current.image]" class="text-sm text-red-800">{{ errors[current.image] }}</p>
              </div>
            </div>
          </fieldset>
        </section>

        <footer class="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-br-xl border-t border-[#17362D]/10 bg-[#FAF9F6] px-4 py-3 text-sm sm:px-6 lg:px-8">
          <p role="status" class="mr-auto text-[#17362D]/75">{{ dirty ? 'Unsaved changes' : message || 'No unsaved changes' }}</p>
          <div class="ml-auto flex flex-wrap gap-2">
            <button v-if="dirty" type="button" :disabled="saving" class="min-h-10 rounded-md border border-[#17362D]/20 bg-white px-3 font-semibold disabled:opacity-40" @click="reset(saved)">Discard changes</button>
            <button type="submit" :disabled="!dirty || saving" class="min-h-10 rounded-md bg-[#17362D] px-3 font-semibold text-white disabled:bg-[#E9ECE8] disabled:text-[#52665D]">{{ saving ? 'Saving...' : 'Save settings' }}</button>
          </div>
        </footer>
      </div>
    </form>
  </div>
</template>
