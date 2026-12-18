import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json' with { type: 'json' }

// Configuración de Vite: React, Tailwind y PWA (app instalable en el móvil)
export default defineConfig({
  define: { __VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icon.svg', 'apple-touch-icon.png', 'badge-96.png', 'push-sw.js'],
      manifest: {
        id: '/',
        name: 'CASTA',
        short_name: 'CASTA',
        description: 'La app de gimnasio donde gana quien más mejora. Compite con tus amigos y con tu gimnasio.',
        lang: 'es',
        dir: 'ltr',
        theme_color: '#0A0A0B',
        background_color: '#0A0A0B',
        display: 'standalone',
        orientation: 'portrait',
        start_url: '/progreso',
        scope: '/',
        categories: ['health', 'fitness', 'sports'],
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
        ],
        shortcuts: [
          { name: 'Entrenar', short_name: 'Entrenar', url: '/entreno', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
          { name: 'Mis ligas', short_name: 'Ligas', url: '/ligas', icons: [{ src: 'icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // Los avisos (push) se gestionan en este archivo
        importScripts: ['push-sw.js'],
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        globIgnores: ['**/*cyrillic*', '**/*greek*', '**/*vietnamese*'],
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
        runtimeCaching: [
          {
            // Logos de gimnasios: se guardan para que carguen al instante
            urlPattern: ({ url }) => url.pathname.includes('/storage/v1/object/public/logos/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'logos', expiration: { maxEntries: 80, maxAgeSeconds: 7 * 24 * 3600 } },
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // Separa las librerías grandes para que el navegador las guarde aparte
        manualChunks(id) {
          if (id.includes('node_modules/@supabase')) return 'supabase'
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react'
          if (id.includes('node_modules/qrcode')) return 'qrcode'
        },
      },
    },
  },
  test: { environment: 'node' },
})
