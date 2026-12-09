# ระบบจัดการข้อมูลนักเรียน (Student CRUD + Supabase)

เว็บแอปพลิเคชันสำหรับจัดการข้อมูลนักเรียน (`public.student`) เชื่อมต่อกับ **Supabase** พัฒนาด้วย React, TypeScript, Vite และ Tailwind CSS

## ฟีเจอร์หลัก

- **Supabase Auth:** เข้าสู่ระบบและสมัครสมาชิกด้วย Email / Password ก่อนเข้าใช้งานระบบ
- **CRUD Student:** เพิ่ม แก้ไข ค้นหา จัดเรียง และลบข้อมูลนักเรียน (รหัสนักเรียน 11 หลัก `sid`, `sname`, `phone`, `image`)
- **Supabase Storage + Image Compression:** ย่อขนาดรูปภาพฝั่ง Client ให้ไม่เกิน `800 KB` ก่อนอัปโหลดเข้า bucket `student-images` และลบไฟล์เก่าอัตโนมัติเมื่อเปลี่ยนหรือลบข้อมูล
- **พิมพ์บัตรนักเรียน (ATM Size):** พิมพ์บัตรนักเรียนแนวนอนขนาดมาตรฐานบัตร ATM (`85.6mm × 53.98mm`) ในโทนสีน้ำเงิน-ขาว (วิทยาลัยเทคนิคระยอง)

## การติดตั้งและรันโปรเจกต์

1. ติดตั้ง dependencies:

   ```bash
   npm install
   ```

2. คัดลอกไฟล์ `.env.example` เป็น `.env.local` แล้วใส่ค่า Supabase ของคุณ:

   ```env
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key_here
   ```

3. รัน Development Server:

   ```bash
   npm run dev
   ```

4. ตรวจสอบ Lint และ Production Build:

   ```bash
   npm run lint
   npm run build
   ```

## CI/CD (GitHub Actions + GitHub Pages)

Workflow อยู่ที่ [`.github/workflows/ci-cd.yml`](.github/workflows/ci-cd.yml) โดยจะทำงานเมื่อมี `push` หรือ `pull_request` เข้า branch `main` (หรือกดสั่งรันเองจากแท็บ **Actions**):

1. **เปิดใช้งาน GitHub Pages:** ไปที่ **Settings → Pages** แล้วเลือก **Source: GitHub Actions**
2. **เพิ่ม Repository Secrets:** ไปที่ **Settings → Secrets and variables → Actions** แล้วเพิ่ม:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
3. **ตั้งค่า Redirect URL ใน Supabase Auth (ถ้าเปิดยืนยันอีเมล):** เพิ่ม `https://chonlasitk003.github.io/std-supabase/` ใน **Authentication → URL Configuration** ของ Supabase Dashboard

