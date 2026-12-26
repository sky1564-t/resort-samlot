<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'

const settings = useWebsiteSettings()
const address = computed(() => settings.value.street_address || settings.value.address)

// ignore malformed links without breaking the inquiry form
function parseMapLink(value: string) {
  try { return new URL(value) } catch { return null }
}

// only embed google maps and use the configured street address for search
const location = computed(() => {
  const { map_url, site_name } = settings.value
  const query = address.value ? [site_name, address.value].filter(Boolean).join(', ') : ''
  const url = /^https?:\/\//i.test(map_url || '') ? parseMapLink(map_url) : null
  const google = url?.protocol === 'https:' && ['www.google.com', 'maps.google.com', 'google.com'].includes(url.hostname)
  const pin = google && url && (url.searchParams.get('q') || url.searchParams.get('query') || url.searchParams.get('destination'))
  const target = encodeURIComponent(pin || query)
  const embed = google && url?.pathname === '/maps/embed' ? url.href : ''
  return {
    map: embed || (target ? 'https://www.google.com/maps?output=embed&q=' + target : ''),
    directions: embed && target ? 'https://www.google.com/maps/dir/?api=1&destination=' + target
      : url?.href || (target ? 'https://www.google.com/maps/dir/?api=1&destination=' + target : ''),
    search: !embed && !pin,
  }
})

// hide contact methods that have no published destination
const contacts = computed(() => {
  const { phone, email, address } = settings.value
  const number = phone?.replace(/[^+0-9]/g, '')
  return [
    { action: 'Call Now', detail: phone, href: number && 'tel:' + number,
      icon: 'M4 3h4l2 5-3 2a16 16 0 0 0 7 7l2-3 5 2v4a1 1 0 0 1-1 1A18 18 0 0 1 3 4a1 1 0 0 1 1-1Z' },
    { action: 'Send Email', detail: email, href: email && 'mailto:' + email,
      icon: 'M3 5h18v14H3zM3 6l9 7 9-7' },
    { action: 'Get Directions', detail: address || settings.value.site_name, href: location.value.directions,
      icon: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0' },
  ].filter(item => item.href)
})

useHead({
  title: () => 'Contact | ' + settings.value.site_name
})

const { submitContact: sendContactApi, getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-contact', async () => {
  try {
    return await getHeroByPage('contact')
  } catch {
    return null
  }
})

const todayIso = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Phnom_Penh' }).format(new Date())

const form = reactive({
  name: '',
  phone: '',
  email: '',
  inquiry: 'General Inquiry',
  checkIn: '',
  checkOut: '',
  message: '',
  agree: false
})

watch(
  () => form.checkIn,
  (newIn) => {
    if (!newIn) return
    if (!form.checkOut || form.checkOut < newIn) {
      form.checkOut = newIn
    }
  }
)

const inquiryTypes = [
  'General Inquiry',
  'Room Reservation',
  'Wedding Event',
  'Corporate Retreat'
]

const errors = reactive({
  name: '',
  phone: '',
  email: '',
  checkIn: '',
  checkOut: '',
  message: '',
  backend: ''
})

const status = ref<'idle' | 'sending' | 'success' | 'error'>('idle')

const isReservation = computed(() => form.inquiry === 'Room Reservation')

// show confirmation only after the inquiry api accepts the request
const submitContact = async () => {
  if (status.value === 'sending') return
  if (isReservation.value && form.checkOut && form.checkIn > form.checkOut) {
    errors.checkOut = 'Choose a departure on or after your arrival.'
    return
  }

  try {
    for (const key of Object.keys(errors) as (keyof typeof errors)[]) errors[key] = ''
    status.value = 'sending'
    errors.backend = ''

    await sendContactApi({
      name: form.name.trim(),
      phone: form.phone.trim(),
      email: form.email.trim(),
      inquiry: form.inquiry,
      check_in: isReservation.value && form.checkIn ? form.checkIn : null,
      check_out: isReservation.value && form.checkOut ? form.checkOut : null,
      message: form.message.trim()
    })

    status.value = 'success'
  } catch (err: unknown) {
    const fields = (err as { data?: Record<string, unknown> })?.data
    const keys = { name: 'name', phone: 'phone', email: 'email', message: 'message', checkIn: 'check_in', checkOut: 'check_out' }
    for (const key of Object.keys(keys) as (keyof typeof keys)[]) {
      const response = fields?.[keys[key]]
      const text = Array.isArray(response) ? response[0] : response
      if (typeof text === 'string') errors[key] = text
    }
    errors.backend = Object.values(errors).some(Boolean)
      ? 'Please check the highlighted fields.'
      : 'We could not confirm delivery. Please try again or contact the resort directly.'
    status.value = 'error'
  }
}

// clear the form when the guest starts another inquiry
const resetForm = () => {
  form.name = ''
  form.phone = ''
  form.email = ''
  form.inquiry = 'General Inquiry'
  form.checkIn = ''
  form.checkOut = ''
  form.message = ''
  form.agree = false
  errors.backend = ''
  status.value = 'idle'
}
const { msg, translated } = useResortLanguage()
</script>

<template>
  <div class="contact">
    <div class="shell">
      <header class="introduction">
        <p v-if="hero?.eyebrow" class="eyebrow" :lang="contentLanguage(hero.eyebrow)">{{ hero.eyebrow }}</p>
        <h1 :lang="hero?.title ? contentLanguage(hero.title) : undefined">{{ hero?.title || msg('ContactDirections') }}</h1>
        <p :lang="hero?.description ? contentLanguage(hero.description) : undefined">
          {{ hero?.description || msg('GetDirectionsToTheResortOrAskUsAboutAS') }}
        </p>
      </header>

      <div class="columns">
        <section class="place" aria-labelledby="resort-name">
          <ResponsiveImage :src="hero?.background_image || '/picture/h1.jpeg'" :variants="hero?.image_variants"
            fallback="/picture/h1.jpeg" alt="" sizes="(min-width: 1240px) 530px, (min-width: 860px) 43vw, 92vw"
            loading="eager" fetchpriority="high" />
          <h2 id="resort-name" :lang="contentLanguage(settings.site_name)">{{ settings.site_name }}</h2>
          <address>
            <template v-for="item in contacts" :key="item.action">
              <a v-if="!item.href.startsWith('http')" :href="item.href">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
                <span class="sr-only">{{ translated(item.action) }}</span>
                <span :lang="contentLanguage(item.detail)">{{ item.detail }}</span>
              </a>
              <div v-else class="destination">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
                <div>
                  <p v-if="address" :lang="contentLanguage(address)">{{ address }}</p>
                  <a :href="item.href" target="_blank" rel="noopener noreferrer">{{ translated(item.action) }} &nearr;</a>
                </div>
              </div>
            </template>
          </address>
          <p v-if="settings.public_hours" :lang="contentLanguage(settings.public_hours)" class="hours whitespace-pre-line">{{ settings.public_hours }}</p>
        </section>

        <form class="panel" :aria-busy="status === 'sending'" @submit.prevent="submitContact">
          <div v-if="status === 'success'" role="status">
            <h2>{{ msg('InquiryReceived') }}</h2>
            <p>{{ msg('ThankYouForContactingUsThisMessageDoes') }}</p>
            <button class="action" type="button" @click="resetForm">{{ msg('SendAnotherInquiry') }}</button>
          </div>
          <fieldset v-else :disabled="status === 'sending'">
            <h2>{{ msg('SendAnInquiry') }}</h2>
            <p>{{ msg('AskAboutAStayOrEventSendingAnInquiryDo') }}</p>
            <div class="fields">
              <label>{{ msg('FullName') }}
                <input v-model="form.name" autocomplete="name" required maxlength="150" pattern=".*\S.*" :aria-invalid="!!errors.name">
                <small v-if="errors.name">{{ errors.name }}</small>
              </label>
              <label>{{ msg('PhoneTelegram') }}
                <input v-model="form.phone" type="tel" autocomplete="tel" required maxlength="40" pattern=".*\S.*" :aria-invalid="!!errors.phone">
                <small v-if="errors.phone">{{ errors.phone }}</small>
              </label>
              <label>{{ msg('EmailAddress') }}
                <input v-model="form.email" type="email" autocomplete="email" required maxlength="254" :aria-invalid="!!errors.email">
                <small v-if="errors.email">{{ errors.email }}</small>
              </label>
              <label>{{ msg('InquiryType') }}
                <select v-model="form.inquiry">
                  <option v-for="type in inquiryTypes" :key="type" :value="type">{{ type === 'Room Reservation' ? msg('RoomAvailability') : translated(type) }}</option>
                </select>
              </label>
              <template v-if="isReservation">
                <div>
                  <ResortDatePicker v-model="form.checkIn" :label="msg('CheckInOptional')" :placeholder="msg('Arrival')" :min-date="todayIso" variant="admin" />
                  <small v-if="errors.checkIn">{{ errors.checkIn }}</small>
                </div>
                <div>
                  <ResortDatePicker v-model="form.checkOut" :label="msg('CheckOutOptional')" :placeholder="msg('Departure')" :min-date="form.checkIn || todayIso" variant="admin" align="right" />
                  <small v-if="errors.checkOut">{{ errors.checkOut }}</small>
                </div>
              </template>
              <label class="wide">{{ msg('MessageOptional') }}
                <textarea v-model="form.message" rows="3" :placeholder="msg('HowCanWeHelp')" :aria-invalid="!!errors.message" />
                <small v-if="errors.message">{{ errors.message }}</small>
              </label>
            </div>
            <div class="consent">
              <input id="consent" v-model="form.agree" type="checkbox" required>
              <label for="consent">{{ msg('IAgreeToThe') }} <NuxtLink to="/privacy" target="_blank">{{ msg('PrivacyPolicy') }}</NuxtLink>.</label>
            </div>
            <p v-if="errors.backend" role="alert">{{ errors.backend }}</p>
            <button class="action" type="submit" aria-live="polite">{{ status === 'sending' ? msg('Sending') : msg('SendInquiry') }}</button>
          </fieldset>
        </form>
      </div>

      <figure v-if="location.map" class="map">
        <iframe :src="location.map" :title="settings.site_name + ' location map'"
          loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen />
        <figcaption v-if="location.search">{{ msg('MapSearchBasedOnThePublishedResortAddr') }}</figcaption>
      </figure>

      <section class="faq">
        <h2>{{ msg('FrequentlyAskedQuestions') }}</h2>
        <details v-if="location.directions">
          <summary>{{ msg('HowDoIGetToTheResort') }}</summary>
          <p :lang="contentLanguage(address)">{{ address }}</p>
          <a :href="location.directions" target="_blank" rel="noopener noreferrer">{{ msg('GetDirectionsLink') }}</a>
        </details>
        <details v-if="settings.public_hours">
          <summary>{{ msg('WhenIsTheResortOpen') }}</summary>
          <p class="whitespace-pre-line" :lang="contentLanguage(settings.public_hours)">{{ settings.public_hours }}</p>
        </details>
        <details>
          <summary>{{ msg('DoesAnInquiryConfirmMyStay') }}</summary>
          <p>{{ msg('NoUse') }} <NuxtLink to="/booking">{{ msg('BookYourStayLink') }}</NuxtLink> {{ msg('toCheckAvailabilityAndCompleteYourRese') }}</p>
        </details>
        <details>
          <summary>{{ msg('CanIAskAboutAWeddingOrCorporateRetreat') }}</summary>
          <p>{{ msg('SelectWeddingEventOrCorporateRetreatIn') }}</p>
        </details>
      </section>
    </div>
    <aside><h2>{{ msg('PlanYourStay') }}</h2><NuxtLink class="action" to="/booking">{{ msg('BookYourStayLinkLink') }}</NuxtLink></aside>
  </div>
</template>
<style scoped>
.contact {
  --space: clamp(28px, 4vw, 56px);
  padding-top: 72px;
  color: var(--resort-ink);
  background: var(--resort-ivory);
  overflow-wrap: anywhere;
  font-family: 'playfair_display';
}
.shell { width: min(92%, 1180px); margin-inline: auto }
.introduction { padding: var(--space) 0; text-align: center; text-wrap: balance }
.introduction::before { content: ''; display: block; height: 2px; width: 42px; background: var(--resort-gold); margin: 0 auto 16px }
.introduction h1 { font-family: var(--font-editorial); font-weight: 500 }
.introduction p { max-width: 62ch; margin: 12px auto 0; color: var(--resort-muted); line-height: 1.65 }
.introduction .eyebrow { margin: 0 auto 8px; font-size: 14px }
.columns { display: grid; grid-template-columns: minmax(0, .95fr) minmax(0, 1.05fr); gap: var(--space); align-items: start }
.contact :is(.columns,.faq) h2 { font-size: clamp(1.5rem,2.3vw,2rem); margin-bottom: 10px }
.place img { width: 100%; aspect-ratio: 16/10; object-fit: cover; border-radius: 16px; margin-bottom: 24px }
.place address { font-style: normal }
.place address > a, .destination { display: flex; align-items: center; gap: 14px }
.place svg { flex: none; width: 20px; height: 20px; stroke: var(--resort-forest); fill: none; stroke-width: 1.65; stroke-linejoin: round; stroke-linecap: round }
.destination { align-items: flex-start; margin-top: 10px; line-height: 1.65 }
.destination svg { margin-top: 3px }
.place a, .faq details > a { display: inline-flex; align-items: center; min-height: 44px; color: var(--resort-forest) }
.contact :is(.destination,.faq,.consent) a, .place a:hover { text-decoration: underline; text-underline-offset: 5px; text-decoration-color: var(--resort-gold) }
.hours { margin-top: 14px; padding-top: 14px; border-top: 1px solid var(--resort-line) }
.panel { min-width: 0; border-radius: 16px; border: 1px solid var(--resort-line); padding: clamp(18px, 2.4vw, 32px); background: var(--resort-surface) }
.panel h2 + p { font-size: 15px; color: var(--resort-muted); line-height: 1.6 }
.fields { display: grid; margin-top: 18px; gap: 14px; grid-template-columns: repeat(2,minmax(0,1fr)); border-radius: 32px; }
.map { margin-top: var(--space) }
.map iframe { display: block; width: 100%; height: clamp(280px, 32vw, 420px); border-radius: 16px; background: var(--resort-sage); border: 1px solid var(--resort-line) }
.map figcaption { margin-top: 8px; font-size: 13px; color: var(--resort-muted) }
fieldset, .fields > * { min-width: 0 }
.wide { grid-column: 1/-1 }
.fields label { font-size: 14px; font-weight: 600 }
.fields :is(input,textarea,select) {
  display: block; width: 100%; min-height: 46px; margin-top: 6px; padding: 10px 12px;
  font: 400 16px/1.5 var(--font-ui); background: var(--resort-ivory);
  border: 1px solid var(--resort-line); border-radius: 32px; color: var(--resort-ink);
}
.fields textarea { resize: vertical }
.contact :focus-visible { outline: 2px solid var(--resort-forest); outline-offset: 3px }
.consent { display: flex; gap: 10px; align-items: center; font-size: 14px; margin: 6px 0 }
.consent label { padding-block: 12px }
.consent input { width: 18px; height: 18px; accent-color: var(--resort-forest) }
form small, form [role=alert] { display: block; color: #a33223; margin-block: 6px }
.action { display: inline-flex; justify-content: center; align-items: center; padding: 12px 24px; min-height: 48px; border-radius: 8px; color: white; background: var(--resort-forest); font-weight: 600 }
.action:hover { background: var(--resort-mountain) }
.action:disabled { opacity: .7; cursor: wait }
form .action { width: 100%; margin-top: 10px }
.faq { max-width: 800px; margin: clamp(36px,5vw,72px) auto }
.faq h2 { text-align: center; padding-bottom: 12px }
details { border-top: 1px solid var(--resort-line); padding-bottom: 12px }
details:last-child { border-bottom: 1px solid var(--resort-line) }
summary { display: flex; justify-content: space-between; gap: 16px; align-items: center; font-weight: 600; cursor: pointer; padding: 18px 0 8px }
summary::after { content: '+'; font-size: 20px }
details[open] summary::after { content: '−' }
aside { display: flex; flex-wrap: wrap; align-items: center; justify-content: center; gap: 20px; padding: 44px 16px; background: var(--resort-sage) }
@media(min-width:768px){ .contact { padding-top: 82px } }
@media(max-width:859px){ .columns { grid-template-columns: minmax(0,1fr) } .place img { aspect-ratio: 16/9 } }
@media(max-width:540px){ .fields { grid-template-columns: 1fr } }
</style>
