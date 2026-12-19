import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Port 3000 matches the backend's default CORS origin (app.cors.allowed-origin=http://localhost:3000).
export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    open: false,
  },
});
