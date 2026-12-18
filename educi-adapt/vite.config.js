import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  server: { proxy: { '/api': 'http://localhost:3000' } },
  plugins: [react(), tailwindcss(), VitePWA({
    registerType: 'autoUpdate',
    includeAssets: ['logo-edu.png'],
    manifest: {
      name: 'Edu+', short_name: 'Edu+', lang: 'fr', display: 'standalone',
      theme_color: '#052e05', background_color: '#ffffff',
      icons: [{ src: 'icone-192.png', sizes: '192x192', type: 'image/png' },
        { src: 'icone-512.png', sizes: '512x512', type: 'image/png' }],
    },
  })],
});
