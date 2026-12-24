import en from '~/locales/en.json'
import km from '~/locales/km.json'

// restore the language picker and saved preferences together
const languageSwitchEnabled = false

type MessageKey = keyof typeof en
const messages: Record<'en' | 'km', Record<MessageKey, string>> = { en, km }
const labels = new Map<string, MessageKey>()
for (const key of Object.keys(en) as MessageKey[]) labels.set(en[key], key)

// share the visitor's language across public navigation and homepage sections
export function useResortLanguage() {
  const preference = useCookie<string>('samlot-language', { path: '/', sameSite: 'lax', maxAge: 31536000 })
  // accept only supported languages from the browser
  const locale = useState<'en' | 'km'>('resort-language', () => languageSwitchEnabled && preference.value === 'km' ? 'km' : 'en')

  // read interface copy from the selected dictionary
  function msg(key: MessageKey) {
    return messages[locale.value][key]
  }

  // translate known display labels without changing form values
  function translated(label: string) {
    const key = labels.get(label)
    return key ? msg(key) : label
  }
  // keep english as the default for visitors without a preference
  const kh = computed(() => locale.value === 'km')
  // leave cms copy in its original language
  function t(en: string, km: string) {
    return kh.value ? km : en
  }
  let switching = false

  // update the text before the browser captures the new layout
  function applyLanguage() {
    locale.value = kh.value ? 'en' : 'km'
    preference.value = locale.value
    return nextTick()
  }

  // keep the language animation separate from page navigation
  async function toggleLanguage() {
    if (!languageSwitchEnabled || switching) return
    if (!document.startViewTransition || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return applyLanguage()
    }
    switching = true
    try {
      if (!kh.value) {
        // give the khmer heading font a short head start on the first switch
        await Promise.race([
          Promise.allSettled([
            document.fonts.load('600 15px "Resort Kantumruy"', 'ខ្មែរ'),
            document.fonts.load('400 38px "Resort Moul"', 'ខ្មែរ'),
          ]),
          new Promise(resolve => setTimeout(resolve, 120)),
        ])
      }
      document.documentElement.classList.add("switching-language")
      await document.startViewTransition(applyLanguage).finished
    } finally {
      document.documentElement.classList.remove("switching-language")
      switching = false
    }
  }
  return { languageSwitchEnabled, kh, t, toggleLanguage, locale, msg, translated }
}
