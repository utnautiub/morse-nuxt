import tailwindcss from '@tailwindcss/vite'

// Khóa phiên bản HTML shell theo commit/deploy. Không để revision=null cho '/',
// nếu không Workbox có thể giữ HTML cũ trong khi các chunk JS cũ đã bị dọn cache,
// gây trắng màn hình sau khi cập nhật Service Worker.
const pwaShellRevision = process.env.VERCEL_GIT_COMMIT_SHA
  || process.env.GITHUB_SHA
  || `build-${Date.now()}`

// Ứng dụng chạy hoàn toàn ở trình duyệt (SPA, ssr: false) để mở và dùng được khi không có mạng.
// Dùng `nuxt build` trên Vercel để đóng gói PWA và route API máy chủ Gemini.
export default defineNuxtConfig({
  modules: ['@vercel/analytics'],
  compatibilityDate: '2025-07-15',
  ssr: false,
  // Lỗi thiếu mã trang do app/plugins/chunk-error.client.ts tự xử lý (mất mạng: không tải lại vào trang lỗi của trình duyệt)
  experimental: { emitRouteChunkError: 'manual' },
  runtimeConfig: {
    // Chỉ phía máy chủ. Tuyệt đối không chuyển các khóa này vào runtimeConfig.public.
    geminiApiKey: '',
    geminiModel: 'gemini-3.5-flash-lite',
    // Tùy chọn: Redis REST dùng chung để giới hạn lượt AI giữa các Vercel Function.
    upstashRedisRestUrl: '',
    upstashRedisRestToken: '',
    // RAG: dùng Upstash Vector làm kho tri thức; tất cả secrets chỉ ở server runtime.
    upstashVectorRestUrl: '',
    upstashVectorRestToken: '',
    ragIngestToken: '',
    ragEmbeddingModel: 'gemini-embedding-001',
    // Cloudflare R2: lưu file gốc giáo trình riêng tư (server-only).
    r2AccountId: '',
    r2AccessKeyId: '',
    r2SecretAccessKey: '',
    r2BucketName: '',
    // Supabase: service role key CHỈ ở server (NUXT_SUPABASE_SERVICE_ROLE_KEY).
    supabaseServiceRoleKey: '',
    public: {
      // Tài khoản đơn vị đăng nhập bằng tên đăng nhập; Supabase cần email nên dùng email nội bộ không gửi thư.
      // Công khai được: trình duyệt tự ghép <tên>@<miền> để đăng nhập thẳng với Supabase.
      accountEmailDomain: 'tk.example.com',
      // NUXT_PUBLIC_SUPABASE_URL / NUXT_PUBLIC_SUPABASE_ANON_KEY: công khai được (được RLS bảo vệ).
      supabaseUrl: '',
      supabaseAnonKey: '',
    },
  },
  devtools: { enabled: false },
  modules: ['@pinia/nuxt', '@vite-pwa/nuxt'],
  css: ['~/assets/css/main.css'],
  vite: { plugins: [tailwindcss()] },

  // Hash routing (#/...) để chạy trên mọi máy chủ tĩnh mà không cần cấu hình rewrite.

  // Tự động import: utils (các thư mục con có index.ts), stores, composables.
  imports: { dirs: ['utils/*/index.ts', 'stores'] },

  components: [
    { path: '~/components/ui', pathPrefix: false, extensions: ['.vue'] }, // Chỉ quét Vue SFC, tránh index.ts trùng tên với component.
    { path: '~/components', pathPrefix: true, extensions: ['.vue'], ignore: ['ui/**'] }, // components/morse/MorseTape.vue → <MorseTape>
  ],

  app: {
    head: {
      htmlAttrs: { lang: 'vi' },
      title: 'Huấn luyện thu tín hiệu báo Morse',
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1, viewport-fit=cover' },
        { name: 'description', content: 'Luyện thu Morse offline: Koch, Farnsworth, luyện thông minh, thi và chấm điểm.' },
        { name: 'theme-color', content: '#fff8e5' },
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
      background_color: '#fff8e5',
      theme_color: '#fff8e5',
      categories: ['education'],
      icons: [
        { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
        { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      ],
      shortcuts: [
        { name: 'Luyện thông minh', url: '/train/adaptive' },
        { name: 'Tiến bộ', url: '/progress' },
        { name: 'Thi cơ bản', url: '/exam/basic' },
        { name: 'Thống kê thi', url: '/exam/stats' },
      ],
    },
    workbox: {
      navigateFallback: '/',
      // API AI phải luôn đi mạng; không bao giờ trả shell offline thay cho phản hồi API.
      navigateFallbackDenylist: [/^\/api\//],
      // Vercel trả HTML shell từ serverless function, nên Workbox không tự thấy
      // một index.html tĩnh. Cache trang gốc trong lúc cài SW để app khởi động offline.
      additionalManifestEntries: [{ url: '/', revision: pwaShellRevision }],
      // Tải trước TOÀN BỘ MÃ ỨNG DỤNG (~3 MB, chạy ngầm sau khi trang đã hiện) để mất mạng vẫn mở được mọi trang
      // (thiếu mã trang ⇒ lỗi "Failed to fetch dynamically imported module"). Ảnh lớn, âm thanh: lưu dần khi dùng.
      globPatterns: ['**/*.{js,css,html,svg,ico,webmanifest}', 'icons/*.png'],
      globIgnores: ['images/**'],
      maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
      cleanupOutdatedCaches: true,
      // Lần mở đầu tiên: SW nhận quản lý ngay trang đang mở → mất mạng giữa chừng vẫn mở được các trang khác
      // (chế độ "prompt": bản mới chỉ kích hoạt khi người dùng bấm cập nhật, nên không giành trang giữa lúc luyện)
      clientsClaim: true,
      runtimeCaching: [
        { // API không được lưu cache.
          urlPattern: /\/api\//,
          handler: 'NetworkOnly',
        },
        { // Mã ứng dụng: tên tệp có mã băm (không đổi nội dung) ⇒ lưu lâu, dùng ngay từ bộ nhớ.
          urlPattern: /\/_nuxt\/.+\.(?:js|css)$/,
          handler: 'CacheFirst',
          options: { cacheName: 'morse-code', expiration: { maxEntries: 400, maxAgeSeconds: 60 * 24 * 3600 } },
        },
        { // Ảnh, âm thanh: dùng bản đã lưu, cập nhật ngầm.
          urlPattern: /\.(?:png|svg|ico|mp3|woff2?)$/,
          handler: 'StaleWhileRevalidate',
          options: { cacheName: 'morse-assets', expiration: { maxEntries: 200, maxAgeSeconds: 30 * 24 * 3600 } },
        },
      ],
    },
    client: { installPrompt: true },
    devOptions: { enabled: false },
  },
})
