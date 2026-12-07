import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  root: 'demo',
  plugins: [react(), viteSingleFile()],
  resolve: { alias: { '@tauri-apps/api/window': fileURLToPath(new URL('./src/stubs/window.ts', import.meta.url)) } },
  build: { outDir: '../html', emptyOutDir: true },
})
