'use client'
import {useRef,useState} from 'react'
import {RotateCcw,TriangleAlert} from 'lucide-react'
import {resetProgress} from './actions'

export default function Reset({owner,student}:{owner:string,student:string}){
  const dialog=useRef<HTMLDialogElement>(null)
  const [value,setValue]=useState('')
  return <>
    <button className="reset-open" onClick={()=>{setValue('');dialog.current?.showModal()}}>
      <RotateCcw size={16}/>Reset progres
    </button>
    <dialog className="reset-dialog" ref={dialog} aria-labelledby="reset-title">
      <form action={resetProgress}>
        <TriangleAlert size={28}/>
        <h2 id="reset-title">Mulai kembali dari awal?</h2>
        <p>Semua hasil kelas ini akan hilang dari riwayatmu. Kuis yang sedang dikerjakan akan dibatalkan. Guru tetap dapat melihat hasil yang sudah dikirim.</p>
        <input type="hidden" name="student" value={student}/>
        <input type="hidden" name="owner" value={owner}/>
        <label>Ketik RESET untuk melanjutkan
          <input name="confirmation" value={value} autoComplete="off" required pattern="RESET"
            onChange={event=>setValue(event.target.value)}/>
        </label>
        <div className="actions">
          <button type="button" autoFocus onClick={()=>dialog.current?.close()}>Batal</button>
          <button className="reset-confirm" disabled={value!=='RESET'}>Konfirmasi reset</button>
        </div>
      </form>
    </dialog>
  </>
}
