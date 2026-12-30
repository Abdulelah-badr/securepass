import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// In development, Vite proxies both backends so the browser sees a single origin,
// exactly like production behind the Vercel rewrites in vercel.json:
//   /api/*    -> Node.js server (accounts, history, admin)
//   /engine/* -> Python analysis engine (the only service that receives passwords)
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:4000', changeOrigin: false },
      '/engine': { target: 'http://localhost:8000', changeOrigin: true, rewrite: (p) => p.replace(/^\/engine/, '') },
    },
  },
  build: { sourcemap: false },
});
