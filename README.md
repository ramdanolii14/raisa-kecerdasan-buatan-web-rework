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

## Menggunakan Raisa

1. Jawab empat pertanyaan asesmen. Pada mode aturan, pohon keputusan memeriksa instalasi paket, penyuntingan konfigurasi, pengujian dari klien, lalu pengenalan Apache. Jawaban pertama yang belum benar menentukan fokus belajar.
2. Jika salah satu dari tiga prasyarat belum terpenuhi, buka penguatan konsep. Jika hanya pertanyaan Apache belum benar, lanjut ke praktik. Jika semuanya benar, coba tantangan multi-domain.
3. Gunakan **Progres** untuk meninjau nilai. Tunggu status **Tersimpan** sebelum menutup halaman. Setelah masuk di perangkat lain, buka evaluasi untuk melanjutkan draf.
4. Pengajar dapat mengubah modul, bank soal, bobot, penalti, ambang nilai, dan tujuan rekomendasi melalui **Pengaturan**. Mode demo memakai data sintetis. Lihat [format dan konversi model](docs/MODEL.md) untuk model impor.
5. Bagikan berkas kelas melalui **Pengaturan > Data & tema**. Berkas kelas memuat kunci dan konfigurasi, tanpa riwayat. Siswa mengimpor salinan paket itu di akun masing-masing. Perubahan berikutnya perlu dibagikan ulang.
6. Untuk pindah dari aplikasi lama, ekspor cadangan JSON lalu pilih **Pulihkan data** di web. Ekspor dulu cadangan akun saat ini karena impor mengganti isinya.

Raisa dirancang untuk latihan mandiri. Pemilik akun dapat menyunting kelas dan melihat kunci. Nilai ini tidak cocok untuk ujian terawasi. Pengajar tidak memiliki akses langsung ke akun siswa.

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
