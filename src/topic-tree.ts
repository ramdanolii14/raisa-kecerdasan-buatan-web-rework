import type {Lesson} from './course.ts'
import type {Question} from './quiz.ts'

export const destinations=['remedial','practice','advanced'] as const
type Route=typeof destinations[number]
export type Setup=Readonly<{mode:'rules',custom:null,routes:Readonly<Record<Route,string>>}>
type Step=Readonly<{id:string,topic:string,credit:number,feedback:string}>
export type Decision=Readonly<{
  name:string, demo:boolean, error:string, details:string,
  label:{value:string,title:string,target:Route}|null,
  steps?:readonly Step[]
  focus?:string, reading?:string, incomplete?:boolean
}>

const topics:Record<string,string>={
  d1:'Instalasi paket Debian',d2:'Menyunting konfigurasi dengan nano',
  d3:'Menguji halaman dari klien',d4:'Layanan Apache',
  c1:'Fungsi web server',c2:'Peran peramban',c3:'Direktori situs',
  a1:'Memetakan DocumentRoot',a2:'Lokasi halaman bawaan',a3:'Port VirtualHost',
  a4:'Uji akses dari klien',m1:'IP alias',m2:'Folder tiap situs',
  m3:'Pemisahan konten',m4:'Akses situs tanpa DNS',m5:'Uji beberapa situs',m6:'Direktif DocumentRoot'
}
const study:Record<string,string>={
  d1:'Periksa daftar paket Debian, perbarui indeks, lalu bedakan perintah pemasangan paket dari perintah untuk menjalankan layanan.',
  d2:'Buka berkas konfigurasi dengan penyunting teks di terminal. Latih cara menyimpan perubahan, menutup berkas, dan memeriksa sintaks.',
  d3:'Pastikan klien dan server terhubung. Catat alamat server, akses halaman dari komputer klien, lalu cocokkan isi halaman dengan berkas yang disajikan.',
  d4:'Bedakan layanan yang menerima permintaan HTTP dari basis data dan alat administrasi. Periksa status layanan web sebelum menjalankan pengujian.',
  c1:'Ikuti perjalanan satu permintaan HTTP dari klien hingga server mengirim isi berkas sebagai respons.',
  c2:'Bandingkan tugas aplikasi yang meminta halaman dengan tugas layanan yang menyediakan halaman.',
  c3:'Telusuri hubungan antara alamat halaman dan direktori tempat berkas situs disimpan.',
  a1:'Bandingkan dua konfigurasi situs yang mengarah ke direktori berbeda. Periksa berkas indeks yang tampil pada setiap alamat.',
  a2:'Buka konfigurasi situs bawaan Apache di Debian dan temukan direktori yang dipakai saat belum ada situs tambahan.',
  a3:'Baca bagian alamat dan port pada blok VirtualHost. Bandingkan tanda bintang dengan alamat IP tertentu.',
  a4:'Uji akses dari komputer lain. Pastikan isi halaman sesuai dengan situs yang diaktifkan.',
  m1:'Periksa bagaimana satu antarmuka jaringan dapat menerima lalu lintas untuk beberapa alamat IP.',
  m2:'Cocokkan setiap blok situs dengan lokasi berkas yang akan dilayani.',
  m3:'Buat halaman indeks yang berbeda untuk tiap situs agar kesalahan pemetaan mudah diketahui.',
  m4:'Uji alamat jaringan setiap situs sebelum mengandalkan penerjemahan nama domain.',
  m5:'Buat daftar alamat dan halaman yang diharapkan. Uji satu per satu dari komputer klien.',
  m6:'Cari direktif yang menetapkan direktori dasar situs di dalam blok konfigurasi Apache.'
}
export function subtopic(q:Question){
  return q.topic || (Object.hasOwn(topics,q.id)?topics[q.id]:q.prompt)
}

export function readingFor(q:Question){
  return q.reading||(!q.topic&&Object.hasOwn(study,q.id)?study[q.id]:'')
}

// Descriptions explain the outcome. Only the graded credit selects a branch.
export function feedbackFor(q:Question,credit:number){
  return credit===1
    ? q.correctFeedback??'Kamu sudah menjawab soal ini dengan tepat.'
    : q.wrongFeedback??'Tinjau kembali submateri ini sebelum mencoba lagi.'
}

