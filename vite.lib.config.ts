import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'

export default defineConfig({
  plugins: [react()],
  resolve: { alias: { '@tauri-apps/api/window': fileURLToPath(new URL('./src/stubs/window.ts', import.meta.url)) } },
  build: {
    outDir: 'lib',
    emptyOutDir: true,
    lib: { entry: 'src/index.ts', formats: ['es'], fileName: () => 'xiar-orb.js', cssFileName: 'xiar-orb' },
    rollupOptions: { external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'three', /^three\// ] },
  },
})
