// app/composables/useCart.ts
import { computed, watch } from 'vue'

export interface CartItem {
  id: number | string
  name: string
  price: number
  quantity: number
  image?: string
  itemType?: 'stay' | 'food' | 'addon' | string
  category?: string
  unitLabel?: string
  checkIn?: string
  checkOut?: string
  nights?: number
  adults?: number
  children?: number
  lead_time?: string
}



export const getCartItemTotal = (item: CartItem): number => {
  const unitPrice = Number(item.price) || 0
  const qty = Number(item.quantity) || 1
  const nightsMultiplier = item.itemType === 'stay' ? Math.max(1, Number(item.nights) || 1) : 1
  return Number((unitPrice * qty * nightsMultiplier).toFixed(2))
}

let isListenerBound = false

// share only supported selections across storefronts
export const useCart = () => {
  // keep hosted product ids out of the local checkout
  const CART_STORAGE_KEY = import.meta.dev && useRuntimeConfig().public.hostedCatalog
    ? 'samlot_catalog_preview_cart' : 'samlot_diamond_cart_v1'
  // Single shared cart state across the entire app
  const items = useState<CartItem[]>('samlot-unified-cart', () => [])
  const isInitialized = useState<boolean>('samlot-unified-cart-init', () => false)

  const writeToStorage = (list: CartItem[]) => {
    if (!import.meta.client) return
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(list))
    } catch {
      // Ignore storage quota errors
    }
  }

  const removedInvalid = useState('cart-invalid-lines', () => false)

  // discard obsolete identifiers without clearing the rest of the saved cart
  const readFromStorage = (): CartItem[] => {
    if (!import.meta.client) return []
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY)
      if (!raw) return []
      const parsed = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      const supported = parsed.filter(validCartId)
      if (supported.length !== parsed.length) {
        removedInvalid.value = true
        writeToStorage(supported)
      }
      return supported
    } catch {
      return []
    }
  }

  const initCart = () => {
    if (!import.meta.client) return

    if (!isInitialized.value) {
      const saved = readFromStorage()
      if (saved.length > 0) {
        items.value = saved
      } else if (items.value.length > 0) {
        writeToStorage(items.value)
      }
      isInitialized.value = true
    }

    if (!isListenerBound) {
      isListenerBound = true
      window.addEventListener('storage', (event: StorageEvent) => {
        if (event.key === CART_STORAGE_KEY) {
          items.value = readFromStorage()
        }
      })
    }
  }

  // Keep localStorage synced whenever cart changes on any route
  if (import.meta.client) {
    watch(
      items,
      (val) => {
        if (isInitialized.value) {
          writeToStorage(val)
        }
      },
      { deep: true }
    )
  }

  const stayItems = computed(() =>
    items.value.filter((item) => item.itemType === 'stay')
  )

  const foodAndAddonItems = computed(() =>
    items.value.filter((item) => item.itemType !== 'stay')
  )

  const itemCount = computed(() =>
    items.value.reduce((sum, item) => sum + (Number(item.quantity) || 1), 0)
  )

  const subtotal = computed(() =>
    Number(
      items.value
        .reduce((sum, item) => sum + getCartItemTotal(item), 0)
        .toFixed(2)
    )
  )

  // reject unsupported ids before merging quantities
  const addItem = (incoming: Omit<CartItem, 'quantity'> & { quantity?: number }) => {
    initCart()
    if (!validCartId(incoming)) return
    const qtyToAdd = Math.max(1, Number(incoming.quantity) || 1)
    const existingIndex = items.value.findIndex(
      (i) =>
        String(i.id) === String(incoming.id) &&
        (i.checkIn || '') === (incoming.checkIn || '') &&
        (i.checkOut || '') === (incoming.checkOut || '')
    )

    if (existingIndex > -1) {
      const existing = items.value[existingIndex]!
      existing.quantity = (Number(existing.quantity) || 1) + qtyToAdd
      if (incoming.nights) existing.nights = incoming.nights
      if (incoming.price !== undefined) existing.price = Number(incoming.price)
    } else {
      items.value.push({
        ...incoming,
        price: Number(incoming.price) || 0,
        quantity: qtyToAdd,
      })
    }
    writeToStorage(items.value)
  }

  const updateQty = (id: number | string, delta: number) => {
    initCart()
    const idx = items.value.findIndex((i) => String(i.id) === String(id))
    if (idx === -1) return
    const nextQty = (Number(items.value[idx]!.quantity) || 1) + delta
    if (nextQty <= 0) {
      items.value.splice(idx, 1)
    } else {
      items.value[idx]!.quantity = nextQty
    }
    writeToStorage(items.value)
  }

  const removeItem = (id: number | string) => {
    initCart()
    items.value = items.value.filter((i) => String(i.id) !== String(id))
    writeToStorage(items.value)
  }

  // update the stay selection while keeping food and other add-ons.
  const replaceStays = (stays: CartItem[]) => {
    initCart()
    if (!stays.every(line => line.itemType === 'stay' && validCartId(line))) return
    items.value = [...foodAndAddonItems.value, ...stays]
    writeToStorage(items.value)
  }

  const clearCart = () => {
    items.value = []
    writeToStorage([])
  }

  return {
    items,
    stayItems,
    foodAndAddonItems,
    removedInvalid,
    itemCount,
    subtotal,
    initCart,
    addItem,
    updateQty,
    removeItem,
    clearCart,
    replaceStays,
  }
}