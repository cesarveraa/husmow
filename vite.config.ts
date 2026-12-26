import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const servidor = `http://localhost:${process.env.PUERTO ?? 3001}`;

// Rutas relativas: funciona igual en GitHub Pages o en la raíz de un dominio.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { proxy: { '/api': servidor, '/subidas': servidor, '/socket.io': { target: servidor, ws: true } } },
  test: { include: ['pruebas/*.test.ts'] },
});
