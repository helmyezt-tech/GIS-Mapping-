# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

SoilMap / "Advanced GIS Dashboard" (PPKS): peta hara tanah (N, P, K, Mg) Jawa Barat, digitasi titik lahan, analisis & rekomendasi pupuk. React 19 + Vite 8 + react-leaflet, dua server Express, PostgreSQL. Teks UI dan kode berbahasa Indonesia.

Repo ini fork dari `asyrafrzki/GIS-Mapping-`; remote `origin` = fork `helmyezt-tech/GIS-Mapping-`, remote `upstream` = repo asli. Branch kerja/deploy: `deploy-vps`.

## Perintah

```bash
npm ci && npm run dev            # frontend Vite :5173
npm run build                    # build produksi -> dist/ (pakai .env.production)
npm run server                   # root server.js (API layer), default :3001, override PORT=3002
cd backend && npm ci && npm run dev   # backend Postgres (nodemon) :3001, butuh backend/.env
psql "$DATABASE_URL" -f backend/schema.sql   # schema idempotent (CREATE TABLE IF NOT EXISTS)
bash deploy/smoke.sh http://<host>           # smoke test end-to-end (via Nginx, satu origin)
```

Tidak ada linter dan tidak ada test: `jest` terpasang tetapi belum ada file test. Verifikasi = `npm run build` + `deploy/smoke.sh`.

## Arsitektur

**Dua backend terpisah**, keduanya default port 3001:
- `server.js` (root, Express 5): API layer berbasis file → `/api/layers`, `/api/summary`, `/api/compare`, `/api/layer/:filename/{stats,bbox,kabupaten,filter,...}`. Membaca `public/<nama>.json` dan mem-parse ulang di setiap request (tanpa cache).
- `backend/` (Express 4, `pg`, JWT): `/api/auth`, `/api/points`, `/api/reports`, `/api/dashboard`, `/api/analisis-tanah`. Pola: `routes/` → `controllers/` (SQL mentah via `pool` dari `config/db.js`) → `utils/`. Auth: `protect` (Bearer JWT) + `allowRoles('admin'|'user')`. Saat start, `seed/seedAdmin.js` membuat `admin@soilmap.local` bila belum ada admin.

Di produksi, Nginx (`deploy/nginx-gis.conf`) menyatukan keduanya: regex `/api/(layers?|summary|compare)` → :3002 (root server), sisanya `/api/` → :3001 (backend). Saat dev lokal keduanya bentrok di 3001, dan frontend memakai satu `VITE_API_URL` (default `http://localhost:3001`) untuk keduanya, jadi hanya salah satu yang bisa dipakai kecuali dijalankan di balik proxy.

**Data GeoJSON**: sumber satu-satunya `backend/data/geojson/{nitrogen,fosfor,kalium,magnesium}.geojson` (20–50 MB, `properties.gridcode` 1–5). Frontend (`src/app.jsx`) dan root `server.js` membutuhkannya sebagai `public/JABAR_{NITROGEN,PHOSPHOR,KALIUM,MAGNESIUM}.json`. File ini di-gitignore dan dibuat sebagai symlink oleh `deploy/deploy.sh`; untuk dev lokal di Windows cukup disalin. `backend/src/utils/nutrientGeojsonService.js` memuat GeoJSON ke memori secara lazy, mencari nilai hara titik dengan turf point-in-polygon (gridcode → kadar), lalu fallback ke konstanta `DEFAULT_*`. `utils/analisisTanahCalculator.js` menghitung rekomendasi pupuk (urea/TSP/KCl/dolomit, 2 aplikasi).

**Frontend tanpa router**: `src/main.jsx` memilih halaman dari state string `page` (`'login'`, `'user-dashboard'`, `'digitasi'`, `'analisis-tanah'`, `'laporan'`, `'dashboard'`, `'rekomendasi'`, ...) dan setiap halaman menerima `onNavigate(pageName)`. Session (`{token, user}`) disimpan di localStorage `soilmap_session` (`src/services/api.js`). Role admin selalu diarahkan ke `pages/adminDashboard.jsx`. `src/testing.jsx` tidak dipakai di mana pun. Styling memakai objek style inline per file; ikon dari CDN `lucide-static`.
- Base URL API: `src/services/api.js` (backend) serta `src/dashboard.jsx` dan `src/rekomendasi.jsx` (API layer). Semuanya memakai `import.meta.env.VITE_API_URL ?? 'http://localhost:3001'`; `.env.production` mengosongkannya agar path menjadi relatif.
- Basemap Peta/Satelit (Esri) untuk peta kecil: `src/components/BasemapLayers.jsx` (prop `satellite` untuk default). Peta utama `app.jsx` punya pemilih basemap sendiri.

**Schema** (`backend/schema.sql`): `users`, `field_points` (titik/poligon lahan, `polygon_points` JSONB), `reports`, `soil_analysis_results`. Schema asli dari upstream tidak lengkap; versi ini disusun dari query di controller. Jika menambah kolom di controller, perbarui `schema.sql`. Karena `CREATE TABLE IF NOT EXISTS` tidak mengubah tabel yang sudah ada, kolom baru juga perlu `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`.

## Deploy (VPS Contabo, Ubuntu 24.04, HTTP via IP, belum ada domain/HTTPS)

Runbook lengkap: `deploy/README.md`. Proses PM2 (`deploy/ecosystem.config.cjs`): `gis-api` (backend, :3001) dan `gis-layer` (root server.js, :3002). Frontend disajikan Nginx dari `/var/www/gis/dist`; file `JABAR_*.json` dikirim sebagai `.gz` lewat `gzip_static`.

Alur update: commit → `git push` (branch `deploy-vps`) → `ssh gis-vps 'cd ~/gis-mapping && bash deploy/deploy.sh'` (pull, npm ci, symlink data, build, rsync dist, terapkan schema, `pm2 startOrReload`). Alias SSH `gis-vps` login sebagai user `gis` (bukan root); perubahan level root (Nginx, ufw, apt) harus dijalankan user lewat PuTTY. Setelah `smoke.sh`, hapus user uji `smoke%@test.local` yang ditinggalkannya.
