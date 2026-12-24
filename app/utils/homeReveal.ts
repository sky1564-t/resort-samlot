import type { ObjectDirective } from 'vue'

const observers = new WeakMap<HTMLElement, IntersectionObserver>()

// start a timed reveal once the visitor can see part of the element
export const vHomeReveal: ObjectDirective<HTMLElement, boolean | undefined> = {
  // keep the initial markup readable with or without browser animation support
  mounted(element, binding) {
    if (binding.value === false || !window.IntersectionObserver ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // prepare only offscreen content so visible cards never flash back to the start
    if (element.getBoundingClientRect().top < window.innerHeight) return
    element.classList.add('home-waiting')

    // finish each entrance once even if the visitor reverses direction
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return
      element.classList.replace('home-waiting', 'home-enter')
      observer.disconnect()
      observers.delete(element)
    })
    observers.set(element, observer)
    observer.observe(element)
  },

  // release the observer when a card or page is removed
  unmounted(element) {
    observers.get(element)?.disconnect()
    observers.delete(element)
  },
}
