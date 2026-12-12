import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        plywoodCut: resolve(__dirname, 'plywood-cut-calculator/index.html'),
        laserNesting: resolve(__dirname, 'laser-cutting-sheet-nesting/index.html'),
        kerfGuide: resolve(__dirname, 'woodworking-kerf-grain-guide/index.html'),
        faq: resolve(__dirname, 'faq/index.html'),
        about: resolve(__dirname, 'about/index.html'),
        privacy: resolve(__dirname, 'privacy/index.html'),
        notFound: resolve(__dirname, '404.html'),
      },
    },
  },
});
