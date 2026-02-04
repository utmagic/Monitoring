import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    cors: true,
    
    proxy: {
      '/api': {
        target: 'http://172.17.11.238:8000',
        changeOrigin: true,
        secure: false,
        ws: true,
      }
    },
    
    hmr: {
      protocol: 'ws',
      host: '172.17.11.238',
      port: 3000,
    }
  },
  
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
        }
      }
    }
  }
})