import { defineConfig } from 'vite';

// base: './' keeps asset URLs relative so the same build works on
// Vercel / Netlify / GitHub Pages (project sub-paths) without changes.
export default defineConfig({
  base: './',
  resolve: {
    // The dev importmap uses `three/addons/...`; map it to the real
    // examples/jsm path so the bundled build resolves the same imports.
    alias: [{ find: /^three\/addons\//, replacement: 'three/examples/jsm/' }],
  },
  build: {
    target: 'es2020',
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 1400,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
          gsap: ['gsap'],
        },
      },
    },
  },
  server: { port: 5173, open: true },
});
