import type {Question} from './quiz.ts'

// The correct option is addressed by index before any runtime shuffle.
function item(id:string,topic:string,prompt:string,options:string[],index:number,explanation:string,reading:string):Question{
  return {id,topic,prompt,options,keys:[options[index]],kind:'single',weight:1,exact:false,tolerance:0,explanation,reading}
}

export const additions:Readonly<Record<string,readonly Question[]>>={
  diagnostik:[
    item('d5','Sumber paket','Berkas apa yang diperiksa untuk memastikan DVD 1 terdaftar sebagai sumber paket?',['/etc/network/interfaces','/etc/apt/sources.list','/home/web/index.html','/etc/apache2/apache2.conf'],1,'Jobsheet 1 hlm. 12 meminta pemeriksaan daftar sumber paket sebelum instalasi.','Baca bagian Memasang paket dan menyunting berkas. Bedakan daftar sumber paket dari konfigurasi situs.'),
    item('d6','Alamat server','Alamat mana yang menjadi tujuan ping dari PC klien pada Jobsheet 1?',['192.168.10.2','150.150.10.3','192.168.10.1','150.150.10.1'],2,'Server pada skema pertama memakai 192.168.10.1, sedangkan klien memakai 192.168.10.2.','Tinjau skema alamat Jobsheet 1 hlm. 11 dan 12. Tentukan pengirim dan tujuan ping.'),
    item('d7','Port HTTP','Port berapa yang ditunjukkan oleh VirtualHost *:80 pada Jobsheet 1?',['22','443','53','80'],3,'Angka setelah titik dua menyatakan port 80 pada contoh halaman 13.','Bandingkan fungsi alamat IP dengan port layanan.'),
    item('d8','Jaringan virtual','Jenis adaptor yang menghubungkan server dan klien pada contoh pertama adalah ...',['Host-only','NAT','Bridged','Tidak terhubung'],0,'Jobsheet 1 hlm. 11 menentukan adaptor host-only.','Periksa bagian Membaca skema alamat sebelum mengatur jaringan virtual.'),
    item('d9','Uji melalui terminal','Apa nama peramban teks yang digunakan dari sisi server?',['nano','w3m','ping','apt'],1,'Jobsheet 1 hlm. 12 menggunakan w3m untuk membuka halaman dari terminal.','Bandingkan uji keterjangkauan dengan uji isi halaman.'),
    item('d10','Akses lokal','Ketika w3m http://localhost dijalankan di server, perangkat mana yang dituju?',['PC klien','Router','Server itu sendiri','PC guru'],2,'localhost mengacu pada mesin tempat perintah dijalankan.','Tinjau dua pengujian pada Jobsheet 1 hlm. 12 dan 15.')
  ],
  'konsep-web':[
    item('c4','Permintaan halaman','Sesudah pengguna mengetik alamat, apa yang diminta peramban dari server?',['Halaman web','Daftar paket Debian','Pengaturan adaptor','Kata sandi basis data'],0,'Peramban meminta halaman dan server mengirim respons.','Ikuti satu permintaan dari PC klien sampai halaman ditampilkan.'),
    item('c5','Respons web','Setelah Apache mengirim isi halaman, komponen mana yang menampilkannya kepada pengguna?',['MySQL','nano','Peramban','Pengelola paket'],2,'Peramban menampilkan respons yang diterima dari Apache.','Jelaskan proses pada sisi klien sesuai indikator lisan Asesmen 1.'),
    item('c6','Direktori baru','Jika DocumentRoot diubah menjadi /home/web, di mana halaman HTML latihan disimpan?',['/var/www/html/index.html','/home/web/index.html','/etc/apt/index.html','/home/index.html'],1,'Jobsheet 1 hlm. 13 menempatkan berkas indeks di direktori baru.','Gabungkan lokasi situs dengan nama berkas awal.'),
    item('c7','Skrip di server','Komponen apa yang diperlukan untuk memproses skrip pada halaman index.php?',['w3m','nano','phpMyAdmin','PHP'],3,'Jobsheet 1 hlm. 15 dan 16 membandingkan akses sebelum dan sesudah dukungan PHP tersedia.','Pelajari mengapa mengganti ekstensi berkas belum cukup.'),
    item('c8','Layanan basis data','Komponen mana yang menyimpan dan mengelola data aplikasi dalam contoh modul?',['MySQL','Apache2','w3m','nano'],0,'MySQL menjalankan peran server basis data pada Jobsheet 1 hlm. 16.','Bedakan komponen penyimpan data dari antarmuka pengelolaan.'),
    item('c9','Halaman indeks','Apa nama berkas HTML awal yang ditampilkan pada instalasi bawaan Jobsheet 1?',['default.php','index.html','apache.conf','sources.list'],1,'Halaman 12 menyebut /var/www/html/index.html.','Pisahkan nama berkas halaman awal dari alamat server.'),
    item('c10','Antarmuka basis data','Paket apa yang menyediakan antarmuka pengelolaan basis data melalui web?',['w3m','nano','phpMyAdmin','ping'],2,'Jobsheet 1 hlm. 16 menjelaskan fungsi phpMyAdmin.','Bandingkan pekerjaan phpMyAdmin dengan fungsi MySQL.')
  ],
  'praktik-apache':[
    item('a5','Berkas situs HTTP','Berkas mana yang disunting langsung untuk situs HTTP bawaan pada Jobsheet 1?',['000-default.conf','default-ssl.conf','sources.list','index.php'],0,'Halaman 13 memilih 000-default.conf di sites-available.','Tinjau tahap membaca konfigurasi situs HTTP.'),
    item('a6','Mengaktifkan situs','Perintah apa yang mengaktifkan salinan filebaru.conf?',['a2dissite filebaru.conf','nano filebaru.conf','a2ensite filebaru.conf','ls filebaru.conf'],2,'Jobsheet 1 hlm. 14 mengaktifkan salinan dengan a2ensite.','Bandingkan langkah untuk berkas bawaan dengan langkah untuk salinan.'),
    item('a7','Mulai ulang layanan','Perintah apa yang dicontohkan setelah perubahan konfigurasi Apache disimpan?',['service networking restart','service apache2 restart','apt install w3m','nano index.html'],1,'Jobsheet 1 hlm. 14 memulai ulang Apache agar perubahan diterapkan.','Bedakan layanan web dan layanan jaringan.'),
    item('a8','Direktori latihan','Perintah mana yang membuat direktori baru untuk halaman latihan?',['cd /home/web','nano /home/web/index.html','ls /home/web','mkdir /home/web'],3,'Pada halaman 13, mkdir membuat direktori sebelum berkas dibuat.','Urutkan pembuatan direktori, penyuntingan halaman dan penggantian DocumentRoot.'),
    item('a9','Pengujian lokal','Bagaimana membuka situs pada server itu sendiri dengan peramban teks?',['w3m http://localhost','ping 192.168.10.1','nano index.html','ls /home/web'],0,'Jobsheet 1 hlm. 15 menggunakan w3m dari terminal server.','Bedakan pengujian halaman dengan pemeriksaan berkas.'),
    item('a10','Izin direktori','Menurut Jobsheet 1, berkas mana yang diperiksa untuk aturan akses Directory?',['/etc/apt/sources.list','/etc/apache2/apache2.conf','/home/web/index.html','/etc/network/interfaces'],1,'Halaman 14 menunjukkan konfigurasi akses direktori dalam apache2.conf.','Periksa hanya aturan yang berlaku untuk direktori situs latihan bersama guru.')
  ],
  'multi-domain':[
    item('m7','Nama situs utama','Direktif mana yang menyatakan nama situs dalam blok VirtualHost?',['DocumentRoot','Listen','ServerName','DirectoryIndex'],2,'ServerName adalah nama situs pada contoh halaman 13 dan 19.','Bedakan nama situs dengan lokasi direktori.'),
    item('m8','Situs latihan','Alamat mana yang digunakan untuk membuka situs latihan pada Jobsheet 2?',['150.150.10.1','150.150.10.3','192.168.10.2','192.168.10.3'],0,'Halaman 20 memakai 150.150.10.1 untuk situs pertama.','Cocokkan skema Jobsheet 2 dengan direktori latihan.'),
    item('m9','Halaman praktik','Alamat mana yang dipakai untuk membuka halaman praktik di bawah situs ujian?',['150.150.10.1/praktik','150.150.10.3/praktik','150.150.10.3/latihan','150.150.10.1/ujian'],1,'Halaman 20 menggunakan jalur /praktik pada alamat situs kedua.','Tinjau tiga pengujian klien dan letak direktori praktik.'),
    item('m10','Tes unjuk kerja','Dalam tes akhir tiga situs, direktori apa yang ditetapkan untuk 192.168.10.3?',['/var/www/html/ujian','/var/www/website1','/var/www/website2','/data/website3'],3,'Instrumen tes unjuk kerja hlm. 21 menempatkan situs ketiga di /data/website3.','Pisahkan skema tes akhir dari skema dua situs Jobsheet 2.')
  ]
}
