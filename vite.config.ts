import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// 上架规范：资源引用必须使用相对路径 base: './'，禁止 history 路由（本插件为单页，未使用路由）
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    // Base JS SDK 本身体积较大，单页边栏插件不做异步拆包，放宽提示阈值
    chunkSizeWarningLimit: 1200,
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
});
