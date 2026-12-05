import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// En GitHub Pages la app vive en /anaquel/; en Vercel o en local, en la raíz
const base = process.env.GITHUB_PAGES ? '/anaquel/' : '/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Anaquel',
        short_name: 'Anaquel',
        description: 'Tu biblioteca personal: lo que leíste, lo que lees y lo que te espera.',
        lang: 'es',
        theme_color: '#1f2640',
        background_color: '#1f2640',
        display: 'standalone',
        start_url: base,
        scope: base,
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }
        ]
      },
      workbox: {
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/(covers\.openlibrary\.org|books\.google\.com|books\.googleusercontent\.com)\/.*/,
            handler: 'CacheFirst',
            options: { cacheName: 'portadas', expiration: { maxEntries: 600, maxAgeSeconds: 60 * 60 * 24 * 60 } }
          }
        ]
      }
    })
  ]
})
