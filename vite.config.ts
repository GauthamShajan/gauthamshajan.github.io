import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    target: 'es2022',
    assetsInlineLimit: 0,
    modulePreload: { polyfill: false },
    rollupOptions: {
      input: [
        'index.html',
        'projects/hookpulse/index.html',
        'projects/citeback/index.html',
        'skills/index.html',
      ],
    },
  },
});
