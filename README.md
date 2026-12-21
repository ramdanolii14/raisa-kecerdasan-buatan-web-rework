# SIMA

SIMA (Sistem Informasi Materi Adaptif) adalah aplikasi belajar Web Server kelas XI dengan Next.js App Router, TypeScript, Python, dan PostgreSQL. Versi web ini mengadaptasi [versi desktop 1.0.1](https://github.com/ramdanolii14/Kecerdasan-Buatan-Rework/tree/v1.0.1). Guru mengatur materi dan melihat laporan kelas. Murid mengerjakan evaluasi dan membaca rekomendasi submateri.

## Menjalankan aplikasi

Gunakan Node.js 24, npm, Python 3.12 dan PostgreSQL. Jika sudah memiliki basis data untuk SIMA, langsung lanjut ke pengaturan koneksi.

### Mesin perhitungan Python

Gunakan Python 3.12 dengan lingkungan virtual di direktori proyek. Pada Debian atau Ubuntu pasang paket `python3-venv` jika pembuatan lingkungan virtual gagal. Aktifkan lingkungan ini lagi setiap membuka terminal baru.

```sh
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
```

Setelah `npm ci`, perintah `npm run train` melatih model secara lokal. Perintah `npm test`, `npm run dev` dan `npm run build` otomatis melatihnya sebelum mulai. Untuk produksi sertakan direktori engine beserta hasil pelatihan saat build, lalu gunakan interpreter dan versi paket yang sama saat menjalankan `npm start`. Jika diperlukan, arahkan `SIMA_PYTHON` di `.env.local` ke jalur absolut `.venv/bin/python`. Hosting harus mendukung proses anak. Jangan memuat berkas joblib dari unggahan atau sumber lain.

[lib/engine.ts](lib/engine.ts) menjalankan satu proses Python per operasi melalui `execFile`. Data JSON dikirim melalui stdin dan hasil dibaca dari stdout dalam UTF-8. Batas waktu 30 detik dan batas keluaran 32 MiB. Python tidak membuka koneksi basis data. Next.js memeriksa identitas, kelas dan versi konfigurasi, kemudian menyimpan laporan setelah Python berhasil. Jika proses gagal saat penilaian, percobaan tetap terbuka. Periksa interpreter sebelum mengirim ulang jawaban.

| Fungsi dalam engine/sima.py | Tanggung jawab |
| --- | --- |
| `prepare` | Memilih sampel dan mengacak soal serta opsi sesuai pengaturan |
| `credit_for`, `grade` | Memeriksa jawaban, menghitung kredit, bobot, penalti, nilai dan ketuntasan |
| `decide`, `feedback` | Menelusuri bank soal sesuai prioritas guru dan memilih pesan pada tiap langkah |
| `recommend` | Menentukan modul dan bacaan lanjutan |
| `evaluate` | Menyusun laporan tanpa menyertakan kunci mentah |
| `verify` | Menghitung ulang nilai riwayat cadangan lama pada server sebelum dipulihkan atau disimpan |
| `progress`, `participation` | Menghitung progres modul aktif dan jumlah murid yang sudah atau belum mengirim evaluasi |

Laporan baru menyimpan `engine=python-v2`, `points`, `max`, `passed` dan `passMark` di JSON laporan. Panel guru dan murid memakai batas tuntas saat pengiriman. Perubahan pengaturan berikutnya tidak mengubah nilai lama. Laporan lama tetap dapat dibuka dan tidak dihitung ulang secara massal.

### Prediksi kemampuan dan percobaan

[engine/model_ai.py](engine/model_ai.py) melatih `DecisionTreeClassifier(random_state=42)` menggunakan pandas. Data simulasi memuat 23 nilai kuis, yaitu kelipatan lima dari 0 sampai 100 ditambah 59,99 dan 79,99. Tiap nilai dipasangkan dengan jumlah jawaban benar penuh dari 0 sampai 200. Kombinasi sintetis ini mencakup pasangan yang tidak mungkin muncul pada kuis biasa. Tujuannya untuk memastikan bahwa jumlah soal atau bobot berbeda tidak menggeser batas kategori. Scikit-learn menempatkan pemisah di tengah dua nilai latih. Dua nilai tambahan menjaga kategori pada presisi maksimal dua desimal.

`joblib.dump` menyimpan model di `engine/model_sima.pkl`. Setiap pengiriman memanggil `predict` dengan kolom `nilai_kuis` dan `jawaban_benar`. Label latih hanya bergantung pada nilai. Karena itu pohon dapat mengabaikan jumlah jawaban benar. Kategori ini merangkum hasil satu kuis. Data simulasi tidak membuktikan akurasi prediksi kemampuan murid di dunia nyata.

| Nilai akhir | Prediksi | Tindakan |
| --- | --- | --- |
| Di bawah 60 | Rendah | Belajar ulang |
| Mulai 60 sampai di bawah 80 | Sedang | Belajar ulang |
| Mulai 80 | Tinggi | Kuis selesai, tawarkan modul berikutnya jika ada |

Nilai 80 dengan batas tuntas guru 85 menghasilkan `passed=false` dan `canContinue=true`. Batas guru mengukur target akademik. Prediksi mengatur kesempatan kuis. Daftar bacaan tetap terbuka. Pohon submateri menentukan bagian yang perlu ditinjau berdasarkan soal, sehingga murid kategori Tinggi juga dapat menerima saran perbaikan.

1. [latestQuiz](lib/attempts.ts) mengambil laporan aktif terbaru dengan prediksi untuk murid, kelas dan modul yang sama. Laporan lama tanpa prediksi tidak menghabiskan kesempatan.
2. `quiz_status` mengizinkan percobaan pertama. Hanya pengiriman yang berhasil disimpan menambah nomor percobaan. Draf yang dibuka ulang tidak dihitung.
3. Setelah hasil Rendah atau Sedang pada percobaan pertama atau kedua, buka kembali bacaan dan tekan **Saya sudah belajar ulang**. Kolom `reviewed_at` mencatat konfirmasi mandiri ini. Konfirmasi tidak mengukur durasi membaca.
4. Kategori Tinggi menutup kuis modul tersebut. Setelah tiga hasil di bawah Tinggi kuis juga ditutup. Reset progres yang sudah tersedia mengarsipkan semua hasil kelas dan memulai kembali hitungan. Guru tetap melihat laporan sebelumnya.
5. Saat membuka dan menyimpan soal, server memeriksa status di dalam transaksi dengan kunci baris akun murid. Pengiriman ganda tidak dihitung dua kali. Laporan menyimpan status pada saat pengiriman.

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

### Instalasi baru dan pembaruan

Pada instalasi baru, buka terminal kedua di direktori proyek dan buat guru lewat perintah berikut. Ganti `ramdan` dengan nama pengguna pilihan.

```sh
node scripts/teacher.mjs ramdan
```

Perintah ini menghasilkan kata sandi acak dan menampilkannya sekali di terminal. Simpan secara pribadi. Untuk pengujian otomatis, skrip menerima variabel lingkungan `RAISA_PASSWORD` sepanjang 10 hingga 128 karakter. Skrip menolak nama yang sudah digunakan. Tidak tersedia pendaftaran guru di browser.

Jika sudah menggunakan versi sebelumnya, jalankan langkah berikut setelah mencadangkan basis data dan menghentikan server pengembangan.

```sh
git pull origin main
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
npm ci
npm run db:init
npm run dev
```

Gunakan akun guru yang sudah ada. `db:init` membaca `schema.sql` di dalam transaksi. Skrip membuat tabel, kolom dan indeks yang belum ada. Perintah ini tidak menghapus akun, tidak menghapus hasil, dan tidak membuat role PostgreSQL. Jika sudah memiliki server PostgreSQL, periksa koneksi sebelum membuat role baru.

```sh
psql -h 127.0.0.1 -U raisa -d raisa -c 'SELECT current_user, current_database()'
```

Buka [SIMA lokal](http://localhost:3000). Pada server produksi, gunakan kredensial khusus, HTTPS, `APP_HTTPS=true`, pencadangan PostgreSQL, `npm run build` dan `npm start`. Aplikasi perlu akses baca ke `assets/icons.svg` dari direktori kerja. Simpan konfigurasi rahasia di luar Git.

## Peran, akun dan kelas

| Tindakan | Guru | Murid |
| --- | --- | --- |
| Masuk | Halaman utama dengan daftar murid | Halaman penggantian kata sandi awal atau `/murid` |
| Membuat akun | Satu murid per formulir | Tidak tersedia |
| Mengubah materi, soal, bobot dan tujuan | Kelas sendiri | Tidak tersedia |
| Mengirim evaluasi | Tidak tersedia | Modul dalam kelas aktif |
| Melihat hasil | Murid kelas sendiri | Hasil pribadi |
| Melihat kunci | Editor soal | Pembahasan sesuai kebijakan sesudah mengirim |

1. Guru masuk ke **Murid**, mengisi nama lengkap dan nama pengguna, lalu memilih **Buat akun murid**. Nama pengguna dinormalisasi ke huruf kecil dan harus unik di seluruh aplikasi. Panjangnya 3 hingga 40 karakter dari huruf Latin, angka, titik, garis bawah dan tanda hubung.
2. Server membuat kata sandi awal dengan pola `SIMA-<12 karakter acak>`. Akhiran berasal dari sembilan byte acak dalam format base64url. Setiap akun menerima nilai berbeda. Salin sebelum meninggalkan halaman dan berikan hanya kepada murid terkait.
3. PostgreSQL menyimpan hash scrypt dan salt. Kolom `temporary` menandai kewajiban mengganti kata sandi. Kata sandi baru harus sama pada kedua kolom, sepanjang 10 hingga 128 karakter dan tidak diawali `SIMA-`.
4. Guru dapat membuka nama murid, memilih **Atur ulang akses**, lalu membuat kata sandi baru. Sesi lama dicabut. Riwayat belajar tetap ada.
5. Kode kelas lama tidak ditampilkan di dasbor guru. Kolom `room_code` menggunakan huruf K dan ID akun guru dengan minimal empat digit. ID 7 menghasilkan `K0007`. ID 12345 menghasilkan `K12345`. Kode ini pengenal publik. Pemeriksaan izin selalu memakai sesi dan relasi akun.
6. Akun baru langsung memiliki `teacher_id`. Murid lama tanpa guru masih bisa memasukkan kode sekali. Setelah terhubung, server menolak permintaan ganti kelas melalui formulir itu. Kolom UUID lama, bila ada, tidak dipakai lagi.
7. Halaman login tidak meminta pilihan peran. `authenticate` memeriksa kredensial, lalu `session` membaca peran yang tersimpan. Guru yang mengakses `/murid` diarahkan kembali ke panel guru. Murid yang mencoba `/?view=settings` atau `/?view=results` tetap diarahkan ke panel murid. Pemeriksaan yang sama diterapkan pada operasi server.

## Pengaturan > Pohon keputusan

Menu ini berada di **Pengaturan** pada panel guru. Nama komponen di kode adalah `treePanel` dalam [src/studio.ts](src/studio.ts). Menu ini memperlihatkan prioritas pemeriksaan submateri dan menyimpan tiga tujuan untuk asesmen awal. Urutan soal adalah struktur pohonnya. Guru tidak perlu menyusun objek pohon dengan tangan.

### Istilah yang dibedakan dalam kode

| Istilah | Representasi | Makna |
| --- | --- | --- |
| Modul | `Lesson` | Satu unit materi, bacaan dan kumpulan soal |
| Submateri | `Question.topic` | Kompetensi yang diuji oleh satu soal |
| Simpul | Satu soal pada urutan bank | Pertanyaan keputusan apakah kredit soal sama dengan 1 |
| Cabang benar | Lanjut ke soal berikutnya | Prasyarat saat ini sudah dipenuhi |
| Cabang belum benar | Berhenti pada soal ini | Pilih fokus dan bacaan untuk ditinjau |
| Jalur | `decision.details` | Teks berurutan, dipisahkan karakter baris baru |
| Kategori | `decision.label.target` | Salah satu dari `remedial`, `practice`, `advanced` |
| Fokus | `decision.focus` | Submateri pertama yang perlu dipelajari atau belum diuji |
| Bacaan | `decision.reading` | Teks untuk membantu murid memahami fokus |
| Tujuan | `suggestion.moduleId` | ID modul yang dapat dibuka murid |
| Nilai | `result.score` | Persentase poin dari seluruh soal yang disajikan |

Pohon rekomendasi submateri ini terpisah dari klasifikasi kemampuan dan deterministik untuk bank soal, pilihan soal dan kredit yang sama. Cabang benar menuju simpul berikutnya, cabang salah menuju hasil. Keputusan tidak memakai data latih, probabilitas, riwayat nilai, peringkat kelas, atau parameter model impor.

### Langkah konfigurasi guru

1. Buka **Pengaturan > Materi**. Periksa urutan modul. Untuk modul biasa, urutan ini menentukan tujuan ketika semua soal benar. Setiap modul memiliki ID tetap walaupun judulnya berubah.
2. Buka **Bank soal**. Pilih modul. Tambahkan atau sunting pertanyaan, kunci, bobot dan pembahasan.
3. Isi **Judul submateri** dengan kompetensi spesifik, misalnya `Membaca status Apache`. Gunakan maksimal 140 karakter. Dua soal dengan judul sama tetap diperiksa sebagai dua simpul berbeda karena ID soal menjadi kunci.
4. Tentukan kunci lalu tulis **Deskripsi jika jawaban benar** dan **Deskripsi jika jawaban salah**. Isi **Bacaan jika jawaban belum tepat** dengan penjelasan atau latihan singkat, maksimal 5.000 karakter. Bidang ini menentukan teks rekomendasi. Bidang opsional **Pembahasan tambahan** menjelaskan jawaban saat ulasan soal diaktifkan. Keduanya dapat berbeda.
5. Pindahkan prasyarat paling mendasar ke atas menggunakan **Naikkan soal** dan **Turunkan soal**. Urutan di layar guru tetap dipakai meskipun urutan tampil di perangkat murid diacak.
6. Buka **Penilaian**. Gunakan batas soal 0 bila setiap simpul harus diuji. Pengaturan batas tuntas memengaruhi status nilai. Pengaturan kredit parsial dapat memengaruhi apakah jawaban memperoleh kredit penuh.
7. Buka **Pohon keputusan**, pilih modul dan nomor soal, dan cocokkan daftar berurutan dengan prioritas yang direncanakan. Untuk mengubah isi simpul, kembali ke **Bank soal**.
8. Pilih tujuan **Penguatan**, **Praktik**, dan **Tantangan**, lalu klik **Simpan tujuan**. Tunggu status **Tersimpan**. Jika kelas dibuka pada dua tab, perubahan dengan revisi lama ditolak agar salinan lama tidak menimpa perubahan baru.
9. Uji dengan akun murid terpisah. Guru tidak dapat mengerjakan soal menggunakan sesi guru. Setelah murid mengirim, buka **Hasil Belajar** dan perluas salah satu evaluasi.

### Menulis deskripsi untuk setiap cabang

Buka **Pengaturan > Bank soal > Tambah soal** atau **Edit soal**. Pilih jenis soal, isi pertanyaan, lalu tetapkan kunci. Editor meminta dua deskripsi untuk setiap soal yang dibuat atau disimpan ulang. Contoh untuk soal tentang penyunting berkas konfigurasi di Debian berikut dapat disesuaikan dengan kelas.

| Isian guru | Contoh |
| --- | --- |
| Judul submateri | Menyunting konfigurasi |
| Pertanyaan | Penyunting teks apa yang digunakan di Jobsheet 1 untuk membuka berkas konfigurasi? |
| Kunci teks | nano |
| Deskripsi jika jawaban benar | Kamu sudah mengenali alat untuk menyunting berkas. Selanjutnya periksa cara menguji server dari klien. |
| Deskripsi jika jawaban salah | Bedakan perintah untuk memasang paket dan program untuk menyunting berkas. Tinjau kembali langkah membuka daftar sumber paket. |
| Bacaan jika jawaban belum tepat | Buka bagian Memasang paket dan menyunting berkas. Identifikasi nama program dan jalur berkas pada contoh perintah. |
| Pembahasan tambahan | Pada perintah nano /etc/apt/sources.list, nano adalah penyunting dan bagian berikutnya adalah berkas yang dibuka. |

Setelah menyimpan, buka **Pengaturan > Pohon keputusan**, lalu pilih modul dan nomor soal. Periksa kedua pesan dan urutan prasyarat. Gunakan pesan pendek yang memberi petunjuk spesifik. Jangan menulis kunci dalam deskripsi cabang jika kunci ingin dirahasiakan. Pesan pada jalur tetap terlihat ketika ulasan soal dimatikan.

**Kontrak data.** `Question.correctFeedback` dan `Question.wrongFeedback` adalah dua string berpasangan. Masing-masing maksimal 1.500 karakter setelah editor membuang spasi di awal dan akhir. `checkQuestion` menolak pasangan yang hanya berisi satu nilai, teks kosong, atau teks terlalu panjang. Soal lama tanpa kedua properti tetap dapat digunakan. Editor mengisi pesan standar yang dapat diganti guru. Kolom `explanation` dapat dikosongkan bila kedua deskripsi tersedia.

**Pemilihan cabang.** Server memanggil `grade` lebih dahulu. Fungsi `feedback(q, credit)` memilih `correctFeedback` jika kredit tepat 1 dan `wrongFeedback` jika kredit di bawah 1. Skor parsial tetap dihitung dalam nilai dan ditandai sebagai sebagian benar. Teks guru tidak diparsing sebagai aturan. Mengganti deskripsi saja tidak mengubah kunci, nilai, urutan atau tujuan modul.

**Penyimpanan.** Setiap simpul yang dilewati disimpan dalam `report.decision.steps` dengan `id`, `topic`, `credit` dan `feedback` terpilih. Komponen [DecisionPath](app/decision-path.tsx) merender data yang sama bagi guru dan murid. Untuk laporan lama tanpa langkah terstruktur, komponen menampilkan `decision.details`. Mengubah isi pesan tidak mengubah hasil terdahulu.

**Jalur dan ulasan.** Jika soal pertama benar dan soal kedua salah, jalur menampilkan pesan benar soal pertama lalu pesan salah soal kedua. Soal ketiga dan seterusnya tetap dinilai. Saat `policy.review` aktif, setiap elemen `report.review` juga memuat pesan sesuai jawaban, termasuk soal sesudah titik berhenti. Saat opsi itu mati, daftar ulasan kosong. Pesan cabang yang tidak dipilih tidak disertakan dalam hasil murid.

### Bentuk konfigurasi dan lokasi data

`workspaces.data` berupa JSONB. Di dalamnya, `config.course.lessons` menyimpan modul, `config.policy` menyimpan kebijakan nilai dan `config.setup.routes` menyimpan tujuan. Berikut potongan konfigurasi bawaan.

```json
{
  "mode": "rules",
  "custom": null,
  "routes": {
    "remedial": "konsep-web",
    "practice": "praktik-apache",
    "advanced": "multi-domain"
  }
}
```

`rulesOnly` mempertahankan pemetaan tujuan dan mengabaikan pengaturan prediksi lama. `readForm` membaca nilai elemen select sebagai ID modul. `checkConfig` memeriksa bahwa ID tujuan ditemukan dan tujuan praktik memiliki soal. Untuk menghapus modul yang masih menjadi tujuan, alihkan pemetaan dahulu. String kosong berarti navigasi relatif. Mengganti judul modul tidak memutus pemetaan selama ID tetap sama.

### Dari klik murid sampai hasil tersimpan

| Tahap | Fungsi dan berkas | Perubahan data |
| --- | --- | --- |
| 1 | [classroom](lib/classroom.ts) | Periksa sesi murid, baca `teacher_id`, muat konfigurasi guru dan hitung sidik konfigurasi |
| 2 | [begin](app/murid/actions.ts) | Cocokkan pemilik kelas dan ID modul. Tolak modul tanpa soal |
| 3 | [prepare](engine/sima.py) | Salin soal, acak bila aktif, potong sesuai batas jumlah, lalu acak opsi bila diminta |
| 4 | [begin](app/murid/actions.ts) | Simpan pertanyaan dan sidik konfigurasi dalam percobaan terbuka. Memulai ulang modul mengganti percobaan yang belum dikirim |
| 5 | [Halaman murid](app/murid/page.tsx) | Server merender pertanyaan. Nama masukan memakai pola `q-<id>`. Browser mengirim ID sesi dan jawaban |
| 6 | [finish](app/murid/actions.ts) | Periksa ID percobaan, murid, pemilik, status terbuka dan sidik konfigurasi. Validasi setiap jawaban |
| 7 | [evaluate](engine/sima.py) | Panggil `grade`, kemudian `decide`, lalu `recommend` |
| 8 | [finish](app/murid/actions.ts) | Bentuk laporan, isi waktu pengiriman, kosongkan salinan pertanyaan, tutup percobaan |
| 9 | [Hasil murid](app/murid/page.tsx) | Tampilkan skor, jalur, fokus, alasan, tautan materi dan ulasan bila diaktifkan |
| 10 | [Hasil guru](app/teacher.tsx) | Kelompokkan laporan menurut akun murid dan tampilkan evaluasi terbaru dahulu per murid |

Kunci dan kredit dihitung di server. Mengubah nilai HTML atau mengirim angka skor dari browser tidak mengubah hasil `grade`. Jika guru mengubah konfigurasi setelah murid mulai, sidik konfigurasi berbeda. Murid harus membuka kembali evaluasi. Jawaban yang belum dikirim belum menjadi hasil belajar.

### Menghitung kredit dan nilai

Untuk setiap baris soal, [credit_for](engine/sima.py) memeriksa bentuk jawaban sebelum menghitung kredit.

| Jenis | Syarat kredit penuh |
| --- | --- |
| Pilihan tunggal | Tepat satu opsi sesuai kunci |
| Pilihan jamak | Semua kunci dipilih dan tidak ada pilihan keliru |
| Teks | Cocok dengan salah satu kunci setelah normalisasi. Mode persis mempertahankan kapitalisasi dan spasi internal |
| Angka | Sama dengan kunci atau berada dalam toleransi absolut. Pemisah desimal dapat berupa titik atau koma |

Pada pilihan jamak dengan nilai parsial, kredit adalah nilai terbesar antara 0 dan `(jumlah pilihan benar - jumlah pilihan salah) / jumlah kunci`. Tanpa nilai parsial, hanya jawaban penuh yang memperoleh 1. Bobot efektif adalah 1 bila semua soal setara, atau bobot masing-masing pada mode berbobot.

```text
poin = bobot × kredit                         jika kredit positif
poin = bobot × (-penalti / 100)               jika kredit nol
nilai = pembulatan(maks(0, jumlah poin / jumlah bobot × 100))
tuntas = nilai >= batas tuntas
```

Python memakai `fractions.Fraction` untuk angka desimal, toleransi, kredit, bobot, dan penalti. Pembulatan dilakukan satu kali pada skor akhir. Jika tepat di tengah, nilai dibulatkan ke atas. Misalnya 62,5 menjadi 63 pada nol angka desimal. Cadangan yang memakai aritmetika lama dapat ditolak bila nilai akhirnya berbeda setelah dihitung ulang. Simpan salinan asli untuk pemeriksaan.

Penalti diterapkan sebelum pembulatan. `correct` menghitung soal dengan kredit tepat 1. Pohon menguji kredit per soal sebelum pembulatan. Kredit 0,5 masih menghentikan jalur meskipun skor akhir melampaui batas tuntas. Kolom lama `low` dan `high` dipertahankan demi kompatibilitas cadangan. Keduanya tidak menentukan cabang.

### Urutan keputusan secara rinci

[decide](engine/sima.py) membuat peta dari ID soal ke kredit berdasarkan hasil penilaian. Setelah itu fungsi mengunjungi `lesson.questions` sesuai urutan bank guru. Setiap ID yang tidak ada di peta dilewati. Untuk soal yang disajikan, fungsi menambahkan satu baris ke jalur. Saat menemukan kredit kurang dari 1, fungsi menyimpan soal itu sebagai `missed` dan menghentikan penelusuran. Seluruh jawaban tetap masuk perhitungan skor.

```mermaid
flowchart TD
  A[Periksa soal berikut dalam bank] --> B{Soal diujikan?}
  B -->|Tidak| F{Masih ada soal?}
  B -->|Ya| C{Kredit penuh?}
  C -->|Ya| F
  C -->|Tidak| D{Diagnostik d4 dan d1 d2 d3 benar?}
  D -->|Ya| P[Praktik Apache]
  D -->|Tidak| R[Penguatan submateri]
  F -->|Ya| A
  F -->|Tidak| G{Semua soal bank diujikan?}
  G -->|Ya| H[Tantangan atau modul berikut]
  G -->|Tidak| I[Tinjau submateri yang belum diuji]
```

| Kondisi | Kategori | Fokus dan tujuan |
| --- | --- | --- |
| Kesalahan pertama pada `d4` di `diagnostik` dan kredit `d1`, `d2`, `d3` masing-masing 1 | `practice` | Fokus d4. Gunakan tujuan praktik |
| Kesalahan pertama lainnya di diagnostik | `remedial` | Fokus soal tersebut. Gunakan tujuan penguatan |
| Ada kesalahan di modul biasa | `remedial` | Tinjau submateri pertama yang belum benar di modul yang sama |
| Semua soal yang tampil benar, ada soal bank yang tidak tampil | `practice`, `incomplete=true` | Fokus soal pertama yang belum diuji. Tetap pada modul saat ini |
| Seluruh soal bank benar di diagnostik | `advanced` | Gunakan tujuan tantangan |
| Seluruh soal bank benar di modul biasa | `advanced` | Buka modul sesudahnya. Jika sudah terakhir, ulangi praktik dengan skenario lain |

Aturan khusus d4 memeriksa ID, termasuk tiga kredit yang diperlukan. Bila d1, d2 atau d3 tidak diujikan, syarat praktik khusus tidak terpenuhi. Mengubah isi d4 tanpa mengganti ID tetap memicu aturan yang sama. Jika membuat asesmen lain, gunakan modul baru agar semantik khusus ini tidak ikut terpakai. Untuk mengubah syarat praktik, sunting `decide` dan sesuaikan pengujian tabel keputusan.

`subtopic(q)` memakai judul guru, lalu judul bawaan berdasarkan ID, lalu teks pertanyaan. `readingFor(q)` memilih bacaan guru. Untuk soal lama tanpa judul khusus, fungsi dapat memakai bacaan bawaan berdasarkan ID. Bila tidak ada bacaan, gunakan ringkasan modul. Pada sampel yang benar seluruhnya, murid mendapat petunjuk untuk memeriksa submateri yang belum diuji.

[recommend](engine/sima.py) menyelesaikan pemetaan ke objek modul sebenarnya. Hanya modul ber-ID `diagnostik` dengan `incomplete` bernilai salah yang menggunakan tujuan tetap. Bila pemetaan kosong, `advanced` bergerak ke modul berikutnya dan dua jalur lainnya tetap di modul yang sama. Tindakan hasil adalah `read`. Membuka hasil tidak memulai kuis baru secara otomatis.

### Contoh yang dapat direproduksi

Pakai sepuluh soal diagnostik bawaan, bobot sama, penalti nol, tanpa batas jumlah soal. Isi sembilan jawaban benar dan satu salah.

| Murid | Soal salah | Nilai | Urutan pemeriksaan | Bacaan atau tujuan |
| --- | --- | --- | --- | --- |
| Sari | d2 | 90 | d1 benar, d2 berhenti | Menyunting konfigurasi dengan nano, lalu penguatan |
| Dimas | d4 | 90 | d1 sampai d3 benar, d4 berhenti | Layanan Apache, lalu praktik |
| Rani | d7 | 90 | d1 sampai d6 benar, d7 berhenti | Port HTTP, lalu penguatan |
| Bayu | Tidak ada | 100 | Seluruh simpul benar | Tantangan multi-domain |

Jika Sari salah pada d2 dan d7, nilainya 80. Fokus tetap d2. Setelah Sari menguasai d2 dan mengulang, d7 dapat muncul sebagai fokus berikutnya. Jika batas sesi 3 dan pengacakan mati, tiga jawaban benar menghasilkan nilai 100 untuk sampel. Cabang `incomplete` memilih d4 dan menahan murid di modul itu. Gunakan batas 0 untuk menghindari sampel yang sama terus berulang.

## Analisis belajar murid

Menu **Analisis** membuka [halaman khusus murid](app/murid/analisis/page.tsx) di `/murid/analisis`. Halaman memanggil `classroom()` untuk memeriksa peran dan mengambil kelas dari sesi. PostgreSQL memilih satu pengiriman terbaru per modul aktif berdasarkan `submitted_at`, lalu ID untuk memecah seri. Kueri membatasi data ke murid dan pemilik kelas tersebut. Draf, arsip setelah reset, serta modul tanpa kuis tidak masuk analisis.

[Chart.js](app/murid/analisis/chart.tsx) menggambar nilai pada skala 0 sampai 100. Daftar teks menampilkan nama modul, prediksi, skor, dan jumlah benar penuh. Klik nama modul untuk membuka laporan. Rata-rata memberi bobot sama pada setiap modul yang telah dikerjakan. Nilai nol dihitung, modul kosong dikecualikan.

Fungsi `study_plan` dalam [engine/sima.py](engine/sima.py) menggunakan prediksi tersimpan. Jika laporan lama belum memuat kategori, fungsi memanggil model dengan skor dan jumlah benar penuh tanpa mengubah riwayat. Model memberi kategori per kuis. Pengurutan merupakan aturan aplikasi. Modul dengan jawaban belum benar penuh diurutkan menurut kategori Rendah, Sedang, Tinggi, kemudian skor terendah dan urutan modul guru. Misalnya, pada nilai 90, 60, 30 dan 100 dengan sepuluh soal setara, prioritasnya modul 3, 2 dan 1.

Jika pembahasan aktif, laporan baru menyimpan `gaps` berisi judul submateri dan kredit jawaban yang belum penuh menurut urutan bank guru. Rekomendasi pertama memakai bacaan dari jalur pohon. Saat pembahasan dimatikan atau laporan lama belum memuat `gaps`, analisis memakai fokus yang sudah tersedia di jalur keputusan. Daftar tidak mencoba menebak jawaban yang hilang. Modul dengan seluruh sampel benar dan soal yang belum diujikan diberi keterangan terpisah.

## Navigasi dan reset progres

[Navbar](app/navbar.tsx) menyediakan navigasi atas sesuai peran, dengan ikon Lucide React. Guru dapat mencari nama dan akun di daftar murid. Indikator pengerjaan menghitung murid yang pernah mengirim evaluasi. Di Pengaturan > Pohon keputusan, pilih modul dan nomor untuk membaca pertanyaan, umpan balik, serta tujuan pada kedua cabang. Ilustrasi ini memakai seluruh bank dan tujuan terakhir yang tersimpan.

Panel murid menghitung modul yang pernah dikerjakan dari hasil aktif, terpisah dari status kelulusan. Buka **Riwayat > Reset progres**, lalu ketik `RESET` dan tekan **Konfirmasi reset**. Pilih **Batal** atau tekan Escape jika ingin mempertahankan progres. Server mencocokkan identitas murid, kelas dan teks konfirmasi. Reset membatalkan percobaan terbuka dan mengisi `archived_at` pada seluruh hasil aktif murid di kelas tersebut. Tautan hasil lama tidak lagi membuka laporan di panel murid. Laporan guru tetap utuh. Murid dapat memulai evaluasi baru. Tidak tersedia pemulihan arsip lewat panel murid.

Setelah memperbarui kode, jalankan `npm ci` untuk memasang pustaka ikon dan `npm run db:init` untuk menambahkan kolom arsip sebelum menjalankan aplikasi.

## Kontrak laporan dan Hasil Belajar

`student_attempts` memisahkan hasil evaluasi dari pengaturan guru. Setiap pengiriman menyimpan salinan hasil saat itu. Bila guru mengganti judul submateri atau rute, riwayat yang sudah dikirim tetap menjelaskan keputusan lama. Tautan murid hanya muncul bila modul tujuan masih tersedia.

| Kolom | Penggunaan |
| --- | --- |
| `id` | UUID percobaan, berbeda dari kode kelas yang terlihat di panel |
| `student_id` | Referensi akun yang mengerjakan |
| `owner_id` | ID guru pemilik kelas saat soal dimulai. Untuk murid lama tanpa kelas dapat berisi ID murid sendiri |
| `module_id` | ID modul yang diuji, bukan tujuan rekomendasi |
| `fingerprint` | Sidik konfigurasi selama pengerjaan |
| `questions` | Pertanyaan sesi selama terbuka. Dikosongkan saat hasil disimpan |
| `submitted_at` | Waktu PostgreSQL saat jawaban diterima. Nilai kosong berarti belum dikirim |
| `reviewed_at` | Konfirmasi belajar ulang setelah evaluasi |
| `report` | Dokumen JSONB hasil evaluasi, termasuk jalur, kategori, fokus dan tujuan |

Contoh potongan laporan Sari setelah menjawab d2 dengan keliru. Beberapa properti teknis dan ulasan dihilangkan agar hubungan antarbidang terlihat jelas.

```json
{
  "title": "Asesmen awal Web Server",
  "score": 90,
  "prediction": "Tinggi",
  "attempt": 1,
  "canContinue": true,
  "total": 10,
  "correct": 9,
  "decision": {
    "details": "Instalasi paket Debian dijawab benar.\nMenyunting konfigurasi dengan nano perlu ditinjau.",
    "focus": "Menyunting konfigurasi dengan nano",
    "incomplete": false,
    "label": {
      "value": "remedial",
      "target": "remedial",
      "title": "Pelajari Menyunting konfigurasi dengan nano"
    }
  },
  "suggestion": {
    "action": "read",
    "moduleId": "konsep-web",
    "title": "Penguatan konsep web server"
  }
}
```

Daftar **Murid** menampilkan semua akun dalam kelas. **Hasil Belajar** hanya menampilkan akun yang memiliki setidaknya satu pengiriman. Dua percobaan dari satu murid menghasilkan dua rincian di bawah satu nama. Guru melihat waktu dalam WITA, jumlah jawaban benar penuh, nilai, jalur pemeriksaan, bacaan dan tujuan. Kueri guru tidak mengambil `review`. Murid melihat maksimal 50 hasil terakhir di kelas aktif. Ulasan per soal disimpan bila `policy.review` aktif.

Untuk memeriksa laporan menggunakan `psql`, isi variabel `guru` dengan nama pengguna guru yang berwenang. Jangan bagikan hasil kueri yang memuat identitas murid.

```sql
\set guru 'ramdan'
SELECT s.username AS murid,
       t.module_id AS modul_asal,
       t.submitted_at AT TIME ZONE 'Asia/Makassar' AS waktu_wita,
       t.report->>'score' AS nilai,
       t.report #>> '{decision,label,target}' AS kategori,
       t.report #>> '{decision,details}' AS langkah,
       t.report #>> '{decision,focus}' AS fokus,
       t.report #>> '{suggestion,moduleId}' AS tujuan
FROM student_attempts AS t
JOIN accounts AS g ON g.id = t.owner_id
JOIN accounts AS s ON s.id = t.student_id AND s.teacher_id = g.id
WHERE g.username = :'guru'
  AND g.role = 'teacher'
  AND s.role = 'student'
  AND t.submitted_at IS NOT NULL
ORDER BY s.username, t.submitted_at DESC;
```

`focus` kosong sah ketika seluruh bank terjawab benar. Untuk kasus itu, baca `suggestion.title`. Saat menambah ekspor hasil, gunakan filter pemilik dan peran yang sama dengan kueri di atas. Ambil ID guru dari sesi server. Jangan memakai kode kelas sebagai bukti izin.

## Bacaan sebelum evaluasi

Pada panel murid, buka **Baca materi** dan pilih subjudul di **Isi bacaan**. Tombol **Kerjakan soal** tersedia setelah contoh, ringkasan dan sumber. Saat kuis berlangsung, **Buka bacaan di tab baru** mempertahankan formulir yang sedang diisi. Jangan memulai kuis kedua pada modul yang sama karena tindakan itu mengganti percobaan terbuka.

Acuan utama adalah *Modul Ajar Membangun Web Server*, Danu Winardi dan Dayu Destamy Ariefin, Platform Komputasi Awan, SIJA Fase F, kelas XI semester III. Nomor halaman menghitung halaman PDF dari sampul. Materi aplikasi disusun ulang dari dua pertemuan, masing-masing 12 JP. Sepuluh soal per modul merupakan latihan aplikasi. Penilaian lisan, observasi dan unjuk kerja tetap dilakukan oleh guru.

| Bacaan di aplikasi | Halaman PDF utama | Perangkat pendamping dan fokus |
| --- | --- | --- |
| Asesmen awal | 3 sampai 7, 11 sampai 13, 15, 18 | Topik 1, Referensi 1 dan Asesmen 1. Persiapan mesin virtual, alamat, pemasangan paket, penyuntingan dan pengujian |
| Penguatan konsep | 5, 7, 11 sampai 17, 21 | Topik 1, Referensi 1, Asesmen 1 dan Refleksi 1. Tiga indikator lisan dan peran perangkat lunak |
| Praktik Apache | 11 sampai 15 | Jobsheet 1, Topik 1, Asesmen 1 dan Refleksi 1. Perubahan direktori situs dan uji dari dua sisi |
| Multi-domain | 8 sampai 10, 18 sampai 22 | Jobsheet 2, Topik 2, Referensi 2, Asesmen 2 dan Refleksi 2. IP alias, pemetaan direktori, tiga uji akses dan skenario tes akhir |

Referensi 1 dan Referensi 2 berisi daftar media dan sumber lanjutan. Contoh teknis mengikuti jobsheet pada PDF utama. Pada halaman 20, akses melalui jalur /praktik dibedakan dari resolusi nama subdomain. Nama paket PHP lama pada halaman 15 dipertahankan sebagai konteks bacaan. Angka IP halaman 18 sampai 20 adalah contoh pada perangkat ajar, terpisah dari skema tes akhir halaman 21.

Teks bawaan berada di [src/readings.ts](src/readings.ts). Di **Pengaturan > Materi**, awali baris judul bagian dengan `## ` dan pisahkan paragraf dengan baris kosong. [Komponen bacaan](app/murid/reading.tsx) menampilkan teks biasa dan membentuk daftar isi tanpa memasukkan HTML dari editor. Teks contoh HTML ditampilkan sebagai kode. Saat memigrasi data, aplikasi mencocokkan isi bawaan lama per bidang. Teks yang sudah disunting dipertahankan. Jika guru telah mengganti isi modul, periksa kesesuaian bahan kelas dengan soal setelah memperbarui aplikasi.

## Bank soal dan migrasi

| ID modul | ID lama | ID tambahan | Jumlah bawaan |
| --- | --- | --- | ---: |
| `diagnostik` | d1 sampai d4 | d5 sampai d10 | 10 |
| `konsep-web` | c1 sampai c3 | c4 sampai c10 | 10 |
| `praktik-apache` | a1 sampai a4 | a5 sampai a10 | 10 |
| `multi-domain` | m1 sampai m6 | m7 sampai m10 | 10 |

[Bank awal](src/course.ts) memuat 17 soal. [Tambahan](src/extra-questions.ts) memuat 23 soal. Setiap pemanggilan `item` menerima ID, judul submateri, pertanyaan, pilihan, indeks jawaban benar mulai dari nol, pembahasan, dan bacaan. Fungsi mengubah indeks menjadi nilai opsi sebelum pengacakan. Jika mengurutkan opsi di kode, periksa kembali indeks kunci.

`expand` menambah soal pada modul bawaan yang cocok, mempertahankan soal lama, melewati benturan ID atau teks pertanyaan, dan menghormati batas 200 soal per modul. Kelas versi 2 hanya memperbarui soal tambahan yang masih identik dengan versi lama. Versi 3 menandai bacaan dan bank yang sudah diperbarui. Perluasan kelas lama berlangsung saat konfigurasi dibaca dan masuk ke JSONB pada penyimpanan pengaturan berikutnya. Guru dapat mengurangi atau menambah soal sesuai kebutuhan. Modul buatan guru tidak diisi otomatis.

Bila menambahkan soal bawaan pada rilis berikutnya, buat langkah migrasi versi baru dan uji kelas lama, kelas yang pernah disunting, serta kelas yang sudah memakai versi terbaru. Hindari mengisi ulang semua soal lama karena guru mungkin sudah menghapus sebagian. Pertahankan ID soal yang maknanya sama. Untuk perubahan kompetensi, pertimbangkan ID baru dan periksa aturan yang merujuk ID tetap.

## Batas penyimpanan dan pencadangan

- `save` memeriksa sesi, ID akun guru, revisi dan validitas data. Batas dokumen pengaturan adalah 4.000.000 byte. Perubahan lokal dikirim berurutan oleh [app/workspace.tsx](app/workspace.tsx).
- Bila status penyimpanan gagal, jangan langsung menutup tab. Ekspor cadangan melalui **Pengaturan > Data & tema**, muat ulang, lalu bandingkan dengan versi tersimpan.
- Ekspor kelas berisi pengaturan termasuk kunci jawaban. Bagikan hanya kepada pengelola. Murid yang sudah ditautkan otomatis membaca kelas gurunya.
- Ekspor pengaturan tidak mencadangkan seluruh akun dan hasil murid. Gunakan pencadangan PostgreSQL untuk pemulihan menyeluruh. Uji pemulihan di basis data terpisah sebelum melakukan pembaruan produksi.
- Sesi login berlaku 14 hari. Setelah 12 percobaan login dalam jendela 10 menit untuk satu nama pengguna, percobaan berikutnya ditolak sampai jendela berakhir. Login berhasil menghapus penghitung.

## Cara menguji perubahan

Jalankan dari direktori utama. Pakai PostgreSQL khusus pengujian karena pengujian browser benar-benar membuat akun dan laporan.

```sh
npm ci
npm run db:init
npm test
npm run check
npm run build
npm start
```

Di terminal kedua dengan konfigurasi database yang sama, jalankan langkah berikut.

```sh
npx playwright install --with-deps chromium webkit
npm run test:ui
```

| Berkas uji | Hal yang diperiksa |
| --- | --- |
| [tests/test_engine.py](tests/test_engine.py) | Seluruh 1.024 pola diagnostik dalam urutan terbalik, setiap submateri, skor, toleransi, cadangan, sampel dan statistik |
| [tests/topic-tree.test.mjs](tests/topic-tree.test.mjs) | Integrasi Python dengan tujuan khusus, cabang parsial, pesan dan migrasi |
| [tests/model.test.mjs](tests/model.test.mjs) | Soal guru, bacaan khusus dan tujuan tidak valid |
| [tests/quiz.test.mjs](tests/quiz.test.mjs) | Pengacakan dan penilaian sampel melalui proses Python |
| [tests/storage.test.mjs](tests/storage.test.mjs) | Migrasi kelas lama |
| [tests/ui.mjs](tests/ui.mjs) | Pembuatan akun, pembatasan panel, pergantian kata sandi, editor, pengiriman sepuluh jawaban dan hasil pada dua peran |

[GitHub Actions](.github/workflows/web.yml) menyiapkan PostgreSQL lokal sementara, menjalankan pengujian, membangun Next.js dan menguji Chromium serta WebKit. Artefak `hasil-uji` menyimpan tangkapan layar dan versi dependensi.

### Menelusuri kesalahan

| Gejala | Pemeriksaan pertama | Tindakan |
| --- | --- | --- |
| Role PostgreSQL tidak ditemukan | Nama dalam DATABASE_URL | Buat role dan database sekali atau gunakan koneksi yang benar |
| Kolom room_code atau temporary tidak ditemukan | Basis data yang dipakai server | Jalankan db:init pada database yang sama, lalu mulai ulang server |
| Tidak ada pilihan peran di login | Akun dalam tabel accounts | Gunakan perintah pembuatan guru untuk guru baru, atau minta akun murid ke guru |
| Murid tidak muncul di Hasil Belajar | teacher_id, owner_id dan submitted_at | Periksa apakah murid mengirim jawaban di kelas aktif. Draf belum dihitung |
| Murid bernilai 100 belum naik modul | Jumlah soal tampil dibanding ukuran bank | Periksa limit dan decision.incomplete |
| Tujuan yang dipilih guru tidak dipakai | ID modul asal dan kategori | Tujuan tetap berlaku untuk diagnostik. Modul lain memakai urutan relatif |
| Fokus berbeda dari kesalahan pertama di layar | Urutan bank dan shuffle | Telusuri ID soal menurut urutan di Bank soal |
| Hasil lama tidak berubah setelah menyunting tujuan | Waktu pengiriman | Buat percobaan baru. Laporan lama menyimpan keputusan saat dikirim |
| Soal berubah ketika murid mengirim | Fingerprint kelas | Selesaikan penyuntingan sebelum sesi berikutnya dan minta murid membuka kembali evaluasi |

Ikon mengikuti [lisensi Lucide](assets/LICENSE-Lucide.txt).
