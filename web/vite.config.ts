import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = {
  // 开发期把 /api 转发到后端，避免跨域
  '/api': { target: 'http://127.0.0.1:3100', changeOrigin: true },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5180,
    proxy,
  },
  // 生产产物本地预览：npm run preview -w @pingpong/web
  preview: {
    port: 4180,
    proxy,
  },
  build: { outDir: 'dist', sourcemap: false },
});
