
import { VitePWA } from 'vite-plugin-pwa';
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vitejs.dev/config/
export default defineConfig({
  optimizeDeps: {
    // Crucial: Stop Vite from pre-bundling FFmpeg modules into virtual worker assets
    exclude: [
      "@jsquash/jpeg", 
      "@jsquash/webp", 
      "@jsquash/avif", 
      "@jsquash/resize", 
      "@ffmpeg/ffmpeg", 
      "@ffmpeg/util"
    ],
  },
  server: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  preview: {
    headers: {
      'Cross-Origin-Opener-Policy': 'same-origin',
      'Cross-Origin-Embedder-Policy': 'require-corp',
    },
  },
  // 👇 Forces Vite/Rollup to use modern ESM format for multi-threaded JSquash/FFmpeg workers
  worker: {
    format: "es",
  },
  plugins: [
    react(), 
   VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto', // Automatically handle Service Worker injections cleanly

      manifest: {
        name: 'ZeroByte - Client-Side Media Core',
        short_name: 'ZeroByte',
        description: 'High-performance offline file conversion and compression with zero server overhead.',
        theme_color: '#12161D',
        background_color: '#0B0E13', // Matches custom canvas background variables
        display: 'standalone',
        orientation: 'any',
        start_url: '/',
        categories: ['utilities', 'productivity', 'photo', 'video'],
        
        // Tells operating systems to group window tasks separately from standard browser processes
        display_override: ['window-controls-overlay', 'standalone', 'minimal-ui'],
        
           icons: [
          { src: 'icon-48x48.png', sizes: '48x48', type: 'image/png' },
          { src: 'icon-70x70.png', sizes: '70x70', type: 'image/png' },
          { src: 'icon-72x72.png', sizes: '72x72', type: 'image/png' },
          { src: 'icon-76x76.png', sizes: '76x76', type: 'image/png' },
          { src: 'icon-96x96.png', sizes: '96x96', type: 'image/png' },
          { src: 'icon-120x120.png', sizes: '120x120', type: 'image/png' },
          { src: 'icon-144x144.png', sizes: '144x144', type: 'image/png' },
          { src: 'icon-150x150.png', sizes: '150x150', type: 'image/png' },
          { src: 'icon-152x152.png', sizes: '152x152', type: 'image/png' },
          { src: 'icon-167x167.png', sizes: '167x167', type: 'image/png' },
          { src: 'icon-180x180.png', sizes: '180x180', type: 'image/png' },
          { src: 'icon-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icon-310x310.png', sizes: '310x310', type: 'image/png' },
          { src: 'icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
        ],

        // Desktop/Mobile application installation preview blocks
        shortcuts: [
          {
            name: 'Video Transcoder',
            short_name: 'Transcode',
            description: 'Convert and optimize H.264 video assets locally.',
            url: '/transcode',
          },
          {
            name: 'Audio Cutter',
            short_name: 'Audio Cutter',
            description: 'Trim audio waveforms with precise envelope control.',
            url: '/mp3-cutter',
          }
        ]
      },

      workbox: {
        maximumFileSizeToCacheInBytes: 30 * 1024 * 1024, // 30MB guard headroom allocation
        globPatterns: ['**/*.{js,css,html,svg,png,ico,wasm,mjs}'], // Added WebAssembly components explicitly
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
        
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/cdn\.jsdelivr\.net\/npm\/@ffmpeg\/core-mt@.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'ffmpeg-core-wasm-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365, // 1 year long-term static vault allocation
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          },
          {
            urlPattern: /^https:\/\/unpkg\.com\/pdfjs-dist@.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'pdfjs-worker-cache',
              expiration: {
                maxEntries: 5,
                maxAgeSeconds: 60 * 60 * 24 * 30, // 30-day balance check loop windows
              },
              cacheableResponse: {
                statuses: [0, 200],
              },
            },
          }
        ],
      },

      devOptions: {
        enabled: false,
        navigateFallback: 'index.html',
        suppressWarnings: true,
        type: 'module',
      },
    }),
    tailwindcss()
  ],
})
