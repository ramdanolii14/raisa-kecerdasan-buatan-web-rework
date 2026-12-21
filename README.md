# Raisa Web

Aplikasi belajar Web Server kelas XI dengan Next.js App Router, TypeScript, dan PostgreSQL. Versi web ini mengadaptasi [Raisa 1.0.1](https://github.com/ramdanolii14/Kecerdasan-Buatan-Rework/tree/v1.0.1). Setiap akun memiliki materi, pengaturan, jawaban sementara, dan riwayat sendiri.

## Menjalankan aplikasi

Gunakan Node.js 24, npm, dan PostgreSQL. Jika sudah memiliki basis data untuk Raisa, langsung lanjut ke pengaturan koneksi.

### PostgreSQL lokal di Ubuntu atau Debian

```sh
sudo apt update
sudo apt install postgresql postgresql-client
sudo systemctl enable --now postgresql
sudo -u postgres createuser --pwprompt raisa
sudo -u postgres createdb --owner=raisa raisa
```

Buat pengguna dan basis data sekali saja. Simpan kata sandi yang diminta oleh createuser.

### Pengaturan koneksi

Salin `.env.example` ke `.env.local` dengan `cp -n .env.example .env.local`. Isi `DATABASE_URL` dengan alamat PostgreSQL yang dipakai. Untuk instalasi lokal, ganti `PASSWORD` dengan kata sandi pengguna raisa. Gunakan pengodean URL untuk karakter khusus.

```env
DATABASE_URL=postgresql://raisa:PASSWORD@127.0.0.1:5432/raisa
```

Dari direktori proyek jalankan perintah berikut.

```sh
npm ci
npm run db:init
npm run dev
```

Perintah db:init membuat tabel dan indeks yang belum ada. Buka [localhost:3000](http://localhost:3000), pilih **Buat akun baru**, lalu mulai asesmen.

## Panel guru dan murid

Sesudah memperbarui proyek, jalankan `npm run db:init` untuk menambahkan kolom peran, kode kelas, dan tabel hasil. Akun lama tetap menjadi pemilik kelas dengan peran guru. Akun baru memilih peran saat mendaftar. Setiap guru hanya mengelola kelasnya sendiri.

1. Guru membuka **Pengaturan > Bank soal**, memilih modul dan mengedit soal. Isi judul submateri serta bacaan yang ditampilkan ketika jawaban belum tepat.
2. Urutkan soal dari prasyarat paling dasar. Lihat urutan di **Pohon keputusan**. Atur tujuan penguatan, praktik dan tantangan untuk asesmen awal.
3. Tunggu status **Tersimpan**, buka **Kode kelas**, lalu bagikan kode ke murid. Gunakan **Pratinjau panel murid** untuk mencoba kelas sendiri.
4. Murid mendaftar sebagai **Murid** dan membuka `/murid`. Tempel kode guru dan pilih **Gabung kelas**. Tanpa kode tersedia materi bawaan. Satu kelas aktif tiap akun. Gabung lagi dengan kode lama untuk membuka riwayat kelas tersebut.
5. Pilih modul, baca materi dan kerjakan soal. Server menghitung nilai dan memeriksa jawaban menurut urutan bank soal meskipun penyajian diacak. Jawaban benar penuh melanjutkan pemeriksaan. Kesalahan pertama atau nilai parsial memilih bacaan terkait. Bila semua benar, murid beralih ke modul berikutnya atau pengayaan di modul terakhir.
6. Untuk menguji seluruh prasyarat, gunakan batas soal 0. Jika sebagian soal tidak diujikan, jawaban benar pada sampel belum berarti modul selesai. Riwayat menampilkan 50 hasil terbaru. Jawaban murid disimpan sebagai hasil setelah dikirim. Jika isi kelas berubah selama pengerjaan, buka kembali soal.

Nilai dan riwayat disimpan per murid. Paket JSON dan cadangan hanya untuk pengelola karena dapat memuat kunci. Aplikasi menggunakan aturan pohon keputusan saja. Pengaturan prediksi dalam cadangan lama diabaikan.

## Penyimpanan dan operasi

Server Actions memvalidasi sesi dan isi cadangan sebelum memperbarui PostgreSQL. Setiap akun memiliki satu dokumen JSONB dengan batas 4.000.000 byte. Nomor revisi mencegah tab lama menimpa data baru. Jika penyimpanan gagal, ekspor cadangan dari tab tersebut sebelum memuat ulang. Sesi berlaku 14 hari. Simpan kata sandi dengan baik karena belum tersedia pemulihan lewat email.

Untuk produksi, siapkan PostgreSQL persisten dengan kredensial khusus, aktifkan HTTPS dan APP_HTTPS=true, lalu jalankan npm run db:init, npm run build dan npm start. Jalankan server dari direktori proyek agar assets/icons.svg tersedia. Batasi pendaftaran pada jaringan kelas jika diperlukan dan jadwalkan pencadangan PostgreSQL.

## Pengujian

```sh
npm test
npm run check
npm run build
npm start
```

Di terminal kedua, gunakan basis data pengujian pada server yang sedang berjalan. Pengujian browser membuat akun baru.

```sh
npx playwright install --with-deps chromium webkit
npm run test:ui
```

[GitHub Actions](https://github.com/ramdanolii14/raisa-kecerdasan-buatan-web-rework/actions) menjalankan pengujian pada PostgreSQL sementara. Artefak hasil-uji memuat tangkapan layar dan daftar versi dependensi yang terpasang.

Ikon mengikuti [lisensi Lucide](assets/LICENSE-Lucide.txt).
