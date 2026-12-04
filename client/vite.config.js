import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // En GitHub Pages la app vive en /Cotizaciones/ (la Action define VITE_BASE).
  // En local y en Vercel queda en la raíz.
  base: process.env.VITE_BASE || '/',
  server: {
    port: 5173,
    // En local, /api se reenvía al servidor: no hace falta CORS y el celular
    // (con `npm run dev:red`) solo necesita llegar a Vite.
    proxy: { '/api': 'http://localhost:3000' },
  },
});
