import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // ตั้งค่า base เป็น './' เพื่อให้ GitHub Pages เรียกไฟล์ assets (js/css) ได้ถูกต้อง
  // ไม่ว่าจะอยู่ sub-path ไหน
  base: './',
  build: {
    outDir: 'dist',
  },
});
