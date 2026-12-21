'use client'
import {useEffect} from 'react'
import {mount} from '../src/app'
import type {State} from '../src/state'
import {save,logout} from './actions'

type User={class_code:string,id:string,username:string,revision:number,data:State}
export default function Workspace({user}:{user:User}){
  useEffect(()=>{
    const controller=new AbortController()
    const {signal}=controller
    let revision=user.revision
    let pending='',busy=false,failed=false
    const status=document.getElementById('sync')!
    async function flush(){
      if(busy||failed)return
      busy=true
      try{
        while(pending&&!signal.aborted){
          const raw=pending
          pending=''
          if(!await save(user.id,revision,raw)) throw Error()
          revision++
        }
        status.textContent='Tersimpan'
      }catch{
        failed=true
        status.textContent='Gagal menyimpan. Ekspor cadangan lalu muat ulang.'
        status.classList.add('failed')
      }finally{busy=false}
    }
    function persist(state:State){
      const raw=JSON.stringify(state)
      if(new Blob([raw]).size>4000000) throw Error('Batas 4 MB tercapai. Ekspor cadangan sebelum mereset progres.')
      pending=raw
      if(!failed) status.textContent='Menyimpan...'
      void flush()
    }
    window.addEventListener('beforeunload',event=>{
      if(busy||failed){event.preventDefault();event.returnValue=true}
    },{signal})
    const cleanup=mount(user.data,persist,async()=>{
      if(busy)throw Error('Tunggu sampai penyimpanan selesai.')
      if(failed&&!confirm('Perubahan belum tersimpan. Tetap keluar?'))return
      await logout()
    },signal)
    return ()=>{controller.abort();cleanup()}
  },[user])
  return <><div id="account"><span>{user.username}</span><small role="status" id="sync">Tersimpan</small></div>
    <div className="teacherbar"><a href="/murid">Pratinjau panel murid</a><details><summary>Kode kelas</summary><p>Bagikan kode ini kepada murid setelah perubahan tersimpan.</p><code>{user.class_code}</code></details></div>
    <div id="app"/><dialog aria-label="Raisa"/><div id="toast" role="status"/></>
}
