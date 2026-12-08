export default defineNuxtConfig({
  ssr: false,
  modules: ['@nuxt/ui'],
  css: ['~/assets/css/main.css', 'grapesjs/dist/css/grapes.min.css'],
  devtools: { enabled: false },
  routeRules: { '/api/**': { proxy: (process.env.UILS_API_URL || 'http://127.0.0.1:8766') + '/api/**' } }
})
