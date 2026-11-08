# Task Management App (Frontend + Backend)

## Frontend
React + TypeScript + Vite + Tailwind CSS.

```bash
npm install
npm run dev
```
Build produksi:
```bash
npm run build
npm run preview
```

## Backend
Node.js + TypeScript + Express, PostgreSQL (Neon).

```bash
cd backend
npm install
# isi backend/.env (lihat backend/.env.example)
npm run migrate
npm run dev
```
Build produksi:
```bash
npm run build
npm run start
```

Backend default port 4000. Frontend memanggil `/api/*` (proxy ke backend saat dev).

## Akun awal (seed dev)
- Owner: owner@example.com / password123
- User: user@example.com / password123

## Fitur
- Login dengan validasi form, tampilkan/sembunyikan password, loading & error state.
- Dashboard ringkasan tugas, laporan, pengingat, tugas terbaru & deadline terdekat, tindakan cepat.
- Manajemen Tugas: CRUD, pencarian & filter status, loading/error/empty state.
- Manajemen Laporan: CRUD, pencarian, status.
- Manajemen Pengingat: CRUD, penanda deadline mendekat/melewati waktu.
- Manajemen Pengguna (khusus Owner): CRUD dengan password saat pembuatan.

## Catatan
- Data disimpan di PostgreSQL Neon.
- Password di-hash dengan bcrypt.
- Role diperiksa di backend (JWT).
- Pemeriksaan role di frontend hanya untuk UX.
# Task-Management
