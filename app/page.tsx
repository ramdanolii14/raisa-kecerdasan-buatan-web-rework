import {readFile} from 'node:fs/promises'
import {session} from '../lib/db'
import {authenticate,logout,replacePassword} from './actions'
import {redirect} from 'next/navigation'
import Teacher from './teacher'

const errors:Record<string,string>={
  format:'Gunakan nama pengguna yang sesuai dan kata sandi minimal 10 karakter.',
  limit:'Terlalu banyak percobaan. Coba lagi dalam 10 menit.',
  login:'Nama pengguna atau kata sandi keliru.',
  taken:'Nama pengguna sudah dipakai. Pilih nama lain.'
}
export default async function Page({searchParams}:{searchParams:Promise<{view?:string,error?:string}>}){
  const user=await session()
  const query=await searchParams
  if(user?.temporary)return <main className="auth">
    <h1>Ganti kata sandi awal</h1>
    <form action={replacePassword}>
      <label>Kata sandi baru<input name="new" autoComplete="new-password" type="password" minLength={10} maxLength={128} required/></label>
      <label>Ulangi kata sandi<input name="repeat" autoComplete="new-password" type="password" minLength={10} maxLength={128} required/></label>
      <small>Minimal 10 karakter. Jangan gunakan awalan Raisa-.</small>
      {query.error&&<p role="alert">Periksa panjang, awalan, dan kecocokan kedua kata sandi.</p>}
      <button className="primary">Simpan kata sandi</button>
    </form>
    <form action={logout}><button>Keluar</button></form>
  </main>
  if(user){
    if(user.role==='student') redirect('/murid')
    const icons=await readFile(process.cwd()+'/assets/icons.svg','utf8')
    return <><div dangerouslySetInnerHTML={{__html:icons}}/><Teacher view={query.view??''} user={user}/></>
  }
  return <div className="entry">
    <section className="cover">
      <strong>Raisa</strong>
      <div><small>PLATFORM KOMPUTASI AWAN / KELAS XI</small>
      <h1>Membangun<br/>Web Server</h1>
      <p>Mulai dari sepuluh pertanyaan awal. Temukan konsep yang perlu ditinjau sebelum praktik Apache dan konfigurasi beberapa domain.</p></div>
      <div className="diagram" aria-hidden="true"/>
    </section>
    <section className="auth">
      <h2>Masuk ke Raisa</h2>
      <p>Gunakan akun sekolah. Murid memperoleh nama pengguna dan kata sandi awal dari guru.</p>
      <form action={authenticate}>
        <label>Nama pengguna<input name="username" required autoComplete="username" maxLength={40}/></label>
        <label>Kata sandi<input name="password" required type="password" minLength={10} maxLength={128} autoComplete="current-password"/></label>
        {query.error&&<p role="alert">{errors[query.error]}</p>}
        <button className="primary">Masuk</button>
      </form>
    </section>
  </div>
}
