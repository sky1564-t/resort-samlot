<script setup lang="ts">
import ResponsiveImage from '~/components/common/ResponsiveImage.vue'
useHead({
  title: 'Events & Celebrations | Samlot Diamond Resort'
})

interface ResortEvent {
  image_variants?: import('~/types/gallery').GalleryVariant[]
  id: number
  title: string
  category: string
  description: string
  event_date: string | null
  capacity: string
  image: string
  is_active: boolean
}

const { getEvents, getHeroByPage } = useApi()

const { data: hero } = await useAsyncData('hero-events', async () => {
  try {
    return await getHeroByPage('events')
  } catch {
    return null
  }
})

const { data: events, pending } = await useAsyncData<ResortEvent[]>(
  'public-events',
  async () => {
    const res: any = await getEvents()
    return Array.isArray(res) ? res : (res?.results || [])
  },
  { default: () => [] }
)
const { msg } = useResortLanguage()
</script>

<template>
  <div class="min-h-screen bg-resort-ivory text-resort-ink">
    <!-- Hero -->
    <section class="relative h-[75vh] overflow-hidden bg-neutral-950">
      <ResponsiveImage
        :src="hero?.background_image || '/picture/22.jpg'"
        :variants="hero?.image_variants"
        sizes="100vw"
        :alt="hero?.title || 'Events & Celebrations'"
        class="absolute inset-0 h-full w-full object-cover opacity-80"
      />
      <div class="absolute inset-0 bg-gradient-to-t from-black/75 via-black/40 to-black/30" />

      <div class="relative flex h-full items-center justify-center px-6 text-center text-white">
        <div class="max-w-3xl">
          <p :lang="hero?.eyebrow ? contentLanguage(hero.eyebrow) : undefined" class="mb-4 text-xs uppercase tracking-[6px] text-resort-gold">
            {{ hero?.eyebrow || msg('WeddingsRetreatsGatherings') }}
          </p>
          <h1 :lang="hero?.title ? contentLanguage(hero.title) : undefined" class="type-hero font-['Cinzel'] text-5xl md:text-7xl">
            {{ hero?.title || msg('EventsCelebrations') }}
          </h1>
          <p :lang="hero?.description ? contentLanguage(hero.description) : undefined" class="mx-auto mt-6 max-w-xl text-sm text-white/80 md:text-base">
            {{ hero?.description || msg('EventIntro') }}
          </p>
        </div>
      </div>
    </section>

    <!-- Events Showcase -->
    <section class="mx-auto max-w-7xl px-6 py-24">
      <div v-if="pending" class="space-y-12">
        <div v-for="n in 3" :key="n" class="h-80 animate-pulse rounded-3xl bg-neutral-200" />
      </div>

      <div v-else-if="events.length" class="space-y-16">
        <article
          v-for="(ev, index) in events"
          :key="ev.id"
          :class="[
            'grid overflow-hidden rounded-3xl bg-resort-surface shadow-lg md:grid-cols-2',
            index % 2 === 1 ? 'md:[&>*:first-child]:order-2' : ''
          ]"
        >
          <div class="h-72 w-full md:h-full">
            <ResponsiveImage
              :src="ev.image"
              :variants="ev.image_variants"
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              :alt="ev.title"
              class="h-full w-full object-cover"
            />
          </div>

          <div class="flex flex-col justify-center p-8 md:p-12">
            <span class="text-xs font-semibold uppercase tracking-[0.25em] text-resort-forest">
              {{ ev.category || 'Resort Event' }}
            </span>

            <h2 class="mt-3 font-['Cinzel'] text-3xl text-resort-forest">
              {{ ev.title }}
            </h2>

            <p class="mt-4 text-sm leading-relaxed text-resort-muted md:text-base">
              {{ ev.description }}
            </p>

            <div class="mt-6 flex flex-wrap gap-6 text-xs font-medium text-resort-muted">
              <div v-if="ev.capacity">
                <span class="uppercase tracking-wider text-neutral-400">{{ msg('Capacity') }}</span>
                <span class="ml-1 text-resort-ink">{{ ev.capacity }}</span>
              </div>
              <div v-if="ev.event_date">
                <span class="uppercase tracking-wider text-neutral-400">{{ msg('Date') }}</span>
                <span class="ml-1 text-resort-ink">{{ ev.event_date }}</span>
              </div>
            </div>

            <div class="mt-8">
              <NuxtLink
                to="/contact"
                class="inline-flex rounded-full bg-resort-forest px-7 py-3 text-xs font-semibold uppercase tracking-widest text-white transition hover:bg-resort-mountain"
              >
                {{ msg('InquireNow') }}
              </NuxtLink>
            </div>
          </div>
        </article>
      </div>

      <div v-else class="py-16 text-center text-resort-muted">
        {{ msg('EventPackagesWillBeAvailableSoon') }}
      </div>
    </section>

    <!-- Bottom CTA -->
    <section class="bg-resort-surface py-20 text-center">
      <div class="mx-auto max-w-3xl px-6">
        <h2 class="font-['Cinzel'] text-3xl text-resort-forest md:text-4xl">
          {{ msg('PlanYourEventWithUs') }}
        </h2>
        <p class="mt-4 text-resort-muted">
          {{ msg('OurDedicatedEventsTeamWillTailorEveryD') }}
        </p>
        <NuxtLink
          to="/contact"
          class="mt-8 inline-flex rounded-full bg-resort-forest px-8 py-4 text-sm font-semibold text-white transition hover:bg-resort-mountain"
        >
          {{ msg('ContactEventsTeam') }}
        </NuxtLink>
      </div>
    </section>
  </div>
</template>
