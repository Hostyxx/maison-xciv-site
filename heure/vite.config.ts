import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import netlify from '@netlify/vite-plugin'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // Émule les fonctions (/api/*) et Netlify Blobs en local
    netlify(),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      registerType: 'prompt', // pas de rechargement forcé : la mise à jour s'applique au lancement suivant
      injectRegister: false,
      injectManifest: {
        // Police : seulement le sous-ensemble latin en woff2 (iOS le gère)
        globPatterns: ['**/*.{js,css,html}', 'icon-180.png', '**/geist-latin-[0-9]*.woff2'],
      },
      manifest: {
        id: '/',
        name: 'HEURE. Emploi du temps',
        short_name: 'HEURE.',
        description: 'Ton emploi du temps de la semaine, modulable.',
        lang: 'fr',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0a0a0a',
        theme_color: '#0a0a0a',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: { host: true },
})
