import type {Lesson} from './course.ts'

type Reading=Pick<Lesson,'body'|'summary'|'example'|'source'>
const author='Danu Winardi dan Dayu Destamy Ariefin, Modul Ajar Membangun Web Server, Platform Komputasi Awan, SIJA Fase F, kelas XI semester III.'
export const readings:Record<string,Reading>={
  diagnostik:{
    body:`## Dari komputer klien ke mesin virtual
Bayangkan kamu duduk di depan PC dan diminta membuka halaman yang disimpan di mesin virtual. Di PC kamu mengetik alamat. Di mesin virtual ada berkas yang ingin kamu lihat. Agar berkas itu bisa dibuka melalui peramban, kedua perangkat perlu terhubung dan mesin virtual perlu menjalankan layanan web.

Pertemuan pertama menggunakan Debian 11 dan Apache. Perangkat yang disiapkan dalam Referensi 1 meliputi PC, aplikasi virtualisasi seperti VirtualBox atau VMware, media instalasi Debian 11, dan akses internet. Pada latihan ini tentukan dulu jendela mana yang menampilkan terminal server dan mana yang menampilkan peramban klien. Kesalahan memilih jendela dapat membuatmu menguji perangkat yang keliru.

## Membaca skema alamat
Jobsheet 1 memakai adaptor host-only untuk menghubungkan server dan klien dalam lingkungan latihan. Di halaman 11, alamat server adalah 192.168.10.1/24 dan alamat adaptor klien 192.168.10.2/24. Keduanya berada di jaringan latihan yang sama, tetapi masing-masing perangkat memiliki alamat sendiri.

Dari klien jalankan ping 192.168.10.1. Perhatikan alamat tujuan perintah itu. Tujuannya server yang hendak dihubungi, sehingga angka terakhirnya 1. Balasan ping menunjukkan bahwa tujuan dapat dijangkau dalam uji tersebut. Kamu masih perlu membuka halaman melalui peramban untuk membuktikan bahwa layanan web merespons.

## Memasang paket dan menyunting berkas
Sebelum memasang Apache, Jobsheet 1 meminta kamu memeriksa apakah DVD 1 sudah terdaftar sebagai sumber paket. Perintah nano /etc/apt/sources.list membuka daftar sumber menggunakan penyunting teks nano. Bagian pertama perintah menyebut program yang dijalankan, sedangkan bagian sesudah spasi menunjuk berkasnya.

Untuk memasang layanan utama, Jobsheet 1 menggunakan apt-get install apache2. Jobsheet 2 juga mencontohkan apt install apache2. Perhatikan perbedaan tujuannya dengan nano. Pengelola paket memasang program, sedangkan penyunting mengubah isi berkas. Menyunting daftar sumber saja belum memasang Apache.

## Apa yang dilakukan Apache?
Apache2 menerima permintaan halaman dari peramban dan mengirimkan isi halaman yang dilayani. Pada konfigurasi contoh, VirtualHost *:80 menunjukkan bahwa situs menerima permintaan di port 80. Alamat IP membantu klien menemukan server. Port menunjukkan layanan yang dituju pada alamat itu.

Di sisi klien, buka peramban lalu masukkan http://192.168.10.1 pada bilah alamat. Setelah instalasi awal, yang diharapkan adalah halaman bawaan Apache. Pada tahap ini kamu belum diminta melihat halaman buatan sendiri. Simpan catatan tentang apa yang terlihat agar bisa dibandingkan sesudah konfigurasi diubah.

## Membandingkan dua pengujian
Jobsheet 1 juga menggunakan w3m, peramban berbasis teks. Di terminal server, w3m http://localhost meminta halaman dari mesin tempat perintah dijalankan. Jika w3m belum tersedia, contoh pemasangannya adalah apt-get install w3m. Ketika berpindah ke PC klien, gunakan alamat server. Mengetik localhost di klien justru menunjuk PC klien itu sendiri.

Bandingkan dua hasil. Jika halaman terlihat pada server tetapi belum di klien, cocokkan alamat yang diketik dan ulangi pemeriksaan hubungan kedua perangkat. Jika keduanya berhasil, jelaskan bukti apa yang kamu peroleh dari ping dan bukti tambahan apa yang kamu peroleh dari peramban.

## Persiapan menjawab
Coba ceritakan kembali urutan pekerjaan tanpa melihat terminal. Mulai dari memeriksa hubungan antarperangkat, membuka konfigurasi, memasang paket, lalu menguji halaman. Empat pertanyaan lisan pada Topik 1 menjadi dasar asesmen awal. Sepuluh soal dalam aplikasi mengembangkan pertanyaan tersebut dengan situasi dari Jobsheet 1.`,
    example:`PC klien     192.168.10.2/24
Server       192.168.10.1/24

Uji dari PC klien
ping 192.168.10.1

Uji dari terminal server
w3m http://localhost

Alamat di peramban klien
http://192.168.10.1`,
    summary:'Pisahkan peran klien dan server. Periksa koneksi, kenali fungsi nano dan pengelola paket, lalu uji Apache dari dua sisi. Kamu siap menjawab jika dapat menjelaskan mengapa alamat yang dipakai pada tiap uji berbeda.',
    source:author+' Hlm. PDF 3 sampai 7, 11 sampai 13, 15 dan 18. Topik 1 hlm. 1 dan 2, Referensi 1 hlm. 1, Asesmen 1 aspek 4, 5, 7 dan 8.'
  },
  'konsep-web':{
    body:`## Apa yang terjadi ketika sebuah halaman dibuka?
Satu halaman bisa dilihat dari dua tempat. Di server, halaman itu berupa berkas yang disimpan dalam sebuah direktori. Di klien, halaman muncul sebagai tampilan di peramban. Web server adalah perangkat lunak yang menangani permintaan dari klien dan mengirimkan respons. Apache2 menjalankan peran ini dalam kegiatan kita.

Pada tes lisan, guru meminta tiga penjelasan berbeda. Pengertian menjawab apa itu web server. Fungsi menjelaskan kegunaannya bagi klien. Cara kerja menguraikan proses dari saat alamat dimasukkan hingga halaman terlihat. Gunakan satu contoh yang sama agar perbedaan ketiganya mudah diikuti.

## Mengikuti satu permintaan
Saat kamu membuka http://192.168.10.1, peramban bertindak sebagai klien dan meminta halaman melalui HTTP. Apache menerima permintaan pada alamat dan port yang dilayaninya. Konfigurasi situs menentukan lokasi berkas yang harus dicari. Ketika berkas tersedia dan boleh diakses, server mengirimkan isinya kembali. Peramban kemudian menampilkan halaman.

Pada kegiatan pertama, berkas bawaan adalah /var/www/html/index.html. Jika temanmu mengganti tulisan di berkas lain dan tampilan di peramban tidak berubah, pertanyaan pertama yang perlu diajukan adalah apakah situs yang dibuka memang menggunakan berkas tersebut.

## Memisahkan alamat, direktori, dan berkas
Pada konfigurasi Apache, DocumentRoot menentukan direktori dasar untuk berkas sebuah situs. Nama index.html menunjuk berkas halaman awal pada contoh. Jadi, ketika DocumentRoot bernilai /home/web, berkas yang disiapkan adalah /home/web/index.html. Di PC klien kamu tetap mengetik alamat server.

Perubahan lokasi ini membantu menjelaskan mengapa dua situs dapat memiliki berkas bernama index.html tanpa menampilkan isi yang sama. Setiap situs memiliki direktori sendiri. Di Jobsheet 2 kamu akan memakai prinsip itu untuk halaman latihan dan ujian.

## Empat perangkat lunak dengan tugas berbeda
Jobsheet 1 memperkenalkan paket satu per satu agar fungsinya dapat dibandingkan. Apache2 adalah layanan utama yang menangani permintaan web. PHP menjalankan skrip di sisi server. MySQL menyediakan layanan basis data. phpMyAdmin menyediakan antarmuka untuk mengelola basis data melalui web.

Bayangkan halaman pertama hanya memuat judul kelas dalam HTML. Praktik awal cukup menunjukkan bahwa Apache dapat mengirim halaman itu. Pada percobaan berikutnya, halaman menggunakan kode PHP sehingga lingkungan server perlu mendukung pemrosesan PHP. Bila suatu aplikasi juga menyimpan data, peran basis data mulai diperlukan. Mengelola data melalui antarmuka phpMyAdmin adalah pekerjaan lain lagi.

## Mengapa mengganti nama berkas belum cukup?
Pada halaman 15, murid diminta membandingkan hasil akses sebelum dan sesudah dukungan PHP tersedia. Perubahan dari index.html ke index.php hanya mengubah nama berkas. Agar skrip dijalankan, server juga perlu memiliki pemroses PHP yang sesuai. Amati bagian mana yang berubah pada tampilan klien dan hubungkan dengan komponen yang baru disiapkan.

Jobsheet menyebut nama paket php5. Gunakan bagian itu untuk mempelajari fungsi PHP. Untuk praktik pada mesin kelas, ikuti versi paket yang disediakan guru di lingkungan Debian yang dipakai.

## Latihan menjelaskan secara lisan
Berpasanganlah dengan teman. Satu orang memerankan pengguna yang mengetik alamat, satu lagi memerankan server yang mencari lokasi halaman. Ulangi alur itu setelah direktori situs diganti. Sebutkan bagian yang tetap dan bagian yang berubah.

Refleksi 1 mengajakmu mengidentifikasi kemampuan yang sudah bisa dilakukan mandiri dan bagian yang masih memerlukan bantuan. Jika penjelasanmu terhenti saat membedakan PHP dan MySQL, tulis satu tugas nyata untuk setiap komponen sebelum menjawab kuis.`,
    example:`Alamat di klien    http://192.168.10.1
Port situs         80

Sebelum perubahan
DocumentRoot       /var/www/html
Halaman awal       /var/www/html/index.html

Sesudah perubahan
DocumentRoot       /home/web
Halaman awal       /home/web/index.html`,
    summary:'Peramban mengirim permintaan. Apache memilih situs dan mencari berkas berdasarkan DocumentRoot. PHP memproses skrip, MySQL menyimpan data, dan phpMyAdmin membantu pengelola bekerja dengan basis data. Gunakan perbedaan fungsi ini saat menjawab pertanyaan lisan.',
    source:author+' Hlm. PDF 5, 7, 11 sampai 17 dan 21. Topik 1 hlm. 2 dan 3, Referensi 1 bagian Materi, Asesmen 1 aspek 1 sampai 3 dan Refleksi 1. Alur permintaan dijelaskan kembali menggunakan contoh Jobsheet 1.'
  },
  'praktik-apache':{
    body:`## Target praktik
Buktikan bahwa satu alamat server dapat menampilkan halaman buatanmu setelah lokasi situs diganti. Pada awal praktik, klien melihat halaman bawaan Apache. Pada akhir praktik, alamat yang sama harus menampilkan judul yang kamu tulis di /home/web/index.html. Catat dua tampilan itu untuk dibandingkan bersama guru.

Gunakan mesin virtual laboratorium dan skema alamat yang disepakati. Pada Jobsheet 1 server memakai 192.168.10.1/24, sedangkan adaptor host-only klien memakai 192.168.10.2/24. Lakukan perubahan konfigurasi hanya pada mesin latihan yang diberikan guru.

## Tahap 1. Memeriksa jaringan dan paket
Dari klien, lakukan ping 192.168.10.1. Di server periksa sumber paket melalui nano /etc/apt/sources.list sesuai media instalasi yang tersedia. Pada skenario DVD, pastikan DVD 1 terdaftar. Kemudian jalankan apt-get install apache2.

Buka http://192.168.10.1 dari klien. Apakah halaman bawaan muncul? Jika belum, selesaikan pemeriksaan awal sebelum mengubah direktori situs. Dengan cara ini kamu dapat membedakan gangguan instalasi dari kesalahan yang terjadi sesudah penyuntingan.

## Tahap 2. Menyiapkan halaman yang mudah dikenali
Secara bawaan Jobsheet 1 menempatkan index.html di /var/www/html. Buat direktori latihan dengan mkdir /home/web lalu buka nano /home/web/index.html. Tulis halaman HTML dengan judul yang mudah dibedakan dari halaman bawaan. Simpan berkas. Contoh singkat terdapat di bagian akhir bacaan.

Sekarang segarkan halaman pada klien. Jika masih tampil halaman bawaan, periksa kembali tujuan tahap ini. Kamu telah membuat berkas baru, tetapi Apache belum diarahkan untuk mengambilnya. Percobaan ini menunjukkan perbedaan antara membuat konten dan memilih lokasi yang dilayani.

## Tahap 3. Membaca konfigurasi situs
Masuk ke /etc/apache2/sites-available dengan perintah cd /etc/apache2/sites-available. Gunakan ls untuk melihat nama berkas yang tersedia. Jobsheet 1 memilih 000-default.conf untuk situs HTTP. Buka dengan nano 000-default.conf.

Pada blok VirtualHost *:80, angka 80 menunjukkan port layanan. ServerName menyatakan nama situs. DocumentRoot menunjukkan direktori yang menyimpan kontennya. Untuk percobaan ini, ubah nilai DocumentRoot menjadi /home/web dan simpan. Nilainya menunjuk folder, jadi jangan menambahkan index.html pada akhir direktif itu.

## Tahap 4. Memilih konfigurasi yang aktif
Ada dua cara dalam Jobsheet 1. Jika menyunting 000-default.conf secara langsung, gunakan konfigurasi itu. Jika memilih membuat salinan dengan cp 000-default.conf filebaru.conf, pastikan perubahan dibuat pada salinan. Jobsheet meminta kamu menonaktifkan situs bawaan dengan a2dissite 000-default.conf, lalu mengaktifkan salinan dengan a2ensite filebaru.conf. Langkah pergantian situs ini khusus untuk cara kedua.

Setelah menyimpan perubahan, contoh modul menjalankan service apache2 restart. Perintah ini memulai ulang layanan. Perhatikan apakah proses berhasil sebelum menguji dari klien.

## Tahap 5. Memeriksa hak akses
Apache perlu diizinkan melayani direktori baru. Jobsheet membahas pengaturan Directory dalam /etc/apache2/apache2.conf. Periksa bersama guru apakah aturan yang berlaku untuk /home/web mengizinkan akses ke situs latihan. Batasi perubahan pada direktori tersebut. Jangan membuka izin untuk seluruh sistem berkas.

Setelah konfigurasi yang diperlukan diperbaiki, mulai ulang Apache dan lakukan pengujian lagi. Jika halaman lama masih muncul, cocokkan nama situs yang aktif, nilai DocumentRoot dan lokasi index.html. Jika akses ditolak, periksa aturan direktori dan izin berkas bersama guru.

## Tahap 6. Membuktikan hasil
Di server gunakan w3m http://localhost. Di klien ketik http://192.168.10.1 pada peramban. Cari judul yang kamu tulis. Keberhasilan yang dicari adalah tampilnya isi yang benar dari dua sisi. Catat alamat, judul yang terlihat, dan tahap perbaikan jika hasilnya berbeda.

Asesmen 1 meminta guru mengamati konfigurasi IP, instalasi paket, pengaturan direktori, port dan pengujian klien. Tandai bagian yang kamu lakukan sendiri dan bagian yang memerlukan bantuan. Bila masih kesulitan, Refleksi 1 menyarankan mengulangi Jobsheet 1 dan mengumpulkan bukti pengerjaan. Bila sudah mandiri, jelaskan prosedurmu kepada teman sebelum beralih ke beberapa situs.`,
    example:`Berkas /home/web/index.html
<html>
  <body>
    <h1>Praktik Web Server Kelas XI</h1>
  </body>
</html>

Nilai yang diperiksa pada konfigurasi
VirtualHost    *:80
DocumentRoot   /home/web

Bukti yang dicatat
Alamat yang dibuka, judul halaman, lokasi berkas, hasil uji klien.`,
    summary:'Uji halaman bawaan lebih dahulu. Siapkan konten, arahkan DocumentRoot, periksa situs aktif dan hak akses, lalu mulai ulang layanan. Gunakan judul halaman untuk membuktikan bahwa klien menerima berkas yang tepat.',
    source:author+' Jobsheet 1 hlm. PDF 11 sampai 15. Topik 1 hlm. 2 sampai 4, Asesmen 1 aspek 4 sampai 8, Referensi 1 dan Refleksi 1. Contoh HTML disederhanakan untuk latihan.'
  },
  'multi-domain':{
    body:`## Satu server, beberapa halaman
Pada pertemuan kedua, tugasmu adalah memastikan pengguna memperoleh halaman yang sesuai dengan alamat yang dibuka. Jobsheet 2 menggunakan satu server Debian 11, dua situs utama bernama latihan dan ujian, serta satu bagian praktik di dalam situs ujian. DNS belum digunakan dalam pengujian dari klien.

Dalam pembelajaran ini, multidomain berarti beberapa situs dilayani oleh satu server. Subdomain adalah nama di bawah nama domain lain. Perhatikan juga cara pengujian di halaman 20. Alamat yang diakhiri /praktik memakai jalur direktori pada situs ujian. Keberhasilan membuka jalur tersebut belum membuktikan bahwa nama subdomain dapat diterjemahkan oleh DNS.

## Tahap 1. Menyiapkan alamat tambahan
Contoh halaman 18 menunjukkan satu antarmuka bernama enp0s3 yang memiliki dua alamat. Alamat tambahan itu disebut IP alias atau secondary IP. Di lingkungan contoh, situs latihan memakai 150.150.10.1 dan situs ujian memakai 150.150.10.3. Kedua alamat pada gambar menggunakan awalan jaringan /29. Gunakan alamat yang diberikan guru pada jaringan virtual kelas.

Jobsheet memperlihatkan penyuntingan /etc/network/interfaces, penerapan perubahan lewat service networking restart, lalu pemeriksaan dengan ip a. Lakukan dari konsol mesin latihan bersama guru. Cari kedua alamat pada antarmuka yang benar. Hanya melihat satu alamat berarti pemetaan dua situs belum dapat diuji seperti dalam skema.

## Tahap 2. Memetakan situs ke direktori
Setelah Apache tersedia, perhatikan blok VirtualHost pada contoh halaman 19. Alamat dan port menentukan tempat permintaan diterima. ServerName mencatat nama situs, sedangkan DocumentRoot memilih sumber berkasnya. Gunakan direktori konfigurasi /etc/apache2/sites-available yang diperkenalkan pada Jobsheet 1.

Untuk alamat 150.150.10.1 pada port 80, situs latihan menggunakan /var/www/html/latihan. Untuk 150.150.10.3 pada port 80, situs ujian menggunakan /var/www/html/ujian. Di dalam direktori ujian, buat direktori praktik. Periksa setiap pasangan sebelum memulai ulang Apache dengan service apache2 restart.

## Tahap 3. Membuat isi yang bisa dibedakan
Siapkan index.html di setiap direktori. Jobsheet 2 memberi warna latar berbeda pada dua halaman utama. Kamu juga dapat menulis judul Latihan, Ujian, dan Praktik agar tetap mudah dibedakan ketika warna tidak terlihat. Gunakan tiga penanda yang berbeda supaya satu kesalahan pemetaan segera terlihat.

Pikirkan apa yang terjadi jika kedua VirtualHost memakai DocumentRoot yang sama. Walaupun klien membuka dua alamat berbeda, ia dapat menerima berkas yang sama. Karena itu, pemeriksaan alamat saja belum cukup. Bandingkan juga direktori dan isi berkas yang ditampilkan.

## Tahap 4. Menguji tiga tujuan dari klien
Buka 150.150.10.1 untuk halaman latihan. Buka 150.150.10.3 untuk halaman ujian. Terakhir, buka 150.150.10.3/praktik untuk halaman praktik. Tuliskan hasil yang diharapkan sebelum membuka setiap alamat. Cocokkan ketiganya dengan tabel kerja di bagian akhir bacaan.

Jika halaman ujian tampil tetapi praktik gagal, telusuri direktori praktik di dalam ujian dan periksa index.html miliknya. Jika kedua alamat menampilkan latihan, periksa pasangan alamat VirtualHost dan DocumentRoot. Jika alamat kedua belum muncul saat menjalankan ip a, kembali ke tahap pengaturan IP alias.

## Tahap 5. Beralih ke tes unjuk kerja
Instrumen di halaman 21 memberi tantangan baru dengan tiga situs. Skema ini berbeda dari contoh dua situs sebelumnya. Situs pertama memakai 192.168.10.1 dan /var/www/website1. Situs kedua memakai 192.168.10.2 dan /var/www/website2, dengan subweb di /var/www/website2/subdomain. Situs ketiga memakai 192.168.10.3 dan /data/website3.

Susun daftar alamat, direktori, dan penanda halaman sebelum bekerja. Latih cara menemukan satu kesalahan dengan menelusuri urutan alamat, konfigurasi situs, lokasi berkas, lalu hasil pada klien. Jangan mencampur alamat dari Jobsheet 1, Jobsheet 2 dan tes akhir karena masing-masing menggambarkan kegiatan berbeda.

## Bukti praktik dan refleksi
Enam aspek Asesmen 2 mencakup IP alias, pemasangan paket, VirtualHost beserta direktori, pembuatan halaman indeks, uji situs pertama, serta uji situs lain dan bagian praktik. Simpan bukti tiap langkah. Guru menilai kemampuan melakukan pekerjaan tersebut secara langsung.

Refleksi 2 meminta kamu menjelaskan apa yang dikuasai, apa yang masih perlu bimbingan dan apa yang ingin dipelajari berikutnya. Jika sudah mampu bekerja mandiri, bantu teman menelusuri penyebab hasil uji yang berbeda. Topik 2 menyebut Nginx sebagai pengayaan dan DNS sebagai materi lanjutan.`,
    example:`Jobsheet 2 | Alamat dan berkas yang diharapkan

150.150.10.1
/var/www/html/latihan/index.html

150.150.10.3
/var/www/html/ujian/index.html

150.150.10.3/praktik
/var/www/html/ujian/praktik/index.html

Catatan uji untuk setiap alamat
Judul yang diharapkan, judul yang terlihat, tindakan perbaikan.`,
    summary:'IP alias memberi alamat tambahan pada server. VirtualHost dan DocumentRoot menghubungkan alamat dengan direktori situs. Uji setiap halaman secara terpisah, lalu bedakan akses melalui jalur /praktik dari pengujian nama subdomain.',
    source:author+' Hlm. PDF 8 sampai 10 dan 18 sampai 22. Topik 2 hlm. 1 sampai 3, Asesmen 2 aspek 1 sampai 6, Referensi 2 dan Refleksi 2. Skema alamat Jobsheet 2 dan instrumen akhir disajikan terpisah.'
  }
}
