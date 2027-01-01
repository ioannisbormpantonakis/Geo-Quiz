import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // Keep flags as separate files instead of inlining the small ones into the JS.
  build: { assetsInlineLimit: 0, chunkSizeWarningLimit: 1500 },
})
