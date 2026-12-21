'use client'
import {UserPlus} from 'lucide-react'
import {useActionState} from 'react'
import {manageStudent} from './actions'
export function StudentForm({id}:{id?:string}){
  const [result,action,pending]=useActionState(manageStudent,{message:'',password:''})
  return <form action={action} className={id?'':'panel pad add-student'}>
    {id?<input type="hidden" name="id" value={id}/>:<>
      <h2 className="row"><UserPlus size={20}/>Tambah murid</h2>
      <label>Nama lengkap<input required name="name" maxLength={100}/></label>
      <label>Nama pengguna<input required name="username" minLength={3} maxLength={40} autoComplete="off"/></label>
      <small>Gunakan huruf, angka, titik, garis bawah atau tanda hubung. Kata sandi awal memakai pola SIMA- diikuti kode unik.</small>
    </>}
    <button className={id?'':'primary'} disabled={pending}>{id?'Buat kata sandi baru':'Buat akun murid'}</button>
    <div role="status">{result.message}{result.password&&<><p>Kata sandi sementara</p><code>{result.password}</code>
      <small>Salin sekarang dan sampaikan langsung kepada murid. Murid harus menggantinya saat masuk.</small></>}</div>
  </form>
}
