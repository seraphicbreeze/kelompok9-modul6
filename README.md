# UNTAG Event Hub — Portal Kegiatan & Navigasi SKPI (Modul 9)

Aplikasi web interaktif dua arah (*Read & Write*) berbasis **React + Vite** untuk manajemen kegiatan kemahasiswaan dan pelacakan poin SKPI di **Universitas 17 Agustus 1945 Surabaya (UNTAG Surabaya)** — Kelompok 9.

Pada **Modul 9**, aplikasi hasil Modul 8 diuji langsung oleh mahasiswa di luar kelompok (*usability testing* pada live web menggunakan **Microsoft Clarity**), lalu diperbaiki melalui sprint perbaikan kode pada branch `fix/usability-iteration`.

## Tautan Publik & Deliverables
- **Link Live Web (Produksi):**
  - Portal Mahasiswa: `https://kelompok9-modul6.vercel.app`
  - Portal Pengelola: `https://kelompok9-modul6.vercel.app/pengelola`
- **Repositori GitHub Publik:** `https://github.com/seraphicbreeze/kelompok9-modul6`
- **Desain Figma Modul 5:** `https://www.figma.com/design/CrxuLupieVYeY0IBiITx0b/UIUX-VINIX7-KELOMPOK-9?node-id=295-3451&t=WSypj73wZHL3r1r3-1`
- **Alat Tracker:** Microsoft Clarity (skrip terpasang di `index.html`)
- **Branch Perbaikan:** `fix/usability-iteration`
- **GitHub Issues:** [#6](https://github.com/seraphicbreeze/kelompok9-modul6/issues/6) · [#7](https://github.com/seraphicbreeze/kelompok9-modul6/issues/7) · [#8](https://github.com/seraphicbreeze/kelompok9-modul6/issues/8)
- **Pull Request:** [#9](https://github.com/seraphicbreeze/kelompok9-modul6/pull/9) (`Fixes #6`, `Fixes #7`, `Fixes #8`)

---

## Panduan Singkat Halaman & Form yang Dapat Dicoba Mentor

Aplikasi ini memiliki **dua portal terpisah** dalam satu basis kode (*codebase*):

1. **Portal Mahasiswa (`/`)**
   - **Login Mahasiswa (`01_Login` & `02_Login_Error`):**
     - Masukkan **NBI 10 digit** (contoh: `1462400170`) dan kata sandi `1234`, lalu klik **Masuk** (tombol berubah menjadi `Mengirim...` sebelum masuk ke Beranda).
     - Sebanyak 15 mahasiswa (13 kandidat penguji dan 2 anggota kelompok) sudah terdaftar di `STUDENT_DIRECTORY` (`src/data/mockData.js`). Mahasiswa di luar daftar tetap bisa masuk memakai NBI masing-masing melalui fungsi `resolveStudentByIdentifier`.
     - Untuk menguji validasi error *real-time*, masukkan **NBI 9 digit** seperti `146200070` atau kolom kosong — pesan peringatan merah otomatis muncul di bawah kolom dan tombol **Masuk** dinonaktifkan.
   - **Beranda & Katalog Kegiatan (`03_Beranda`, `04_Katalog`, `05_Katalog_Kosong`):**
     - Data kegiatan ditarik secara asinkron (`fetch('/data/events.json')`) dengan animasi **Loading Skeleton**.
     - Gunakan kolom pencarian, tab kategori (`Semua Acara`, `Seminar`, `Workshop`, `Lomba`), filter status SKPI, bulan pelaksanaan, dan kuota. Jika hasil pencarian kosong, **Empty State** tampil lengkap dengan tombol **Reset Filter & Tampilkan Semua Kegiatan**.
     - **(Baru, Modul 9)** Status filter katalog tersimpan pada URL (contoh: `?category=workshop`), sehingga tetap bertahan saat halaman di-*refresh* atau saat kembali dari halaman detail acara.
     - **(Baru, Modul 9)** Kata kunci pencarian aktif ditampilkan sebagai *chip* di atas daftar kegiatan (terutama pada tampilan mobile) beserta tombol hapus cepat **(×)**.
     - Untuk menguji **Error State**, buka URL dengan parameter `?error=1` (contoh: `http://localhost:5173/?error=1`) untuk melihat pesan gangguan koneksi beserta tombol **Coba Lagi**.
   - **Formulir Pendaftaran 3 Langkah (`06_Detail_Acara` → `07` → `08` → `09_Sukses_ETiket`):**
     - Pilih salah satu kegiatan (misalnya *Workshop Cyber Security & Cloud*) → klik **Daftar Sekarang**.
     - Uji validasi `.trim()` dan pesan error *inline* di bawah kolom Nama, NBI 10 digit, Fakultas, Program Studi, dan Email.
     - Pada langkah konfirmasi, klik **Kirim Pendaftaran** — tombol terkunci dan berubah menjadi **`Mengirim...`**, **Toast Notification** muncul, kuota berkurang otomatis, dan **E-Tiket QR** tersimpan permanen di `localStorage` (`Riwayat Tiket`) meskipun halaman di-*refresh*.

2. **Portal Pengelola — Admin PKA & Pengurus HIMA/BEM (`/pengelola`)**
   - Akses langsung melalui URL `/pengelola` (sengaja dipisahkan dari antarmuka mahasiswa).
   - Masukkan email valid (contoh: `admin.pka@untag-sby.ac.id`) dan kata sandi minimal 4 karakter, lalu pilih **Masuk sebagai Admin (PKA)** atau **Masuk sebagai Pengurus (HIMA/BEM)**.
   - **Alur Pengajuan & Persetujuan Dua Arah:**
     1. Masuk sebagai **Pengurus (HIMA/BEM)** → buka formulir **Pengajuan Acara Baru** di bagian bawah halaman, isi data dengan valid, dan klik **Kirim untuk Persetujuan Admin** (tombol terkunci menjadi `Mengirim...` + muncul Toast).
     2. Keluar dan masuk sebagai **Admin (PKA)** → tinjau pengajuan baru pada **Antrean Persetujuan Acara**, klik **Setujui** (atau **Tolak** dengan alasan wajib yang tervalidasi), lalu cek pencatatan otomatisnya pada **Jejak Audit Sistem**.
   - **Simulasi Scan QR Check-in (`Scan QR Check-in`):**
     - Klik tombol **Simulasi Scan Valid (Pinkan)** (`#UNTAG-2026-0902`) untuk mencatat kehadiran pertama kali, atau klik **Simulasi Scan Ganda** (`#UNTAG-2026-0891`) untuk menguji penolakan tiket yang sudah pernah dipindai.

---

## Usability Testing pada Live Web (Modul 9)

### 1. Pemasangan Tracker
Microsoft Clarity dipasang dengan menyematkan skrip pelacak di `index.html`, lalu di-*push* ke GitHub sehingga aktif otomatis pada deployment Vercel. Fitur yang dipakai: rekaman layar (*session replay*) untuk menghitung durasi pengerjaan, peta panas klik/tap/scroll, serta deteksi *dead clicks* dan *rage clicks*.

### 2. Skenario Tugas
Pengujian dilakukan kepada mahasiswa di luar Kelompok 9 (4 penguji, P1–P4) melalui WhatsApp. Setiap penguji mengerjakan tiga tugas secara mandiri tanpa dipandu letak tombolnya:

| No | Skenario | Instruksi Tugas | Tujuan Evaluasi |
| :-- | :-- | :-- | :-- |
| 1 | Filter & Detail | Login dengan NBI dan kata sandi `1234`, buka katalog, gunakan filter kategori Workshop (atau bulan November 2026), lalu buka detail salah satu acara untuk mengecek poin SKPI. | Kemudahan menemukan kontrol filter dan memeriksa informasi poin SKPI. |
| 2 | Pencarian | Cari "Cyber Security", lalu buka detail kegiatan *Workshop Cyber Security & Cloud*. | Kejelasan kolom pencarian dan navigasi menuju halaman detail. |
| 3 | Pendaftaran Utama | Daftar pada *Workshop Cyber Security & Cloud* sampai muncul E-Tiket QR, ambil *screenshot*, lalu diamkan halaman ± 10 detik sebelum ditutup. | Penyelesaian alur pendaftaran sampai bukti tiket terbit. |

### 3. Metrik & Hasil Pengujian
Tiga metrik sederhana digunakan: **Task Success Rate** (mulus = 100%, sempat nyasar = 50%, gagal = 0%), **Time-on-Task** (dari rekaman Clarity), dan **Single Ease Question/SEQ** (skala 1–7).

| Skenario Tugas | Berhasil (%) | Rata-rata SEQ (1–7) |
| :-- | :-: | :-: |
| Tugas 1 (Filter & Detail) | 75% | 7,00 |
| Tugas 2 (Pencarian) | 75% | 6,75 |
| Tugas 3 (Daftar E-Tiket QR) | 75% | 6,75 |
| **Rata-rata Keseluruhan** | **75%** | **6,83** |

- **Rata-rata durasi sesi Clarity: 366 detik** (gabungan Tugas 1–3, n = 2 rekaman yang berhasil masuk: P3 = 387 detik, P4 = 345 detik).
- Rekaman P1 dan P2 tidak tertangkap pelacak akibat pengaturan privasi perangkat/peramban, tetapi penyelesaian tugas tetap terkonfirmasi lewat *screenshot* E-Tiket QR.
- Rekaman Clarity: [P3](https://clarity.microsoft.com/shared/recording/11ef82e8-c447-4354-8ffb-c1195831961c) · [P4](https://clarity.microsoft.com/shared/recording/62c7cb92-6af5-4a3c-b849-11a43c02c31f)

### 4. Temuan & GitHub Issues
Klasifikasi keparahan mengikuti Brief Modul 9: **Kritis/Mayor**, **Minor**, dan **Kosmetik**.

| Issue | Temuan | Keparahan | Berkas Diubah |
| :-- | :-- | :-- | :-- |
| [#6](https://github.com/seraphicbreeze/kelompok9-modul6/issues/6) | Kartu ilustrasi statis di hero Beranda menyerupai widget interaktif dan memicu *dead clicks* (25% dari 12 sesi); teks "Sisa 20 Kursi" tidak sinkron dengan status kegiatan. | Minor | `BerandaPage.jsx`, `global.css` |
| [#7](https://github.com/seraphicbreeze/kelompok9-modul6/issues/7) | Pilihan filter katalog reset saat *refresh* atau kembali dari halaman detail; tab kategori belum sinkron dengan kotak centang panel kiri. | Minor | `eventService.js`, `App.jsx`, `KatalogPage.jsx` |
| [#8](https://github.com/seraphicbreeze/kelompok9-modul6/issues/8) | Pencarian aktif tersembunyi di mobile dan tidak ada tombol hapus cepat (×), sehingga daftar tampak "kehilangan" acara. | Minor | `Navbar.jsx`, `KatalogPage.jsx`, `global.css` |

### 5. Sprint Perbaikan Kode (Before vs After)
- **Issue #6:** Kartu ilustrasi statis di sisi kanan hero dihapus dan tata letak hero disederhanakan menjadi satu kolom agar lebih minimalis dan tidak mengecoh pengguna.
- **Issue #7:** Status filter (kategori, bulan, status SKPI, kuota) disimpan pada URL *query parameters* sehingga tetap bertahan saat *refresh* maupun kembali dari halaman detail.
- **Issue #8:** Kata kunci pencarian aktif ditampilkan sebagai *chip* beserta jumlah hasil di tampilan mobile, dilengkapi tombol hapus cepat (×).

Seluruh perbaikan dikerjakan pada branch `fix/usability-iteration`, digabungkan ke `main` lewat Pull Request #9, lalu diverifikasi setelah deploy ulang di Vercel. Tangkapan layar *before vs after* lengkap tersedia pada laporan PDF Modul 9.

---

## Arsitektur Data Dinamis, Form & UX States (Modul 8)

### 1. Sumber Data Dinamis & Persistensi (`src/services/eventService.js`)
- **Dataset JSON Asinkron (`public/data/events.json`):** Seluruh daftar kegiatan dimuat secara dinamis menggunakan `fetch('/data/events.json')` dan dirender melalui komponen tunggal `EventCard.jsx` dengan `.map()` tanpa *hardcode* kartu berulang.
- **Dukungan Endpoint Eksternal Opsional:** Jika variabel `VITE_API_BASE_URL` diisi pada `.env.local`, layanan otomatis mengarahkan operasi `GET` dan `POST` ke REST API eksternal (seperti MockAPI.io).
- **Persistensi `localStorage` Terstruktur:** Seluruh pendaftaran tiket, sisa kuota, daftar favorit, pengajuan acara HIMA, status persetujuan Admin, hasil scan QR, dan jejak audit disimpan pada `localStorage` (`untag_event_hub_v8_*`) serta dapat diatur ulang melalui tombol **Reset Data Simulasi** di halaman **Profil**.

### 2. Validasi, Sanitasi & Keamanan `.env`
- Seluruh formulir menerapkan sanitasi `.trim()`, pengecekan format NBI 10 digit, format email, angka, dan tautan URL (`http://` / `https://`) dengan pesan error merah tepat di bawah kolom bermasalah (`noValidate`).
- Seluruh tombol submit memiliki *state* pengiriman (`disabled` + spinner + teks **`Mengirim...`**) untuk mencegah pengiriman ganda (*double submit*).
- File `.env` dan `.env.local` dikecualikan melalui `.gitignore`, sedangkan `.env.example` disediakan sebagai template aman di repositori publik.

### 3. Kelengkapan UX States
- **Loading State:** Komponen `EventCardSkeleton.jsx` dengan animasi *shimmer* saat data dimuat serta indikator `Mengirim...` pada tombol formulir.
- **Empty State:** Tampilan informatif dengan ringkasan filter aktif dan tombol **Reset Filter** saat pencarian/filter katalog tidak menemukan hasil.
- **Error State:** Penanganan `try / catch` saat `fetch()` gagal dengan kartu error ramah pengguna dan tombol **Coba Lagi**.
- **Toast Notification:** Komponen `ToastContainer.jsx` menggantikan seluruh `alert()` / `confirm()` bawaan browser.

---

## Alur Git Branch, Pull Request & Deployment

1. **Kerja pada Branch Perbaikan (`fix/usability-iteration`):**
   ```bash
   git checkout -b fix/usability-iteration
   git add .
   git commit -m "fix(modul-9): perbaikan hero beranda, persistensi filter katalog, dan indikator pencarian mobile"
   git push -u origin fix/usability-iteration
   ```
2. **Pull Request ke `main`:** Buat **Pull Request** dari `fix/usability-iteration` menuju `main` dengan menautkan Issue (`Fixes #6`, `Fixes #7`, `Fixes #8`), tinjau perubahan, lalu klik **Merge Pull Request**.
3. **Deploy Produksi:** Repositori GitHub terhubung ke **Vercel** (konfigurasi SPA pada `vercel.json`), sehingga setiap *merge* ke `main` otomatis di-*deploy* ulang.

## Cara Menjalankan Proyek Secara Lokal

1. Pastikan **Node.js** (v18+) sudah terpasang.
2. Pasang dependensi dan jalankan server lokal:
   ```bash
   npm install
   npm run dev
   ```
3. Buka alamat lokal yang muncul di terminal (biasanya `http://localhost:5173`).

---

## Kontribusi Anggota Kelompok
| Nama Anggota | NBI / NIM | Peran & Kontribusi |
| :--- | :--- | :--- |
| Evania Junia Amanda | 1462400170 | Design System, Implementasi React + Vite, Data Dinamis, Validasi Form & UX States, pemasangan Microsoft Clarity, dan sprint perbaikan kode Modul 9. |
| Pinkan Dea Sastri Yuliana | 1462400153 | Melakukan pengujian fitur aplikasi, mengelola pengujian pengguna (WhatsApp), melengkapi dokumentasi, dan menyusun laporan akhir PDF. |

---

## Log Prompt AI & Catatan Perbaikan Manual

### Log Prompt AI (Modul 7 & Modul 8)
1. **Fondasi Design System & 19 Layar (Modul 7):** *"Bangun aplikasi React + Vite untuk UNTAG Event Hub berdasarkan 19 layar Figma dengan palet merah kampus #B40000, tipografi Inter, Portal Mahasiswa, Portal Pengelola (Admin PKA & Pengurus HIMA), dan navigasi responsif mobile drawer."*
2. **Pemisahan Rute Portal & Data Dinamis JSON (Modul 8):** *"Pisahkan akses Portal Pengelola ke rute #/pengelola agar tidak muncul di halaman mahasiswa, pindahkan daftar acara ke public/data/events.json, dan buat layanan fetch asinkron dengan persistensi localStorage."*
3. **UX States Lengkap (Modul 8):** *"Tambahkan komponen EventCardSkeleton dengan animasi shimmer, penanganan try/catch dengan kartu Error State + tombol Coba Lagi, tombol Reset pada Empty State katalog, serta ToastContainer untuk menggantikan alert() bawaan browser."*
4. **Validasi Form Inline, Sanitasi `.trim()`, & Status `Mengirim...` (Modul 8):** *"Tambahkan validasi .trim() dan pesan error tepat di bawah setiap kolom input pada seluruh formulir (Login, Pendaftaran 3 Langkah, Profil, Pengajuan Acara HIMA, Modal Admin & Pengurus, serta Verifikasi Manual Scan QR) beserta penguncian tombol dan teks 'Mengirim...' saat submit."*

### Catatan Perbaikan Manual
- Membersihkan komponen `EventCard.jsx` dari ikon centang berlebih pada *badge* status `Sudah Terdaftar` serta menghapus *unused import* `CheckIcon` agar tampilan kartu kegiatan lebih minimalis.
- Menambahkan kelas `.textarea-input.input-has-error` pada `src/styles/global.css` agar *border* merah konsisten pada kolom `textarea` modal penolakan acara dan perubahan status manual peserta.
- Menyelaraskan penamaan acara, sisa kuota, dan format NBI 10 digit (`1462400170`) di seluruh layar Portal Mahasiswa dan Portal Pengelola.
- **(Modul 9)** Mengurutkan skenario uji: Tugas 1 dimulai dari Filter, lalu Tugas 2 menguji Pencarian ke *Workshop Cyber Security & Cloud* yang masih berstatus *Kuota Tersedia*. Hal ini dilakukan karena pada uji coba awal ditemukan kata kunci pencarian dari Beranda masih tertinggal saat berpindah ke Katalog, serta dua kegiatan lain sudah berstatus *Terdaftar*.
- **(Modul 9)** Menyiapkan 15 akun mahasiswa pada `STUDENT_DIRECTORY` agar penguji dapat langsung login memakai NBI masing-masing dan kata sandi `1234`.
