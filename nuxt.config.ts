// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: true },
  modules: ["@pinia/nuxt"],
  nitro: {
    preset: "node-server",
  },
  runtimeConfig: {
    openaiApiKey: process.env.OPENAI_API_KEY,
  },
});
