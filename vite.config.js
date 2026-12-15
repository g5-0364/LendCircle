// vite.config.js
// Vite is the build tool: it runs the dev server (npm run dev) and turns
// our JSX into plain JavaScript the browser understands.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
});
