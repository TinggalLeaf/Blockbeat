import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { mockApiPlugin } from './dev/mock-plugin.js'

export default defineConfig({
  plugins: [react(), mockApiPlugin()],
  base: '/',
  build: {
    outDir: '../src/main/resources/assets/blockbeat/web',
    emptyOutDir: true,
  },
  server: {
    proxy: { '/api': 'http://127.0.0.1:8757' },
  },
})
