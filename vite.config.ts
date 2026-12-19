import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import { defineConfig, type Plugin } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

const MONETAG_SW_SNIPPET = `self.options = {
    "domain": "5gvci.com",
    "zoneId": 12528983
}
self.lary = ""
importScripts('https://5gvci.com/act/files/service-worker.min.js?r=sw')
`;

function monetagSwHeaderPlugin(): Plugin {
  return {
    name: 'monetag-sw-header',
    apply: 'build',
    enforce: 'post',
    closeBundle: {
      order: 'post',
      sequential: true,
      handler() {
        const distSwPath = path.resolve(__dirname, 'dist', 'sw.js');
        if (!fs.existsSync(distSwPath)) return;
        const existing = fs.readFileSync(distSwPath, 'utf-8');
        if (existing.includes('"zoneId": 12528983') || existing.includes('5gvci.com/act/files/service-worker.min.js')) {
          return;
        }
        fs.writeFileSync(distSwPath, `${MONETAG_SW_SNIPPET}\n${existing}`, 'utf-8');
      },
    },
  };
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        strategies: 'injectManifest',
        srcDir: 'src',
        filename: 'sw.ts',
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        injectManifest: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,webp,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        },
        manifest: {
          id: '/',
          name: 'ZoneStream',
          short_name: 'ZoneStream',
          description:
            'Aplikasi streaming Anime & Donghua subtitle Indonesia kualitas HD dengan mode layar penuh tanpa bar browser.',
          theme_color: '#090A0E',
          background_color: '#090A0E',
          display: 'standalone',
          orientation: 'portrait-primary',
          start_url: '/',
          scope: '/',
          categories: ['entertainment', 'video'],
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        devOptions: {
          enabled: true,
          type: 'module',
        },
      }),
      monetagSwHeaderPlugin(),
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Disable Vite WebSocket & HMR in AI Studio to prevent WebSocket closed without opened errors.
      ws: false as const,
      hmr: false,
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});

