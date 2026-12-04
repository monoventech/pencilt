import adapter from '@sveltejs/adapter-static'
import { sveltekit } from '@sveltejs/kit/vite'
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

const isTauri = !!process.env.TAURI_ENV_PLATFORM
const isCapacitor = !!process.env.CAPACITOR_ENV

const tauriPackages = [
  '@tauri-apps/api',
  '@tauri-apps/api/app',
  '@tauri-apps/api/webviewWindow',
  '@tauri-apps/plugin-fs',
  '@tauri-apps/plugin-dialog',
  '@tauri-apps/plugin-updater',
  '@tauri-apps/plugin-process',
  '@tauri-apps/plugin-opener'
]

const capacitorPackages = [
  '@capacitor/filesystem',
  '@capacitor/share',
  '@capacitor/keyboard',
  '@capacitor/status-bar',
  '@capacitor/splash-screen',
  '@capacitor/app'
]

export default defineConfig({
  plugins: [
    tailwindcss(),
    sveltekit({
      preprocess: vitePreprocess(),
      adapter: adapter({
        pages: 'build',
        assets: 'build',
        fallback: 'index.html',
        precompress: false,
        strict: true
      })
    })
  ],
  resolve: {
    dedupe: [
      '@codemirror/state',
      '@codemirror/view',
      '@codemirror/language',
      '@codemirror/commands',
      '@codemirror/autocomplete',
      '@codemirror/search',
      '@codemirror/lang-markdown',
      '@lezer/highlight',
      '@lezer/markdown'
    ]
  },
  server: {
    port: 5173,
    strictPort: false
  },
  build: {
    rolldownOptions: {
      external: [...(isTauri ? [] : tauriPackages), ...(isCapacitor ? [] : capacitorPackages)]
    }
  }
})
