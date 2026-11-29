# Serein Frontend

Aplikasi SPA Vue 3.5 (`<script setup lang="ts">`) untuk keuangan personal & bisnis, invoice dan quotation freelance, serta to-do, catatan, dan kalender pribadi.

## Teknologi

| Area | Pustaka |
|---|---|
| Kerangka | Vue 3.5, TypeScript, Vite 8 |
| UI & Tema | PrimeVue 4 (`ClarioPreset` gelap), Tailwind CSS v4, Lucide |
| Data & State | Axios, TanStack Vue Query, Pinia, Vue Router |
| Utilitas | VueUse, date-fns, big.js, Chart.js, Tiptap, FullCalendar |

## Struktur Folder

```text
frontend/
├── src/
│   ├── assets/             # Aset statis & brand
│   ├── components/         # Komponen layout, shared, dan domain berbasis PrimeVue 4
│   ├── composables/        # Hook TanStack Query, mutasi, permission, toast, confirm
│   ├── lib/                # Helper murni (money, dates, invoice-calc, rrule, query-client)
│   ├── router/             # Definisi route lazy & navigation guard
│   ├── services/           # Klien HTTP Axios (auto-refresh token & Idempotency-Key)
│   ├── stores/             # Store Pinia (auth, ui, workspace)
│   ├── theme/              # Preset tema PrimeVue (terang & gelap) & locale Indonesia
│   ├── types/              # Tipe TypeScript kontrak API
│   └── views/              # Halaman publik/auth & modul aplikasi di bawah Dashboard/
├── nginx/                  # Konfigurasi Nginx SPA (default.conf)
├── Dockerfile              # Multi-stage image Vite build -> Nginx non-root (port 80)
├── docker-compose.yml      # Kontainer produksi frontend (clario_frontend_web)
└── .env.example            # Template konfigurasi environment
```

## Menjalankan Lokal (Development)

Prasyarat: Node.js 22+.

```powershell
Copy-Item .env.example .env
npm ci
npm run dev
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Menjalankan server pengembangan di `http://localhost:5173` |
| `npm run build` | Memeriksa tipe (`vue-tsc -b`) lalu mem-build bundle produksi ke `dist/` |
| `npm run preview` | Menjalankan pratinjau hasil build secara lokal |

## Deployment via Docker Compose

1. Salin `.env.example` menjadi `.env` dan sesuaikan `VITE_API_URL` ke alamat backend (misalnya `https://api.domainanda.com/api/`):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Build bundle Vite dan jalankan container Nginx (port `80`):
   ```powershell
   docker compose up -d --build
   ```

## Shortcut Keyboard

`N` catat transaksi · `I` invoice baru · `/` atau `Ctrl+K` cari · `G D` / `G T` pindah ke Dashboard / Transaksi · `?` daftar shortcut.
