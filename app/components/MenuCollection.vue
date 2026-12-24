<script setup lang="ts">
import type { MenuProduct } from '~/types/menuProduct'

const props = defineProps<{ id: string, title: string, items: MenuProduct[], pending: boolean, failed: boolean }>()
defineEmits<{ retry: [] }>()
const activeCategory = ref('')
const search = ref('')
const { t, kh, msg, translated } = useResortLanguage()
// keep both search fields specific to their section
const searchLabel = computed(() => props.id === 'full-menu'
  ? t('Search menu', 'ស្វែងរកម្ហូប')
  : t('Search orchard', 'ស្វែងរកផ្លែឈើ'))

// search both scripts even when a keyboard inserts invisible word breaks
function searchable(value: string) {
  return value.normalize('NFC').toLowerCase().replace(/[\u200b-\u200d\ufeff]/g, '').trim()
}

// build filters from the categories present in this section
const categories = computed(() => [
  { key: '', label: t('All items', 'ទាំងអស់') },
  ...Array.from(new Set(props.items.map(item => item.category).filter(Boolean)), key => ({
    key, label: key.replace(/[_-]+/g, ' ').replace(/\b[a-z]/g, letter => letter.toUpperCase()),
  })),
])
// keep search local to this collection
const filteredItems = computed(() => {
  const terms = searchable(search.value).split(/\s+/)
  return props.items.filter(item => {
    if (activeCategory.value && item.category !== activeCategory.value) return false
    const text = searchable([item.name, item.description, item.category?.replace(/[_-]/g, ' ')].join(' '))
    return terms.every(term => text.includes(term))
  })
})

// reset only the browsing controls and leave the cart intact
function resetFilters() {
  search.value = ''
  activeCategory.value = ''
}
</script>

<template>
    <section :id="id" class="store mx-auto max-w-7xl px-4 sm:px-6 lg:px-8" :aria-labelledby="id + '-heading'">
      <header>
        <h2 :id="id + '-heading'" :lang="kh ? 'km' : 'en'">
          {{ t(title, id === 'full-menu' ? 'អាហារ' : 'ចម្ការ') }}
        </h2>
        <label v-if="items.length && !failed" class="resort-field search">
          <svg aria-hidden="true" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>
          <input v-model="search" type="search" :aria-label="searchLabel"
            :placeholder="searchLabel" :lang="contentLanguage(search || searchLabel)" autocomplete="off">
        </label>
      </header>
      <div v-if="categories.length > 2 && !failed" class="filters" role="group" :aria-label="msg('MenuCategories')">
        <button v-for="cat in categories" :key="cat.key" type="button" :lang="contentLanguage(translated(cat.label))"
          :aria-pressed="activeCategory === cat.key" @click="activeCategory = cat.key">{{ translated(cat.label) }}</button>
      </div>
      <p class="sr-only" role="status">{{ pending ? msg('MenuLoading') : filteredItems.length + ' ' + msg('Matches') }}</p>
      <div v-if="failed" role="alert" class="resort-state notice">{{ msg('TheMenuCouldNotLoad') }} <button @click="$emit('retry')">{{ msg('TryAgain') }}</button></div>
      <MenuProductGrid v-else-if="pending || filteredItems.length" :products="filteredItems" :pending="pending" />
      <div v-else class="resort-state notice">
        {{ items.length ? t('No matching items.', 'រកមិនឃើញទំនិញ។') : t('No items are listed at the moment.', 'មិនទាន់មានទំនិញទេ។') }}
        <button v-if="items.length" @click="resetFilters">{{ t('Clear filters', 'សម្អាតតម្រង') }}</button>
      </div>
    </section>
</template>

<style scoped>
.store { padding-block: clamp(24px,4vw,48px); scroll-margin-top: 86px }
header { margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center; gap: 16px; flex-wrap: wrap }
h2 { margin:0; font-size:clamp(28px, 2.6vw, 36px); line-height:1.25 }
h2:lang(km) { line-height:1.65 }
.store .resort-field.search { border-radius:999px; box-shadow:0 2px 6px #10382e05 }

.resort-field.search { display: flex; align-items: center; gap: 10px; width: min(100%,340px); background: white; padding-inline: 16px; padding-block: 0 }
.search svg { width: 21px; stroke: var(--resort-forest); stroke-width: 1.7; fill: none; flex: none }
.search input { width: 100%; min-width: 0; min-height: 48px; outline: none; background: transparent; font-size: 16px }
.filters { display: flex; gap: 8px; flex-wrap: wrap; margin: 24px 0; border-top: 1px solid var(--resort-line); padding-top: 20px }
.filters button { min-height: 44px; padding: 8px 16px; border-radius: 24px; color: var(--resort-forest); background: var(--resort-surface); font-weight: 600; border: 1px solid var(--resort-line) }
.filters button:hover { border-color: var(--resort-forest) }
.filters [aria-pressed=true] { background: var(--resort-forest); color: white }
/* show one focus ring around the icon and input together */
.search input:focus-visible { outline: none !important; box-shadow: none }
.resort-field.search:focus-within {
  border-color: #507669;
  box-shadow: 0 0 0 3px rgb(16 56 46 / 9%);
}
.search input::placeholder { color: var(--resort-muted); opacity: 1 }
@media (forced-colors: active) {
  .resort-field.search:focus-within { outline: 2px solid Highlight }
}
button:focus-visible { outline: 2px solid var(--resort-forest); outline-offset: 2px }
.notice { padding: var(--card-pad); margin-top: 16px }
.notice button { text-decoration: underline; min-height: 44px; font-weight: 600 }
@media(max-width:900px){ .resort-field.search { width: 100% } .filters { margin-block: 14px; padding-top: 12px } .filters button { padding-inline: 12px } }
@media(prefers-reduced-motion:no-preference){ .filters button { transition: background-color .2s, color .2s } }
.store + .store { position:relative; isolation:isolate; border-top:1px solid var(--resort-line) }
.store + .store::before { content:""; position:absolute; inset:0 calc(50% - 50vw); background:var(--resort-sage); z-index:-1 }
.store :deep(.menu-card) { box-shadow:0 6px 18px #10382e0a; border-radius:16px }
.store :deep(.menu-grid .menu-card:is(:hover,:focus-within)) { box-shadow:0 10px 26px #10382e16 }
.store :deep(.menu-grid .menu-card .purchase) { padding-top:16px }
@media (max-width: 539px) {
  header { gap:12px }
}
/* keep each product in a regular grid slot even after filtering */
.store :deep(.menu-grid) {
  grid-template-columns: repeat(var(--menu-columns, 1), minmax(0, 1fr));
  gap: clamp(12px, 1.6vw, 22px);
}
@media (min-width: 540px) { .store { --menu-columns: 2 } }
@media (min-width: 900px) { .store { --menu-columns: 3 } }
@media (min-width: 1120px) { .store { --menu-columns: 4 } }
</style>
