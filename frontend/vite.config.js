import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    // FastAPI serves this folder from /
    outDir: path.resolve(__dirname, '../backend/src/ecommerce/frontend_dist'),
    emptyOutDir: true,
    assetsDir: 'assets',
  },
  server: {
    host: true,
    allowedHosts: [
      '85a45ea35cd7.ngrok-free.app'
    ],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
      '/static': {
        target: 'http://127.0.0.1:8000',
        changeOrigin: true,
      },
    }
  }
})
