import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Rutas relativas: funciona igual en GitHub Pages, en Vercel o en la raíz de un dominio.
export default defineConfig({ base: './', plugins: [react()] });
