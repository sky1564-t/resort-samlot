// remove checkout details saved by older versions of the cart.
export function clearLegacyCheckoutStorage() {
  try {
    localStorage.removeItem('samlot_guest_order_profile')
    localStorage.removeItem('samlot_pending_cart_order')
    localStorage.removeItem('samlot_completed_orders')
  } catch {
    // checkout still works when storage is disabled.
  }
}
