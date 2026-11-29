# AGENTS.md — Serein Frontend Engineering Rules (`frontend/`)

Dokumen ini berlaku khusus untuk seluruh pekerjaan di direktori `frontend/` dan melengkapi aturan global pada root `../AGENTS.md`, spesifikasi fungsional `../PRD.md`, serta sistem desain `../DESIGN.md`.

---

## 1. Stack, Tooling, & Batasan Proyek

- **Stack Inti**: Vue 3.5 (`<script setup lang="ts">`), TypeScript, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite` + `tailwindcss-primeui`), PrimeVue 4.5 (`ClarioPreset` turunan Aura), ikon `@phosphor-icons/vue`, TanStack Vue Query, axios, Pinia, Vue Router, `vee-validate` (tanpa `zod`), Chart.js (lewat PrimeVue `Chart`), VueUse, `date-fns` (locale `id`), `big.js`, dan TipTap (editor catatan).
- **Package Manager**: Wajib **npm** (`npm ci`, `npm install`, Node.js 22+). Jangan gunakan `pnpm` atau `yarn`.
- **Pemeriksaan Kualitas**: Gerbang kompilasi wajib adalah `npm run build` (`vue-tsc -b && vite build`), ditambah audit teks dan pemeriksaan manual di browser (`375px` & `1280px`).
- **Batas Ukuran File**: Maksimal **600 baris** per file `.vue` atau `.ts`.

---

## 2. Arsitektur Frontend

1. **Alur Data ke Backend**:
   - Urutan lapisan: `src/types/` → `src/services/` → `src/composables/<domain>/` → `src/components/` → `src/views/`.
   - `src/types/` berisi tipe yang ditulis manual mengikuti `backend/docs/swagger.json`.
   - `src/services/*.service.ts` memanggil API lewat instance axios di `src/services/http.ts`. Instance ini memasang bearer token, me-refresh sesi saat 401, dan mengirim header `X-Serein-Workspace`.
   - Server state dikelola TanStack Vue Query di composable. Komponen dan view tidak memanggil axios langsung.
2. **Route & Guard**:
   - Route didefinisikan per area di `src/router/routes/`. `src/router/guards.ts` menangani pemulihan sesi, login, izin (`meta.permission`), dan halaman khusus pemilik (`meta.developerOnly`). Login hanya lewat tombol Google dan tombol Coba Demo; tidak ada form password, halaman setup, registrasi, paket, atau admin.
   - Role akun dibaca dari `useAuthStore()` (`isDeveloper`, `isDemo`). Fitur yang tertutup untuk akun demo (Audit AI, sesi, ubah profil) disembunyikan di UI dan tetap ditolak server.
3. **`src/stores/` (Pinia)**:
   - Hanya untuk state sisi klien (`auth.ts`, `ui.ts`, `workspace.ts`). Store tidak memanggil HTTP.
4. **Form & Validasi**:
   - Gunakan `vee-validate` (`useForm` + `defineField`) dengan fungsi validasi inline berbahasa Indonesia langsung pada form (tanpa `zod`).
   - Pesan error field dirender memakai PrimeVue `Message severity="error" size="small"`.
5. **Uang & Keamanan Konten**:
   - Nominal Rupiah selalu bilangan bulat integer; kuantitas & tarif pajak dikirim sebagai string desimal; kalkulasi invoice memakai `big.js` di `src/lib/invoice-calc.ts`. **Dilarang memakai operasi float untuk uang.**
   - Jangan memakai `v-html` untuk konten yang bukan buatan aplikasi sendiri. Bila kelak perlu merender HTML dari luar, sanitasi dulu.

---

## 3. Aturan Sistem Desain & UI (`DESIGN.md`)

1. **Wajib Komponen PrimeVue 4 (Tanpa Wrapper & Tanpa Kontrol Mentah)**:
   - Semua tombol, input, nominal, select, datepicker, tabel, paginator, dialog, drawer, tag, tab, chart, toast, OTP, dan upload wajib di-import eksplisit dari PrimeVue 4 sesuai tabel `DESIGN.md` bagian 6.
   - **Dilarang** membuat folder `components/ui/` atau wrapper primitif (`CButton`, `CInput`, `MoneyInput`, `StatusPill`, dll.).
   - **Dilarang** menulis elemen HTML interaktif mentah (`<button>`, `<input>`, `<select>`, `<textarea>`, `<table>`) di file `.vue`.
2. **Mode Terang dan Gelap (palet Laut Senja)**:
   - Setiap token warna di `src/style.css` ditulis sekali dengan `light-dark(terang, gelap)`. Bawaannya mengikuti perangkat; pilihan pengguna lewat `useColorScheme` (`src/composables/common/`) dan `src/lib/color-scheme.ts`.
   - Jangan memakai varian `dark:` Tailwind, class tema buatan sendiri, atau `prefers-color-scheme` di komponen. Warna baru ditambahkan sebagai token `light-dark()` dan dicek kontrasnya di kedua mode.
   - Warna untuk canvas chart diambil lewat `cssVar()` di dalam `computed`, supaya ikut berganti saat tema berubah.
   - Kertas invoice (`InvoicePaper`, halaman publik `/i/:token` dan `/q/:token`) selalu putih di kedua mode. Teks di atas foto memakai token tetap `paper` dan `paper-ink`.
3. **Aturan Ketat Class Tailwind CSS v4**:
   - Tailwind hanya digunakan untuk layout dan spacing (`flex`, `grid`, `gap-*`, `p-*`).
   - **Dilarang keras** menggunakan arbitrary value piksel maupun warna hex di atribut `class` (`w-[248px]`, `text-[13px]`, `bg-[#0F4A54]`) serta kelas warna palet bawaan Tailwind (`bg-blue-500`, `text-gray-400`, dll.).
4. **Ikon & Gambar**:
   - Ikon hanya dari `@phosphor-icons/vue` (`PhHouse`, `PhWallet`, ...). Ketebalan bawaan `bold` diatur global di `main.ts`; pakai `weight="fill"` untuk keadaan aktif atau ikon di atas bidang berwarna.
   - Gambar disimpan di `src/assets/images/` (WebP) dan sumbernya dicatat di `CREDITS.md` di folder itu. Jangan menautkan gambar dari server luar.
5. **Tipografi, Bahasa, & Aksesibilitas**:
   - Antarmuka 100% Bahasa Indonesia yang singkat dan aktif (`DESIGN.md` bagian 8; format uang `Rp 12.450.000`, tanggal `23 Nov 2026`).
   - Seluruh angka nominal uang wajib menggunakan font angka tabular (`JetBrains Mono` / `tabular-nums`) dan rata kanan pada tabel/ringkasan.
   - Penuhi standar WCAG 2.2 AA: ring fokus terlihat jelas, semua aksi dapat dioperasikan dari keyboard, dan menghormati `prefers-reduced-motion`.

---

## 4. Gerbang Verifikasi Wajib Frontend

```powershell
Set-Location "d:\Code Programming\Personal-Project\Clario\frontend"
npm run build
```
(`vue-tsc -b && vite build` wajib lulus dengan exit code `0`).
