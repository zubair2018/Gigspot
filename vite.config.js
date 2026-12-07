import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    // Never ship source maps: they would expose the original source code to anyone.
    sourcemap: false,
    rollupOptions: {
      output: {
        // Big libraries get their own files: browsers cache them separately,
        // so they are not re-downloaded every time the app code changes.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('firebase') || id.includes('@firebase')) return 'firebase'
          if (id.includes('react-router') || id.includes('react-dom') || id.includes('/react/')) return 'react'
          return undefined
        },
      },
    },
  },
})