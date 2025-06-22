import { defineConfig } from 'vitest/config'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'

// The extension has two entry points:
//   index.html     -> the popup UI (Svelte)
//   background.ts  -> the MV3 service worker (loaded as an ES module)
// Everything else (page/picker.ts, page/palette.ts) is injected into web pages
// via chrome.scripting.executeScript({ func }), so it is bundled into those two.
export default defineConfig({
  base: './',
  plugins: [tailwindcss(), svelte()],
  build: {
    target: 'chrome110',
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: {
        popup: 'index.html',
        background: 'src/background.ts',
      },
      output: {
        entryFileNames: '[name].js',
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },
  resolve: {
    // Svelte must resolve to its browser build when mounting components under jsdom.
    conditions: process.env.VITEST ? ['browser'] : undefined,
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
})
