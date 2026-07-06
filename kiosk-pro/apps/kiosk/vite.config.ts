import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  root: 'src/renderer',
  base: './',
  build: {
    outDir: '../../dist/renderer',
    emptyOutDir: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src/renderer'),
      '@kiosk-pro/design-system': path.resolve(__dirname, '../../packages/design-system/src'),
      '@kiosk-pro/domain-core': path.resolve(__dirname, '../../packages/domain-core/src'),
    },
  },
  server: {
    port: 5173,
  },
});
