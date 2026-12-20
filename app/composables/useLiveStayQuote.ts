import type { StayQuote, StaySelection } from '~/types/quote'

// refresh the quote after edits and discard responses for superseded selections.
export function useLiveStayQuote(selection: Ref<StaySelection>, options?: { enabled: () => boolean }) {
  const { quoteStay } = useApi()
  const quote = ref<StayQuote | null>(null)
  const quoting = ref(false)
  const quoteError = ref('')
  const unavailableFoodItem = ref<number>()
  let version = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  async function refreshQuote() {
    clearTimeout(timer)
    const current = ++version
    quote.value = null
    quoteError.value = ''
    unavailableFoodItem.value = undefined
    const input = selection.value
    if (options?.enabled() === false || (!input.lines.length && !input.food?.length) || (input.lines.length && (!input.check_in || !input.check_out || input.check_out <= input.check_in))) {
      quoting.value = false
      return null
    }
    quoting.value = true
    try {
      const result = await quoteStay(input)
      if (current !== version) return null
      quote.value = result
      return result
    } catch (error: any) {
      if (current !== version) return null
      const details = error?.data?.data
      const status = error?.statusCode ?? error?.response?.status
      if (details?.unavailable_food_item) unavailableFoodItem.value = Number(details.unavailable_food_item)
      quoteError.value = details?.detail || details?.non_field_errors?.[0]
        || (status >= 500
          ? 'Checkout pricing is temporarily unavailable. Your selections are saved. Try refreshing prices in a moment.'
          : 'Could not price your selections. Check availability and quantities, then try again.')
      return null
    } finally {
      if (current === version) quoting.value = false
    }
  }

  watch(selection, () => {
    version++
    clearTimeout(timer)
    quote.value = null
    quoteError.value = ''
    unavailableFoodItem.value = undefined
    quoting.value = false
    if (import.meta.client) timer = setTimeout(refreshQuote, 350)
  }, { deep: true, flush: 'sync' })
  onScopeDispose(() => { version++; clearTimeout(timer) })
  return { quote, quoting, quoteError, unavailableFoodItem, refreshQuote }
}
