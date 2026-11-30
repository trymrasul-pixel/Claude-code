import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    // Hashed JS/CSS go to /static so /assets stays reserved for your media files.
    assetsDir: 'static',
    cssCodeSplit: false,
  },
});
