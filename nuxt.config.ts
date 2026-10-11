import tailwindcss from '@tailwindcss/vite'

// Ứng dụng chạy hoàn toàn ở trình duyệt (SPA, ssr: false) để mở và dùng được khi không có mạng.
// `nuxt generate` tạo ra .output/public — thư mục tĩnh để đưa lên máy chủ HTTPS.
export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  ssr: false,
  devtools: { enabled: false },
  modules: ['@pinia/nuxt', '@vite-pwa/nuxt'],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  // Hash routing (#/...) để chạy trên mọi máy chủ tĩnh mà không cần cấu hình rewrite.

  // Tự động import: utils (các thư mục con có index.ts), stores, composables.
  imports: { dirs: ['utils/*/index.ts', 'stores'] },

  components: [
    { path: '~/components/ui', pathPrefix: false },           // shadcn-style: <Button>, <Card>…
    { path: '~/components', pathPrefix: true, ignore: ['ui/**'] }, // components/morse/MorseTape.vue → <MorseTape>
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'vi' },
      title: 'Huấn luyện thu tín hiệu báo Morse',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Luyện thu Morse offline: Koch, Farnsworth, luyện thông minh, thi và chấm điểm.' },
        { name: 'theme-color', content: '#165f5f' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-title', content: 'Morse' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
      ],
      link: [
        { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/icons/favicon-32.png' },
        { rel: 'apple-touch-icon', href: '/icons/apple-touch-icon.png' },
      ],
    },
  },

  pwa: {
    registerType: 'prompt',          // báo "Có bản mới" thay vì tự tải lại giữa lúc đang luyện
    manifest: {
      name: 'Huấn luyện thu tín hiệu báo Morse',
      short_name: 'Morse',
      description: 'Luyện thu Morse offline: Koch, Farnsworth, luyện thông minh, thi và chấm điểm.',
      lang: 'vi',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      orientation: 'any',
      background_color: '#f4f6f8',
      theme_color: '#165f5f',
      categories: ['education'],
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shortcuts: [
        { name: 'Luyện thông minh', url: '/train/adaptive' },
        { name: 'Tiến bộ', url: '/progress' },
        { name: 'Tự kiểm tra', url: '/exam/self' },
      ],
    },
    workbox: {
      navigateFallback: '/',
      // Vercel trả HTML shell từ serverless function, nên Workbox không tự thấy
      // một index.html tĩnh. Cache trang gốc trong lúc cài SW để app khởi động offline.
      additionalManifestEntries: [{ url: '/', revision: null }],
      globPatterns: ['**/*.{js,css,html,png,svg,ico,mp3,webmanifest}'],     // lưu cả giọng đọc và nhiễu (public/audio)
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      runtimeCaching: [{                                                       // bộ mã hóa MP3: tải một lần, dùng lại khi offline
        urlPattern: /^https:\/\/cdnjs\.cloudflare\.com\/.*/i,
        handler: 'CacheFirst',
        options: { cacheName: 'cdn', cacheableResponse: { statuses: [0, 200] }, expiration: { maxEntries: 5, maxAgeSeconds: 60 * 60 * 24 * 365 } },
      }],
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
  },
})
