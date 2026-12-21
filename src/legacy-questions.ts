// Frozen reference for matching unedited version 2 questions during migration only.
import type {Question} from './quiz.ts'

// The correct option is addressed by index before any runtime shuffle.
function item(id:string,topic:string,prompt:string,options:string[],index:number,explanation:string,reading:string):Question{
  return {id,topic,prompt,options,keys:[options[index]],kind:'single',weight:1,exact:false,tolerance:0,explanation,reading}
}

export const additions:Readonly<Record<string,readonly Question[]>>={
  diagnostik:[
    item('d5','Indeks paket','Apa yang diperbarui oleh apt update?',['Isi halaman situs','Daftar paket yang tersedia','Kata sandi pengguna','Alamat IP klien'],1,'apt update menyegarkan indeks repositori.','Bedakan pembaruan indeks, pemasangan paket baru, dan peningkatan versi paket terpasang.'),
    item('d6','Alamat jaringan','Perintah Linux mana yang menampilkan alamat IP antarmuka server?',['pwd','ls -l','ip addr','whoami'],2,'ip addr menampilkan alamat tiap antarmuka.','Temukan antarmuka aktif dan bedakan alamat jaringan lokal dari loopback.'),
    item('d7','Port HTTP','Port bawaan HTTP tanpa TLS adalah ...',['22','443','53','80'],3,'HTTP biasanya menggunakan TCP 80.','Bandingkan port layanan HTTP, HTTPS, DNS dan SSH.'),
    item('d8','Lokasi berkas','Manakah jalur absolut di Linux?',['/var/www/html','html/index.html','../www','./situs'],0,'Jalur absolut dimulai dari akar sistem berkas.','Bandingkan hasil membuka jalur relatif dari dua direktori kerja yang berbeda.'),
    item('d9','Status layanan','Bagaimana memeriksa apakah Apache berjalan tanpa mengubah layanan?',['systemctl stop apache2','systemctl status apache2','systemctl restart apache2','systemctl disable apache2'],1,'status menampilkan keadaan layanan.','Kenali perbedaan pemeriksaan status dan tindakan yang mengubah proses layanan.'),
    item('d10','Akses lokal','Saat peramban di PC klien membuka 127.0.0.1, komputer mana yang dihubungi?',['Router','Server DNS','PC klien itu sendiri','Server pertama di LAN'],2,'Loopback selalu menunjuk ke mesin yang mengaksesnya.','Bedakan alamat loopback dari alamat server di jaringan kelas.')
  ],
  'konsep-web':[
    item('c4','Permintaan HTTP','Metode HTTP yang umum dipakai untuk mengambil isi halaman adalah ...',['GET','DELETE','PATCH','PUT'],0,'GET meminta representasi sumber daya.','Bandingkan permintaan membaca data dengan permintaan mengubah data.'),
    item('c5','Status respons','Apa arti respons HTTP 404?',['Berhasil','Dialihkan permanen','Sumber tidak ditemukan','Layanan tersedia'],2,'404 menunjukkan sumber yang diminta tidak ditemukan.','Bedakan server yang menjawab dengan kode kesalahan dari koneksi yang gagal.'),
    item('c6','Hak akses','Server memahami permintaan tetapi menolak akses. Status apa yang tepat?',['200','403','301','500'],1,'403 Forbidden menyatakan server menolak permintaan.','Periksa perbedaan akses yang ditolak dan lokasi yang tidak ditemukan.'),
    item('c7','Resolusi nama','Layanan yang menerjemahkan nama host ke alamat IP adalah ...',['SSH','NTP','FTP','DNS'],3,'DNS memetakan nama melalui rekaman seperti A dan AAAA.','Telusuri langkah peramban menemukan alamat server sebelum membuka koneksi.'),
    item('c8','Bagian URL','Dalam http://kelas.test/materi/index.html, bagian mana yang merupakan nama host?',['kelas.test','http','materi','index.html'],0,'Host berada setelah skema dan sebelum jalur.','Pisahkan skema, nama host, dan jalur pada alamat halaman.'),
    item('c9','Halaman indeks','Jika DirectoryIndex diatur ke index.html, berkas apa yang dicari saat direktori dibuka?',['default.php','index.html','apache.conf','hosts'],1,'DirectoryIndex menentukan berkas bawaan untuk direktori.','Bandingkan permintaan ke direktori dan ke berkas tertentu.'),
    item('c10','Transportasi HTTPS','Apa yang melindungi pertukaran data pada HTTPS?',['DHCP','DNS','TLS','HTML'],2,'HTTPS menggunakan TLS untuk koneksi terlindungi.','Pelajari peran sertifikat server dan lapisan transportasi pada HTTPS.')
  ],
  'praktik-apache':[
    item('a5','Validasi sintaks','Perintah Debian untuk memeriksa sintaks Apache sebelum memuat ulang adalah ...',['apache2ctl configtest','a2ensite status','cat index.html','ip route'],0,'configtest memeriksa berkas konfigurasi tanpa memulai ulang layanan.','Latih pemeriksaan sintaks setelah menyunting konfigurasi situs.'),
    item('a6','Mengaktifkan situs','Berkas kelas.conf sudah ada di sites-available. Bagaimana mengaktifkannya di Debian?',['a2dissite kelas.conf','a2enmod kelas','a2ensite kelas.conf','systemctl enable kelas'],2,'a2ensite membuat tautan ke sites-enabled.','Bandingkan isi sites-available dan sites-enabled.'),
    item('a7','Memuat konfigurasi','Setelah sintaks valid, bagaimana meminta Apache membaca ulang konfigurasi tanpa menghentikan layanan terlebih dahulu?',['systemctl stop apache2','systemctl reload apache2','systemctl disable apache2','systemctl status apache2'],1,'reload meminta layanan membaca konfigurasi baru.','Bedakan reload, restart, dan stop pada layanan Apache.'),
    item('a8','Log kesalahan','Berkas bawaan Apache di Debian mana yang ditinjau saat terjadi kesalahan layanan?',['/etc/hosts','/var/log/apache2/access.log','/etc/resolv.conf','/var/log/apache2/error.log'],3,'error.log memuat pesan kesalahan Apache.','Bandingkan catatan permintaan dengan pesan kesalahan layanan.'),
    item('a9','Pengujian header','Perintah untuk meminta header HTTP saja dari situs lokal adalah ...',['curl -I http://localhost','pwd','ls /var/www','ip link'],0,'curl -I mengirim permintaan HEAD untuk HTTP.','Amati kode respons dan tipe konten tanpa mengunduh isi halaman.'),
    item('a10','Izin direktori','Hak apa yang diperlukan proses Apache untuk menelusuri direktori induk berkas situs?',['Tulis saja','Eksekusi atau telusur','Kepemilikan root','Hak menghapus'],1,'Bit x pada direktori mengizinkan penelusuran jalur.','Bandingkan arti izin baca pada berkas dengan izin telusur pada direktori.')
  ],
  'multi-domain':[
    item('m7','Nama situs utama','Direktif mana yang menetapkan nama utama VirtualHost?',['DocumentRoot','Listen','ServerName','DirectoryIndex'],2,'ServerName menetapkan nama utama situs.','Bedakan nama host, lokasi berkas, dan port layanan.'),
    item('m8','Nama alternatif','Bagaimana menerima www.kelas.test sebagai nama tambahan untuk situs yang sama?',['ServerAlias www.kelas.test','Listen www.kelas.test','ErrorLog www.kelas.test','DirectoryIndex www.kelas.test'],0,'ServerAlias menambahkan nama lain untuk VirtualHost.','Bandingkan nama utama dengan alias untuk konten yang sama.'),
    item('m9','Seleksi situs','Pada HTTP/1.1, dua situs berbagi IP dan port. Header mana yang membedakan nama tujuan?',['Accept','Host','Content-Type','User-Agent'],1,'Host menyampaikan nama situs yang diminta.','Telusuri pemilihan VirtualHost setelah alamat dan port cocok.'),
    item('m10','Audit VirtualHost','Perintah mana yang menampilkan pemetaan VirtualHost aktif pada Debian?',['hostname','a2dissite','lsblk','apache2ctl -S'],3,'Opsi -S menunjukkan pemetaan VirtualHost dari konfigurasi.','Bandingkan pemetaan alamat, port, dan nama situs dengan rancangan kelas.')
  ]
}
