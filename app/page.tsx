import {readFile} from 'node:fs/promises'
import {session} from '../lib/db'
import {authenticate} from './actions'
import {redirect} from 'next/navigation'
import Workspace from './workspace'

const errors:Record<string,string>={
  format:'Gunakan nama pengguna yang sesuai dan kata sandi minimal 10 karakter.',
  limit:'Terlalu banyak percobaan. Coba lagi dalam 10 menit.',
  login:'Nama pengguna atau kata sandi keliru.',
  taken:'Nama pengguna sudah dipakai. Pilih nama lain.'
}
export default async function Page({searchParams}:{searchParams:Promise<{register?:string,error?:string}>}){
  const user=await session()
  if(user){
    if(user.role==='student') redirect('/murid')
    const icons=await readFile(process.cwd()+'/assets/icons.svg','utf8')
    return <><div dangerouslySetInnerHTML={{__html:icons}}/><Workspace key={user.id} user={user}/></>
  }
  const query=await searchParams
  const register=query.register==='1'
  return <div className="entry">
    <section className="cover">
      <strong>Raisa</strong>
      <div><small>PLATFORM KOMPUTASI AWAN / KELAS XI</small>
      <h1>Membangun<br/>Web Server</h1>
      <p>Mulai dari empat pertanyaan singkat. Temukan konsep yang perlu ditinjau sebelum praktik Apache dan konfigurasi beberapa domain.</p></div>
      <div className="diagram" aria-hidden="true"/>
    </section>
    <section className="auth">
      <h2>{register?'Buat akun':'Masuk ke Raisa'}</h2>
      <p>{register?'Simpan hasil belajar dan pengaturan kelas di akun pribadi.':'Lanjutkan materi dan evaluasi dari perangkat mana pun.'}</p>
      <form action={authenticate}>
        <input type="hidden" name="mode" value={register?'register':'login'}/>
        {register&&<label>Jenis akun<select name="role"><option value="student">Murid</option><option value="teacher">Guru</option></select></label>}
        <label>Nama pengguna<input name="username" required autoComplete="username" pattern="[a-zA-Z0-9._\\-]{3,40}" maxLength={40}/></label>
        {register&&<small>3 sampai 40 karakter. Gunakan huruf, angka, titik, garis bawah atau tanda hubung.</small>}
        <label>Kata sandi<input name="password" required type="password" minLength={10} maxLength={128} autoComplete={register?'new-password':'current-password'}/></label>
        {register&&<small>Minimal 10 karakter.</small>}
        {query.error&&<p role="alert">{errors[query.error]}</p>}
        <button className="primary">{register?'Daftar':'Masuk'}</button>
      </form>
      <a href={register?'/':'/?register=1'}>{register?'Sudah punya akun? Masuk':'Buat akun baru'}</a>
    </section>
  </div>
}
