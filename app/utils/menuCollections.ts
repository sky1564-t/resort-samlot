import type { MenuProduct } from '../types/menuProduct'

const diningKeys = new Set(['dining_set', 'celebration_addon', 'beverage', 'breakfast', 'khmer', 'western', 'drinks', 'dessert'])
const orchardKeys = new Set(['orchard_harvest', 'orchard_retail'])

// keep orchard keys consistent between the staff editor and the catalogue
export function isOrchardCategory(category: string) {
  return orchardKeys.has(category)
}

export const orchardSeasons = [
  { value: 'in_season', label: 'In season', km: 'ក្នុងរដូវកាល' },
  { value: 'coming_soon', label: 'Coming soon', km: 'មកដល់ឆាប់ៗនេះ' },
  { value: 'out_of_season', label: 'Out of season', km: 'ក្រៅរដូវកាល' },
] as const

// keep legacy availability and require both server approval and an eligible season
export function menuSale(item: MenuProduct) {
  const orchard = isOrchardCategory(item.category)
  const season = orchardSeasons.find(option => option.value === item.season_status)
  const permitted = item.is_active === true && item.is_orderable === true && item.availability === 'Available'
  if (item.season_status == null) {
    const seasonal = item.availability === 'Seasonal'
    return {
      permitted, label: permitted ? 'Available' : seasonal ? 'Seasonal' : 'Unavailable',
      km: orchard ? (permitted ? 'មានលក់' : seasonal ? 'តាមរដូវកាល' : 'មិនមានលក់') : '',
    }
  }
  if (!orchard || !season) return { permitted: false, label: 'Unavailable', km: '' }
  if (season.value === 'in_season' && !permitted) {
    return { permitted: false, label: 'Temporarily unavailable', km: 'ផ្អាកលក់ជាបណ្ដោះអាសន្ន' }
  }
  return { permitted: permitted && season.value === 'in_season', label: season.label, km: season.km }
}

// group only known cms categories and keep each product id once
export function menuCollections(menu: MenuProduct[]) {
  const dining: MenuProduct[] = []
  const orchard: MenuProduct[] = []
  const seen = new Set<number>()
  for (const item of menu) {
    const id = Number(item.id)
    if (item.is_active !== true || String(id) !== String(item.id) || !Number.isSafeInteger(id) || id < 1 || seen.has(id)) continue
    if (isOrchardCategory(item.category)) orchard.push(item)
    else if (diningKeys.has(item.category)) dining.push(item)
    else continue
    seen.add(id)
  }
  return [
    { anchor: 'full-menu', title: 'Dining', products: dining },
    { anchor: 'orchard', title: 'Orchard', products: orchard },
  ]
}
