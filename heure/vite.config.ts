import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import netlify from '@netlify/vite-plugin'

export default defineConfig({
  // netlify() émule les fonctions (/api/*) et Netlify Blobs en local
  plugins: [react(), tailwindcss(), netlify()],
  server: { host: true },
})
