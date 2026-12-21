'use client'
import {useState} from 'react'
import {ChevronDown,KeyRound,Search,Users} from 'lucide-react'
import {StudentForm} from './accounts'

type Student={id:string,username:string,full_name:string|null,temporary:boolean,attempts:number}
export default function Roster({students}:{students:Student[]}){
  const [term,setTerm]=useState('')
  const visible=students.filter(s=>[s.full_name,s.username].some(v=>v?.toLowerCase().includes(term.trim().toLowerCase())))
  return <section className="panel directory">
    <h2>Daftar murid</h2>
    <label className="searchbox"><Search size={17}/><input type="search" placeholder="Cari nama atau akun" aria-label="Cari murid" value={term} onChange={e=>setTerm(e.target.value)}/></label>
    {!visible.length&&<div className="blank"><Users/><b>{students.length?'Nama tidak ditemukan':'Belum ada murid'}</b>
      <p>{students.length?'Coba nama atau akun lain.':'Gunakan formulir tambah murid untuk membuat akun pertama.'}</p></div>}
    {visible.map(s=><details key={s.id} className="person">
      <summary><span className="avatar">{(s.full_name||s.username).slice(0,1).toUpperCase()}</span>
        <span className="grow">{s.full_name||s.username}<small>{s.username}</small></span>
        <span className={s.attempts?'tag':'tag neutral'}>{s.attempts?s.attempts+' evaluasi':'Belum mulai'}</span><ChevronDown size={16}/></summary>
      <div className="account-info"><p>{s.temporary?'Menunggu penggantian kata sandi':'Akun aktif'}</p>
        <details><summary><KeyRound size={15}/> Atur ulang akses</summary>
          <p>Tindakan ini mengakhiri sesi murid dan mengganti kata sandinya.</p><StudentForm id={s.id}/></details></div>
    </details>)}
  </section>
}
