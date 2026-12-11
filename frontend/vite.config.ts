import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react()],
  server: {
    // The app calls the API at the relative "/api" (as in production, where Laravel
    // serves both). In development, forward those calls to `php artisan serve`.
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
})
