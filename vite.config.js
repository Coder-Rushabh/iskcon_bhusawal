import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { yatraMeta } from './src/data/jaipurYatra.js'
import { pageTitle } from './src/hooks/usePageMeta.js'

// Link-preview bots (WhatsApp, Facebook, X) don't run JavaScript, so a route that needs its own
// title / description / image gets a copy of index.html with those tags filled in.
// vercel.json's cleanUrls serves dist/jaipur-yatra.html at /jaipur-yatra.
const STATIC_META_PAGES = { 'jaipur-yatra.html': yatraMeta() }

function staticMetaPages() {
  const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
  return {
    name: 'static-meta-pages',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html']?.source
      if (!index) return
      for (const [fileName, m] of Object.entries(STATIC_META_PAGES)) {
        const title = esc(pageTitle(m.title, m.fullTitle))
        const tags = {
          'name="description"': m.description,
          'property="og:type"': 'article',
          'property="og:title"': pageTitle(m.title, m.fullTitle),
          'property="og:description"': m.description,
          'property="og:image"': m.image,
          'property="og:url"': m.url,
          'name="twitter:title"': pageTitle(m.title, m.fullTitle),
          'name="twitter:description"': m.description,
          'name="twitter:image"': m.image,
        }
        let html = index.replace(/<title>[^<]*<\/title>/, `<title>${title}</title>`)
        for (const [attr, value] of Object.entries(tags)) {
          const re = new RegExp(`(<meta ${attr} content=")[^"]*(")`)
          if (!re.test(html)) throw new Error(`index.html has no <meta ${attr}> to fill in for ${fileName}`)
          html = html.replace(re, `$1${esc(value)}$2`)
        }
        html = html.replace(
          '</head>',
          `  <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta property="og:image:alt" content="${esc(m.imageAlt)}" />\n    <link rel="canonical" href="${esc(m.url)}" />\n  </head>`
        )
        this.emitFile({ type: 'asset', fileName, source: html })
      }
    },
  }
}

export default defineConfig({
  server: {
    proxy: {
      // Local-only: forwards to scripts/dev-api-server.mjs (run via `npm run dev:api`).
      // In production, Vercel serves /api/* directly as serverless functions.
      '/api': 'http://localhost:3001',
    },
  },
  plugins: [
    react(),
    staticMetaPages(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['pwa-192.png', 'pwa-512.png', 'apple-touch-icon.png'],
      manifest: {
        name: 'ISKCON Bhusawal — Sri Sri Radha Murlidhar Mandir',
        short_name: 'ISKCON Bhusawal',
        description: 'Experience Krishna consciousness through kirtan, Bhagavad Gita classes, and community service at Sri Sri Radha Murlidhar Mandir, Bhusawal.',
        theme_color: '#C2700A',
        background_color: '#FFF8F0',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait',
        categories: ['religion', 'lifestyle', 'education'],
        lang: 'en',
        icons: [
          {
            src: '/pwa-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/pwa-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
        ],
        shortcuts: [
          {
            name: 'Weekly Programs',
            url: '/weekly-programs',
            description: 'View this week\'s programs',
          },
          {
            name: 'Darshan',
            url: '/darshan',
            description: 'Temple darshan timings',
          },
          {
            name: 'Donate',
            url: '/donation',
            description: 'Support the temple',
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,jpg,jpeg,svg,webp,woff,woff2}'],
        globIgnores: ['**/Mandir*.jpg', '**/d2*.png', '**/d3*.png', '**/yatraExcel*.js', '**/jy-*'], // Excel export (admin-only) and Jaipur Yatra photos load on demand
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'gstatic-fonts-cache',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /^https:\/\/www\.googleapis\.com\/youtube\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'youtube-api-cache',
              expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 2 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            urlPattern: /\.(?:png|jpg|jpeg|svg|gif|webp)$/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'image-cache',
              expiration: { maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
    }),
  ],
})
