// nuxt.config.ts
import { defineNuxtConfig } from 'nuxt/config'

export default defineNuxtConfig({
  modules: ['@nuxtjs/tailwindcss', '@nuxt/image'],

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
