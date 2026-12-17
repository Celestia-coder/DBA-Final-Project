import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The React app calls /api/... and Vite forwards it to the Express server (no CORS problems).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:4000' },
  },
});
