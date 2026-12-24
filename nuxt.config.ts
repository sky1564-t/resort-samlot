// nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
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
