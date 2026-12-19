import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { quasar, transformAssetUrls } from '@quasar/vite-plugin'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  plugins: [
    vue({ template: { transformAssetUrls } }),
    quasar({ sassVariables: 'src/quasar-variables.sass' }),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon-192.png', 'icons/icon-512.png'],
      manifest: {
        name: '小学数学错题练习',
        short_name: '错题练习',
        description: '小学数学错题练习、讲解与复习进度',
        lang: 'zh-CN',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fff6ea',
        theme_color: '#f2822f',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        navigateFallback: 'index.html'
      }
    })
  ],
  build: {
    outDir: 'dist',
    target: 'es2019'
  },
  css: {
    preprocessorOptions: {
      sass: { loadPaths: ['.'], quietDeps: true },
      scss: { loadPaths: ['.'], quietDeps: true }
    }
  }
})
