<!-- app/pages/admin/cms/index.vue -->
<script setup lang="ts">
definePageMeta({
  layout: 'admin',
  middleware: ['admin-auth'],
  title: 'CMS Pages',
})

const sections = [
  {
    title: 'Experiences',
    description: 'Manage resort activities, pool, dining, and mountain tours.',
    to: '/admin/experiences',
  },
  {
    title: 'The Resort Farm',
    description: 'Manage organic harvest features and tour links.',
    to: '/admin/farm',
  },
  {
    title: 'Ankhusa Restaurant Menu',
    description: 'Manage dishes, categories, prices, and food photos.',
    to: '/admin/restaurant',
  },
  {
    title: 'Special Offers',
    description: 'Manage seasonal packages and promotional discounts.',
    to: '/admin/offers',
  },
  {
    title: 'Events & Celebrations',
    description: 'Manage wedding, retreat, and gathering packages.',
    to: '/admin/events',
  },
  {
    title: 'Contact Inquiries',
    description: 'Review and reply to messages submitted by guests.',
    to: '/admin/contacts',
  },
  {
    title: 'Our Food Gallery',
    description: 'Manage culinary gallery photos shown on the site.',
    to: '/admin/ourfood',
  },
]
</script>

<template>
  <div class="space-y-6">
    <div>
      <h2 class="font-serif text-2xl font-bold text-[#1D3527]">Content & CMS Directory</h2>
      <p class="text-sm text-slate-500">Select a content module below to update public website pages.</p>
    </div>

    <div class="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      <NuxtLink
        v-for="item in sections"
        :key="item.to"
        :to="item.to"
        class="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
      >
        <div>
          <h3 class="font-serif text-xl font-bold text-[#1D3527] group-hover:text-emerald-800">
            {{ item.title }}
          </h3>
          <p class="mt-2 text-sm text-slate-600">
            {{ item.description }}
          </p>
        </div>

        <span class="mt-6 inline-flex items-center text-xs font-semibold uppercase tracking-wider text-emerald-800">
          Manage Section →
        </span>
      </NuxtLink>
    </div>
  </div>
</template>