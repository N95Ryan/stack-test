import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'

// L'API Laravel Go tourne sur :8000 (laravel dev).
// En dev, Vite relaie /api vers elle : même origine pour le navigateur, donc pas de CORS.
const API_TARGET = process.env.API_TARGET ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [
    // Doit passer avant le plugin React : il génère src/routeTree.gen.ts
    // et découpe chaque route en chunk séparé.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: {
    port: 3000, // 5173 est pris par le Vite interne de Laravel Go (laravel dev)
    strictPort: true,
    proxy: {
      '/api': { target: API_TARGET, changeOrigin: true },
    },
  },
})
