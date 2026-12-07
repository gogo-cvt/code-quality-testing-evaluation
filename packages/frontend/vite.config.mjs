import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const { REACT_APP_API_URL } = loadEnv(mode, process.cwd(), 'REACT_APP_API_URL');

  return {
    build: { outDir: 'build' },
    define: { 'process.env.REACT_APP_API_URL': JSON.stringify(REACT_APP_API_URL ?? '') },
    plugins: [react()]
  };
});
