import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const proxy = {
  '/api': { target: 'http://127.0.0.1:3100', changeOrigin: true },
};

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5181,
    proxy,
  },
  // 生产产物本地预览：npm run preview -w @pingpong/admin
  preview: {
    port: 4181,
    proxy,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // 把体积大的第三方库拆出去，首屏 JS 更小
        manualChunks: {
          react: ['react', 'react-dom', 'react-router-dom'],
          antd: ['antd', '@ant-design/icons'],
        },
      },
    },
  },
});
