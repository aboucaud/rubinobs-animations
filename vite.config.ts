import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// The pages live in pages/ (one HTML file per page); the built site is flat: dist/telescope.html…
const page = (name: string) => resolve(import.meta.dirname, 'pages', `${name}.html`);

export default defineConfig({
  root: 'pages',
  plugins: [
    {
      // dev server: a page's `../src/…` reaches the server as `/src/…`, outside the root; serve it from src/
      name: 'serve-src',
      configureServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (req.url?.startsWith('/src/')) req.url = '/@fs' + resolve(import.meta.dirname, '.' + req.url);
          next();
        });
      },
    },
  ],
  base: './',
  publicDir: '../public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
    assetsDir: 'assets',
    // three.js alone is ~640 kB (minified): it gets its own chunk, shared by every page and
    // cached by the browser independently of the (small, frequently changing) page code
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      input: Object.fromEntries(
        ['index', 'telescope', 'camera', 'filters', 'observatory', 'film', 'film-3d', 'about'].map((n) => [n, page(n)]),
      ),
      output: {
        manualChunks: (id: string) => (id.includes('node_modules/three/') ? 'three' : id.includes('node_modules/lil-gui/') ? 'gui' : undefined),
      },
    },
  },
});
