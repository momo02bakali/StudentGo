import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const authTarget = process.env.VITE_DEV_AUTH_PROXY || 'http://127.0.0.1:8091';
const jobsTarget = process.env.VITE_DEV_JOBS_PROXY || 'http://127.0.0.1:8092';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api/auth': {
        target: authTarget,
        changeOrigin: true
      },
      '/api/jobs': {
        target: jobsTarget,
        changeOrigin: true
      }
    }
  }
});
