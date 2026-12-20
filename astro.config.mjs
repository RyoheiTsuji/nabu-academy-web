import { prepareMedia } from './src/lib/media.mjs'
import { defineConfig } from 'astro/config'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  integrations: [{ name: "local-media", hooks: { "astro:config:setup": prepareMedia } }],
  site: 'https://nabu-academy.com',
  output: 'static',
  build: { format: 'directory', inlineStylesheets: 'never' },
  vite: { plugins: [tailwindcss()] },
})
