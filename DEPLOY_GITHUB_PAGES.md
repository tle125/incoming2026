# Deploy GitHub Pages สำหรับ Vite (React)

1. Push โฟลเดอร์ docs (ที่ build แล้ว) ขึ้น main branch
2. ไปที่หน้า Settings ของ GitHub repository
3. เลือก Pages (หรือ Deployments > Pages)
4. Source: เลือก main branch และโฟลเดอร์ /docs
5. กด Save

GitHub Pages จะ deploy แอปของคุณจาก docs/ บน main branch

## หมายเหตุ
- base ใน vite.config.ts ต้องเป็น './' หรือ '/<repo-name>/'
- ทุกครั้งที่ build ใหม่ ให้ commit/push docs/ ขึ้น main branch
