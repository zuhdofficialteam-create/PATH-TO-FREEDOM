import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  root: '.',
  base: './',

  build: {
    outDir:   'dist',
    emptyOutDir: true,
    target:   'es2020',
    minify:   'terser',
    chunkSizeWarningLimit: 100,

    terserOptions: {
      compress: {
        drop_console:  true,
        drop_debugger: true,
        passes: 2,
        pure_funcs: ['console.info', 'console.warn', 'console.debug'],
      },
      mangle: { toplevel: false },
      format: { comments: false },
    },

    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
      },
      output: {
        manualChunks(id) {
          if (id.includes('crypto-service') || id.includes('auth-service')) return 'auth';
          if (id.includes('js/core/')) return 'core';
          if (id.includes('map-renderer') || id.includes('particles')) return 'heavy';
          if (id.includes('app-core') || id.includes('js/modules/') || id.includes('js/utils/')) return 'app';
        },
        entryFileNames: 'js/[name]-[hash].js',
        chunkFileNames: 'js/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
      },
    },
  },

  server: {
    port: 3000,
    open: true,
    headers: {
      'Content-Security-Policy': [
        "default-src 'self'",
        "script-src 'self' 'unsafe-inline'",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
      ].join('; '),
      'Link': [
        '</assets/fonts/cairo-arabic-400-normal.woff2>; rel=preload; as=font; type="font/woff2"; crossorigin',
      ].join(', '),
    },
  },

  preview: {
    port: 4173,
    headers: {
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'SAMEORIGIN',
    },
  },
});
