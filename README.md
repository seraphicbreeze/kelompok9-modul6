# UNTAG Event Hub — Portal Kegiatan & Navigasi SKPI

Aplikasi web interaktif dua arah (*Read & Write*) berbasis **React + Vite** untuk manajemen kegiatan kemahasiswaan, pendaftaran acara, dan pelacakan poin SKPI di **Universitas 17 Agustus 1945 Surabaya (UNTAG Surabaya)** — Kelompok 9.

Aplikasi ini dikembangkan secara bertahap mulai dari **Modul 7–8** (Design System, Data Dinamis, Form & UX States), **Modul 9** (Usability Testing dengan **Microsoft Clarity** dan sprint perbaikan pada branch `fix/usability-iteration`), hingga integrasi **Backend & Database Supabase** pada branch `feat/database` (PostgreSQL REST API, Row Level Security, penyimpanan pendaftaran peserta, pengajuan acara, dan unggah poster acara).

## Tautan Publik & Deliverables
- **Link Live Web (Produksi):**
  - Portal Mahasiswa: `https://kelompok9-modul6.vercel.app`
  - Portal Pengelola: `https://kelompok9-modul6.vercel.app/pengelola`
- **Repositori GitHub Publik:** `https://github.com/seraphicbreeze/kelompok9-modul6`
- **Desain Figma Modul 5:** `https://www.figma.com/design/CrxuLupieVYeY0IBiITx0b/UIUX-VINIX7-KELOMPOK-9?node-id=295-3451&t=WSypj73wZHL3r1r3-1`
- **Alat Tracker:** Microsoft Clarity (skrip terpasang di `index.html`)
- **Branch Perbaikan (Modul 9):** `fix/usability-iteration`
- **Branch Backend & Database:** `feat/database`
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
     - Data kegiatan ditarik secara asinkron dari **Supabase PostgreSQL REST API** (dengan *graceful fallback* ke `/data/events.json` dan cache `localStorage`) serta animasi **Loading Skeleton**.
     - Gunakan kolom pencarian, tab kategori (`Semua Acara`, `Seminar`, `Workshop`, `Lomba`), filter status SKPI, bulan pelaksanaan, dan kuota. Jika hasil pencarian kosong, **Empty State** tampil lengkap dengan tombol **Reset Filter & Tampilkan Semua Kegiatan**.
     - **(Modul 9)** Status filter katalog tersimpan pada URL (contoh: `?category=workshop`), sehingga tetap bertahan saat halaman di-*refresh* atau saat kembali dari halaman detail acara.
     - **(Modul 9)** Kata kunci pencarian aktif ditampilkan sebagai *chip* di atas daftar kegiatan (terutama pada tampilan mobile) beserta tombol hapus cepat **(×)**.
     - Untuk menguji **Error State**, buka URL dengan parameter `?error=1` (contoh: `http://localhost:5173/?error=1`) untuk melihat pesan gangguan koneksi beserta tombol **Coba Lagi**.
   - **Formulir Pendaftaran 3 Langkah (`06_Detail_Acara` → `07` → `08` → `09_Sukses_ETiket`):**
     - Pilih salah satu kegiatan (misalnya *Workshop Cyber Security & Cloud*) → klik **Daftar Sekarang**.
     - Uji validasi `.trim()` dan pesan error *inline* di bawah kolom Nama, NBI 10 digit, Fakultas, Program Studi, dan Email.
     - Pada langkah konfirmasi, klik **Kirim Pendaftaran** — tombol terkunci dan berubah menjadi **`Mengirim...`**, data pendaftaran tersimpan ke tabel **`registrations`** di Supabase, **Toast Notification** muncul, kuota berkurang otomatis, dan **E-Tiket QR** tersimpan di `localStorage` (`Riwayat Tiket`).

2. **Portal Pengelola — Admin PKA & Pengurus HIMA/BEM (`/pengelola`)**
   - Akses langsung melalui URL `/pengelola` (sengaja dipisahkan dari antarmuka mahasiswa).
   - Masukkan email valid (contoh: `admin.pka@untag-sby.ac.id`) dan kata sandi minimal 4 karakter, lalu pilih **Masuk sebagai Admin (PKA)** atau **Masuk sebagai Pengurus (HIMA/BEM)**.
   - **Alur Pengajuan, Upload Poster & Persetujuan Dua Arah:**
     1. Masuk sebagai **Pengurus (HIMA/BEM)** → buka formulir **Pengajuan Acara Baru** di bagian bawah halaman, isi data dengan valid, unggah **Poster Acara** (JPG/PNG/WebP, maks. 2 MB), dan klik **Kirim untuk Persetujuan Admin**. File poster otomatis diunggah ke **Supabase Storage (`posters`)** dan data acara baru tersimpan ke tabel **`events`** di Supabase dengan status `Menunggu`.
     2. Keluar dan masuk sebagai **Admin (PKA)** → tinjau pengajuan baru pada **Antrean Persetujuan Acara**, klik **Setujui** (atau **Tolak** dengan alasan wajib yang tervalidasi), lalu cek pencatatan otomatisnya pada **Jejak Audit Sistem**.
   - **Simulasi Scan QR Check-in (`Scan QR Check-in`):**
     - Klik tombol **Simulasi Scan Valid (Pinkan)** (`#UNTAG-2026-0902`) untuk mencatat kehadiran pertama kali, atau klik **Simulasi Scan Ganda** (`#UNTAG-2026-0891`) untuk menguji penolakan tiket yang sudah pernah dipindai.

---

## Arsitektur Backend, Database & Keamanan (Supabase)

1. **Layanan & Region Database:**
   - Menggunakan **Supabase (PostgreSQL)** pada region **Asia-Pacific / Southeast Asia (Singapore — `ap-southeast-1`)** agar latensi akses dari Indonesia cepat dan stabil tanpa *cold start* per permintaan.
   - Dipanggil menggunakan `fetch()` langsung ke **REST API Supabase** (tanpa ketergantungan SDK besar) guna menjaga ukuran *bundle* JavaScript dan skor performa Lighthouse tetap optimal.

2. **Struktur Tabel & Storage:**
   - **`public.events`:** Menyimpan daftar seluruh kegiatan (35 kolom + kolom `posterUrl` untuk tautan gambar poster).
   - **`public.registrations`:** Menyimpan data pendaftaran peserta (`id`, `ticketCode`, `eventId`, `eventTitle`, `participant`, `createdAt`).
   - **Storage Bucket `posters`:** Bucket publik khusus gambar poster kegiatan dengan pembatasan tipe file (`image/jpeg`, `image/png`, `image/webp`) dan batas ukuran maksimal **2 MB**.

3. **Keamanan Data (Row Level Security & `.env`):**
   - **Row Level Security (RLS)** diaktifkan pada tabel `events` dan `registrations`, disertai pembatasan hak akses `GRANT`:
     - `events`: `SELECT`, `INSERT`, dan `UPDATE` terbatas untuk peran `anon` (tanpa hak `DELETE` publik).
     - `registrations`: `SELECT` dan `INSERT` untuk peran `anon` (tanpa `UPDATE`/`DELETE` publik).
     - Bucket `posters`: pembatasan unggah hanya ke `bucket_id = 'posters'`, tipe MIME gambar, dan maksimal 2 MB.
   - Kredensial frontend hanya menggunakan **Project URL** (`VITE_SUPABASE_URL`) dan **Publishable / Anon Key** (`VITE_SUPABASE_ANON_KEY`) — **bukan** Secret/Service Role key.
   - File `.env` dan `.env.local` dikecualikan lewat `.gitignore`, sedangkan variabel produksi disimpan di **Vercel → Settings → Environment Variables**.

4. **Keandalan (*Graceful Fallback* & Cache):**
   - Layanan `src/services/eventService.js` tetap mempertahankan cache `localStorage` (`untag_event_hub_v8_*`) dan *fallback* otomatis ke `public/data/events.json` apabila variabel `.env` belum tersedia atau koneksi internet terganggu.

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

### 4. Temuan & GitHub Issues (Modul 9)
| Issue | Temuan | Keparahan | Berkas Diubah |
| :-- | :-- | :-- | :-- |
| [#6](https://github.com/seraphicbreeze/kelompok9-modul6/issues/6) | Kartu ilustrasi statis di hero Beranda menyerupai widget interaktif dan memicu *dead clicks* (25% dari 12 sesi); teks "Sisa 20 Kursi" tidak sinkron dengan status kegiatan. | Minor | `BerandaPage.jsx`, `global.css` |
| [#7](https://github.com/seraphicbreeze/kelompok9-modul6/issues/7) | Pilihan filter katalog reset saat *refresh* atau kembali dari halaman detail; tab kategori belum sinkron dengan kotak centang panel kiri. | Minor | `eventService.js`, `App.jsx`, `KatalogPage.jsx` |
| [#8](https://github.com/seraphicbreeze/kelompok9-modul6/issues/8) | Pencarian aktif tersembunyi di mobile dan tidak ada tombol hapus cepat (×), sehingga daftar tampak "kehilangan" acara. | Minor | `Navbar.jsx`, `KatalogPage.jsx`, `global.css` |

### 5. Sprint Perbaikan Kode (Before vs After)
- **Issue #6:** Kartu ilustrasi statis di sisi kanan hero dihapus dan tata letak hero disederhanakan menjadi satu kolom agar lebih minimalis dan tidak mengecoh pengguna.
- **Issue #7:** Status filter (kategori, bulan, status SKPI, kuota) disimpan pada URL *query parameters* sehingga tetap bertahan saat *refresh* maupun kembali dari halaman detail.
- **Issue #8:** Kata kunci pencarian aktif ditampilkan sebagai *chip* beserta jumlah hasil di tampilan mobile, dilengkapi tombol hapus cepat (×).

Seluruh perbaikan Modul 9 dikerjakan pada branch `fix/usability-iteration`, digabungkan ke `main` lewat Pull Request #9, lalu diverifikasi setelah deploy ulang di Vercel.

---

## Arsitektur Data Dinamis, Form & UX States (Modul 8)

1. **Sumber Data & Persistensi (`src/services/eventService.js`):** Menggunakan REST API Supabase sebagai sumber utama dengan *fallback* ke `public/data/events.json` dan `localStorage` (`untag_event_hub_v8_*`), serta opsi reset melalui tombol **Reset Data Simulasi** di halaman **Profil**.
2. **Validasi & Sanitasi:** Seluruh formulir menerapkan `.trim()`, validasi format NBI 10 digit, email, tautan URL (`http://`/`https://`), validasi file poster (JPG/PNG/WebP, maks. 2 MB), dan status tombol **`Mengirim...`** untuk mencegah *double submit*.
3. **Kelengkapan UX States:** `EventCardSkeleton.jsx` (Loading State), Empty State katalog dengan tombol **Reset Filter**, Error State dengan penanganan `try/catch` + tombol **Coba Lagi**, serta `ToastContainer.jsx`.

---

## Alur Git Branch, Pull Request & Deployment

1. **Kerja pada Branch Fitur (`feat/database`):**
   ```bash
   git checkout -b feat/database
   git add .
   git commit -m "feat: integrate supabase events, registrations, and poster upload"
   git push -u origin feat/database
