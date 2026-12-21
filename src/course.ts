import {readings} from './readings.ts'
import {additions as legacy} from './legacy-questions.ts'
import {additions} from './extra-questions.ts'
import type { Question } from './quiz.ts'
import { freeze } from './quiz.ts'

export type Lesson = Readonly<{
  id:string, title:string, goal:string, body:string, example:string,
  summary:string, source:string, questions:readonly Question[]
}>
export type Course = Readonly<{
  bankVersion?:number, topic:string, level:string, school:string, curriculum:string, description:string, lessons:readonly Lesson[]
}>

function question(id:string, kind:Question['kind'], prompt:string, options:string[], keys:string[], explanation:string):Question {
  return {id,kind,prompt,options,keys,explanation,weight:1,tolerance:0,exact:false}
}

const source1='Danu Winardi dan Dayu Destamy Ariefin · Modul Ajar Platform Komputasi Awan, Fase F, Kelas XI/Semester III, “Membangun Web Server” (24 JP); Topik 1; Asesmen 1.'
const source2='Danu Winardi dan Dayu Destamy Ariefin · Modul Ajar Platform Komputasi Awan, Fase F, Kelas XI/Semester III, “Membangun Web Server” (24 JP); Topik 2; Asesmen 2.'

const original:Course = {
  topic:'Web Server', level:'Fase F · Kelas XI · Semester III', school:'', curriculum:'Platform Komputasi Awan · Tujuan C.3',
  description:'Jawab asesmen awal tentang prasyarat Web Server. Pohon keputusan memilih paket belajar yang dikerjakan berikutnya: penguatan konsep, praktik Apache, atau tantangan multi-domain.',
  lessons:[
    {
      id:'diagnostik', title:'Asesmen awal Web Server', goal:'Mengenali prasyarat instalasi paket, penyuntingan berkas, akses web dari klien, dan Apache.',
      body:'Jawab empat pertanyaan awal ini tanpa membuka materi. Asesmen ini mengikuti pertanyaan prasyarat pada perangkat ajar dan dipakai untuk memilih langkah belajar berikutnya.\n\nPohon keputusan memeriksa prasyarat secara berurutan dan menunjukkan bagian yang perlu dipelajari.',
      example:'1. Perintah untuk memasang paket server.\n2. Perintah/alat untuk menyunting berkas konfigurasi.\n3. Cara menguji halaman dari PC klien.\n4. Paket Apache yang digunakan sebagai layanan web.',
      summary:'Jawab semua pertanyaan. Hasil rekomendasi membuka salah satu paket materi dan tugas yang tersedia.',
      source:source1,
      questions:[
        question('d1','single','Perintah Debian mana yang memasang paket layanan Apache2?',['apt install apache2','nano apache2','ping apache2','systemctl install apache2'],['apt install apache2'],'Perangkat ajar menggunakan apt-get install apache2; apt install apache2 merupakan bentuk ringkas yang juga ditampilkan di jobsheet.'),
        question('d2','text','Apa nama penyunting teks yang digunakan pada contoh perintah untuk mengubah berkas konfigurasi?',[],['nano'],'Jobsheet memakai nano untuk membuka berkas konfigurasi.'),
        question('d3','single','Bagaimana klien menguji halaman web setelah server aktif?',['Membuka peramban dan memasukkan alamat IP server','Menjalankan apt install dari browser','Mengubah nama berkas di PC klien','Mematikan antarmuka jaringan'],['Membuka peramban dan memasukkan alamat IP server'],'Perangkat ajar meminta peserta didik mengakses alamat server melalui peramban di PC klien.'),
        question('d4','single','Paket mana yang menjadi engine web server pada praktik pertama?',['apache2','phpMyAdmin','MySQL Server','w3m'],['apache2'],'Apache2 menjadi layanan/engine web server dalam praktik pertama.')
      ]
    },
    {
      id:'konsep-web', title:'Penguatan konsep web server', goal:'Menjelaskan pengertian, fungsi, dan alur permintaan web dari klien ke server.',
      body:'Web server adalah perangkat lunak layanan yang menerima permintaan halaman dari klien dan mengirimkan respons web. Apache2 adalah salah satu layanan web server yang digunakan pada perangkat ajar.\n\nDalam praktik, peramban pada PC klien meminta halaman melalui jaringan. Server menerima permintaan pada alamat dan port yang dikonfigurasi, mengambil berkas dari DocumentRoot, lalu mengirimkan respons kembali. Jika alamat, layanan, jalur berkas, atau izin akses keliru, halaman mungkin tidak tampil.\n\nMulai dari penguatan ini jika konsep atau prasyarat instalasi masih perlu ditinjau. Sesudah membaca, kerjakan evaluasi modul untuk memeriksa pemahaman sebelum praktik.',
      example:'Klien / peramban  →  permintaan halaman  →  Apache2\nKlien / peramban  ←  respons halaman    ←  berkas di DocumentRoot',
      summary:'Web server melayani permintaan klien. Apache2 menerima permintaan, memilih situs dan berkas yang sesuai, lalu mengirim respons.',
      source:source1+' Materi pengertian, fungsi, dan cara kerja merujuk referensi yang dicantumkan dalam perangkat ajar.',
      questions:[
        question('c1','single','Apa peran utama web server dalam praktik ini?',['Menerima permintaan halaman dan mengirim respons ke klien','Menyunting semua berkas pada PC klien','Menggantikan fungsi peramban','Menyimpan jawaban kuis siswa'],['Menerima permintaan halaman dan mengirim respons ke klien'],'Web server menangani permintaan halaman dari klien.'),
        question('c2','single','Komponen mana yang mengirim permintaan halaman ke server?',['Peramban pada PC klien','DocumentRoot','File konfigurasi VirtualHost','Paket Apache2'],['Peramban pada PC klien'],'Klien menggunakan peramban untuk membuka halaman web.'),
        question('c3','text','Apa istilah untuk direktori yang menjadi lokasi berkas situs yang dilayani Apache?',[],['DocumentRoot'],'DocumentRoot menunjuk lokasi penyimpanan berkas website.')
      ]
    },
    {
      id:'praktik-apache', title:'Tugas praktik: satu web server Apache', goal:'Membangun, mengonfigurasi, dan menguji satu situs Apache pada Debian sesuai jobsheet.',
      body:'Paket praktik ini mengikuti Pertemuan 1. Kerjakan pada mesin virtual Debian dan jaringan server-klien yang disiapkan guru; jangan mengubah server produksi atau jaringan sekolah tanpa izin.\n\nLangkah belajar: pastikan server dan klien terhubung; catat alamat IP server; pasang Apache2; siapkan halaman index.html; pilih DocumentRoot; atur VirtualHost pada port yang sesuai; mulai ulang layanan setelah perubahan; lalu uji dari server dan peramban klien. Jika halaman gagal, periksa koneksi, alamat IP, status layanan, jalur berkas dan konfigurasi.\n\nPerangkat ajar menunjukkan contoh root `/var/www/html`, root latihan `/home/web`, dan port 80. Batasi izin akses pada direktori situs yang diperlukan. Jangan membuka semua direktori server secara global. Validasi perubahan konfigurasi sebelum menerapkannya.',
      example:'Ceklis praktik Pertemuan 1 (diobservasi guru):\n- Menjelaskan pengertian, fungsi, dan cara kerja web server.\n- Mengonfigurasi IP server.\n- Memasang paket web server.\n- Mengatur DocumentRoot dan port layanan.\n- Membuka halaman dari PC klien.',
      summary:'Bangun satu situs, arahkan VirtualHost ke DocumentRoot yang tepat, kemudian pastikan layanan dapat diakses dari klien.',
      source:source1+' Rincian ceklis diringkas dari Asesmen 1. Penilaian unjuk kerja memerlukan observasi guru.',
      questions:[
        question('a1','single','Apa fungsi DocumentRoot pada konfigurasi situs?',['Menentukan lokasi berkas website','Menentukan alamat PC klien','Menginstal Apache2','Mengubah nama peramban'],['Menentukan lokasi berkas website'],'DocumentRoot menunjukkan lokasi penyimpanan halaman web.'),
        question('a2','single','Direktori default halaman web Apache yang dicontohkan pada jobsheet adalah …',['/var/www/html','/etc/apt','/home/client','/usr/bin/browser'],['/var/www/html'],'Jobsheet menyebut /var/www/html sebagai lokasi halaman web default.'),
        question('a3','single','Apa yang ditunjukkan oleh VirtualHost *:80 pada contoh?',['Situs menerima permintaan pada port 80','DocumentRoot berada di port 80','Klien memiliki 80 alamat IP','Apache menjalankan 80 proses'],['Situs menerima permintaan pada port 80'],'Bagian *:80 menunjukkan alamat/port VirtualHost pada contoh.'),
        question('a4','single','Tes dari sisi klien yang sesuai setelah layanan aktif adalah …',['Buka peramban dan akses alamat IP server','Hapus DocumentRoot','Matikan layanan Apache2','Ubah semua izin sistem menjadi terbuka'],['Buka peramban dan akses alamat IP server'],'Uji akses halaman dari peramban pada PC klien.')
      ]
    },
    {
      id:'multi-domain', title:'Tantangan: multi-domain dan subdomain', goal:'Mengonfigurasi beberapa situs pada satu server menggunakan IP alias dan VirtualHost tanpa DNS server.',
      body:'Paket tantangan ini mengikuti Pertemuan 2. Satu server dapat melayani beberapa website. Perangkat ajar menggunakan IP alias/secondary IP sebagai alternatif ketika DNS server belum dikonfigurasi, lalu mengarahkan tiap situs ke DocumentRoot yang sesuai.\n\nBuat direktori terpisah untuk setiap website dan subwebsite. Atur alamat IP alias pada antarmuka yang dipakai di mesin virtual, siapkan konfigurasi VirtualHost, tentukan ServerName dan DocumentRoot setiap situs, lalu aktifkan konfigurasi yang dibutuhkan. Uji setiap website dan subdomain dari klien; pastikan halaman yang tampil berasal dari direktori yang benar.\n\nAlamat IP pada contoh/jobsheet berbeda antarbagian. Ikuti skema IP yang ditetapkan guru untuk kegiatanmu; jangan menganggap alamat contoh sebagai konfigurasi jaringan sekolah. Tantangan pengayaan pada perangkat ajar adalah menganalisis konfigurasi multi-domain atau membandingkan layanan Apache dengan Nginx.',
      example:'Ceklis praktik Pertemuan 2 (diobservasi guru):\n- Mengonfigurasi IP alias.\n- Memasang paket yang dibutuhkan.\n- Mengatur VirtualHost dan DocumentRoot setiap situs.\n- Membuat index.html untuk setiap website.\n- Menguji website pertama, website lain, dan subdomain dari klien.',
      summary:'IP alias membedakan alamat situs pada satu server; VirtualHost mengarahkan permintaan ke situs dan DocumentRoot yang tepat. Uji setiap alamat dan halaman.',
      source:source2+' Rincian ceklis diringkas dari Asesmen 2. Penilaian unjuk kerja memerlukan observasi guru.',
      questions:[
        question('m1','single','Apa fungsi IP alias/secondary IP pada jobsheet multi-domain tanpa DNS?',['Memberi alamat tambahan pada server untuk mengakses beberapa situs','Mengganti file index.html','Mengubah peramban klien menjadi server','Menyimpan kunci jawaban kuis'],['Memberi alamat tambahan pada server untuk mengakses beberapa situs'],'Jobsheet menggunakan IP alias sebagai alternatif untuk mengakses tiap situs pada satu server tanpa DNS.'),
        question('m2','single','Bagian konfigurasi mana yang menunjuk folder berkas suatu website?',['DocumentRoot','ServerName','Alamat klien','Nama paket'],['DocumentRoot'],'DocumentRoot mengarahkan situs ke direktori website.'),
        question('m3','single','Apa tujuan menyiapkan direktori terpisah untuk tiap website?',['Memisahkan berkas halaman yang dilayani tiap situs','Membuat semua situs memakai halaman yang sama','Menghapus kebutuhan pengujian','Mengubah alamat IP klien'],['Memisahkan berkas halaman yang dilayani tiap situs'],'Setiap website pada jobsheet memiliki direktori halaman masing-masing.'),
        question('m4','single','Jika DNS belum dikonfigurasi, pendekatan alamat yang digunakan pada jobsheet adalah …',['Alamat IP alias pada server','Nama domain publik otomatis','Alamat email administrator','Port acak di PC klien'],['Alamat IP alias pada server'],'Perangkat ajar menyebut IP alias/secondary IP sebagai pendekatan tanpa DNS.'),
        question('m5','single','Apa yang perlu diuji setelah beberapa VirtualHost disiapkan?',['Setiap website dan subdomain dari sisi klien','Hanya halaman default dari server','Hanya status kuis','Nama folder tanpa membuka halaman'],['Setiap website dan subdomain dari sisi klien'],'Asesmen proses meminta pengujian akses halaman web 1, halaman lain, dan subdomain.'),
        question('m6','text','Apa nama direktif konfigurasi Apache yang menentukan lokasi berkas situs?',[],['DocumentRoot'],'DocumentRoot menentukan lokasi berkas website.')
      ]
    }
  ]
}
// Compare individual properties because JSONB may reorder object keys.
function untouched(q:Question,old:Question){
  return Object.keys({...q,...old}).every(key=>
    JSON.stringify(q[key as keyof Question])===JSON.stringify(old[key as keyof Question]))
}

function expand(c:Course):Course {
  if((c.bankVersion??0)>=3)return c
  return {...c,bankVersion:3,lessons:c.lessons.map(l=>{
    const base=original.lessons.find(x=>x.id===l.id)
    if(!base)return l
    const reading=readings[l.id]
    const extra=additions[l.id]
    const questions=l.questions.map(q=>{
      const old=legacy[l.id].find(v=>v.id===q.id)
      if(!old||!untouched(q,old))return q
      return extra.find(v=>v.id===q.id)??q
    })
    if(c.bankVersion!==2){
      const available=extra.filter(q=>!questions.some(old=>old.id===q.id||old.prompt===q.prompt))
      questions.push(...available.slice(0,200-questions.length))
    }
    const unchanged=l.body===base.body||(l.id==='diagnostik'&&l.body===base.body.replace('empat pertanyaan','sepuluh pertanyaan'))
    return {...l,questions,
      body:unchanged?reading.body:l.body,
      example:l.example===base.example?reading.example:l.example,
      summary:l.summary===base.summary?reading.summary:l.summary,
      source:unchanged&&l.source===base.source?reading.source:l.source}
  })}
}
export const course=freeze(expand(original))

// Upgrade only unchanged defaults from classes saved before the student panel.
export function currentCourse(saved:Course):Course {
  const oldDescription='Jawab asesmen awal tentang prasyarat Web Server. Hasil model memilih paket belajar yang dikerjakan berikutnya: penguatan konsep, praktik Apache, atau tantangan multi-domain.'
  const oldBody='Jawab empat pertanyaan awal ini tanpa membuka materi. Asesmen ini mengikuti pertanyaan prasyarat pada perangkat ajar dan dipakai untuk memilih langkah belajar berikutnya.\n\nSetelah jawaban dikirim, aplikasi menghitung ringkasan jawaban dan menjalankan mode rekomendasi yang dipilih pengajar. Mode aturan tidak menggunakan AI; mode demo memakai data sintetis; prediksi Tugas 4 hanya berjalan setelah model aslinya diimpor.'
  return expand({...saved,description:saved.description===oldDescription?course.description:saved.description,
    lessons:saved.lessons.map(l=>l.id==='diagnostik'&&l.body===oldBody?{...l,body:original.lessons[0].body}:l)})
}
