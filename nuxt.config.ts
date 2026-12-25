// nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  app: {
    head: {
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32 48x48' },
        { rel: 'icon', type: 'image/png', sizes: '48x48', href: '/favicon-48.png' },
        { rel: 'icon', type: 'image/png', sizes: '96x96', href: '/favicon-96.png' },
        { rel: 'icon', type: 'image/png', sizes: '192x192', href: '/favicon-192.png' },
        { rel: 'icon', type: 'image/png', sizes: '512x512', href: '/favicon-512.png' },
        { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' },
      ],
    },
  },
  modules: [
    '@nuxtjs/tailwindcss', '@nuxt/image',
    // register the design reference only when the local development server starts
    (_options, nuxt) => {
      if (!nuxt.options.dev) return
      // keep the reference outside file based production routing
      nuxt.hook('pages:extend', pages => {
        pages.push({ name: 'resort-reference', path: '/__design', file: nuxt.options.srcDir + '/dev/ResortReference.vue' })
      })
    },
  ],

  image: {
    ipx: { http: { domains: [], allowAllDomains: false } },
  },

  compatibilityDate: '2025-07-15',

  devtools: {
    enabled: true
  },


  runtimeConfig: {
    apiInternalBase: '',
    checkoutOrigin: '',
    public: {
      hostedCatalog: false,
      checkoutDemo: false,
      localMediaOnly: false,
      // nuxt applies nuxt_public_api_base at runtime.
      apiBase: 'http://127.0.0.1:8000/api',
    },
  },

  postcss: {
    plugins: {
      autoprefixer: {},
      tailwindcss: {},
    }
  },

  vite: {
    optimizeDeps: {
      include: [
        '@vue/devtools-core',
        '@vuepic/vue-datepicker'
      ]
    }
  }
})
