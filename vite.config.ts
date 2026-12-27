import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

/** Cho phép mở qua đường hầm HTTPS của cloudflared khi thử trên điện thoại. */
const TUNNEL_HOSTS = ['.trycloudflare.com']

const SHORTCUT_ICONS = [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }]

export default defineConfig({
  // Đường dẫn tương đối để chạy được cả trong Capacitor.
  base: './',
  server: { allowedHosts: TUNNEL_HOSTS },
  preview: { allowedHosts: TUNNEL_HOSTS },
  build: {
    rolldownOptions: {
      output: {
        // Thư viện ít đổi, nội dung bài đổi riêng: mỗi lần cập nhật app chỉ tải lại phần đã đổi.
        codeSplitting: {
          groups: [
            { name: 'thu-vien', test: /node_modules/ },
            { name: 'noi-dung', test: /[\\/]content[\\/].*\.json$/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/*'],
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,m4a}'],
        globIgnores: ['**/*cyrillic*', '**/*greek*', 'sw-audio.js'],
        importScripts: ['sw-audio.js'],
        maximumFileSizeToCacheInBytes: 3_000_000,
      },
      manifest: {
        name: 'Nghe Nói Tiếng Trung',
        short_name: 'Nghe Nói',
        description: 'Học nghe và nói tiếng Trung giao tiếp cho người Việt.',
        lang: 'vi',
        display: 'standalone',
        orientation: 'portrait',
        // Giữ biểu tượng app trên Android thì hiện các lối tắt này.
        shortcuts: [
          { name: 'Ôn thẻ', url: './#/on-tap', icons: SHORTCUT_ICONS },
          { name: 'Sổ câu', url: './#/so-cau', icons: SHORTCUT_ICONS },
          { name: 'Nghe liên tục', url: './#/nghe-lien-tuc', icons: SHORTCUT_ICONS },
        ],
        start_url: './',
        scope: './',
        background_color: '#eef3fb',
        theme_color: '#eef3fb',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    // Có test thử hàng nghìn lượt ngẫu nhiên, máy đang bận thì 5 giây không đủ.
    testTimeout: 15_000,
    include: ['{src,scripts}/**/*.test.{ts,tsx}'],
    coverage: { include: ['src/**'], exclude: ['src/main.tsx', '**/*.test.*'] },
  },
})
