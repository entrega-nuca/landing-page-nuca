import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
// O site é publicado apenas em https://nucleocampinas.org (Vercel), na raiz do domínio.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/',
})
