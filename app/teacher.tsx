import {db} from '../lib/db'
import {StudentForm} from './accounts'
import {logout} from './actions'
import Workspace from './workspace'
import type {State} from '../src/state'

type User={id:string,username:string,revision:number,data:State,room_code:string}
export default async function Teacher({user,view}:{user:User,view:string}){
  const settings=view==='settings',results=view==='results'
  const students=(await db.query(`SELECT a.id,a.username,a.full_name,a.temporary,
      count(t.id)::int AS attempts FROM accounts a LEFT JOIN student_attempts t
      ON t.student_id=a.id AND t.owner_id=$1 AND t.submitted_at IS NOT NULL
      WHERE a.teacher_id=$1 AND a.role='student' GROUP BY a.id ORDER BY a.full_name,a.username`,[user.id])).rows
  const rows=results?(await db.query(`SELECT t.id,t.student_id,t.submitted_at,t.report-'review' AS report
    FROM student_attempts t JOIN accounts a ON a.id=t.student_id
    WHERE t.owner_id=$1 AND a.teacher_id=$1 AND a.role='student' AND t.submitted_at IS NOT NULL
    ORDER BY t.submitted_at DESC`,[user.id])).rows:[]
  const completed=students.filter(s=>s.attempts)
  return <div className="teacher">
    <header><strong>Raisa / Guru</strong><div className="row"><span>{user.username}</span><form action={logout}><button>Keluar</button></form></div></header>
    <main>
      <div className="between"><div><small>Kode kelas</small><strong className="room">{user.room_code}</strong></div>
        <div>{completed.length} dari {students.length} murid sudah mengerjakan</div></div>
      <div className="tabs">
        <a className={!results&&!settings?'active':''} href="/">Murid</a>
        <a className={results?'active':''} href="/?view=results">Hasil Belajar</a>
        <a className={settings?'active':''} href="/?view=settings">Pengaturan</a>
      </div>
      {settings?<Workspace user={user}/>:results?<><h1>Hasil Belajar</h1>
        {!completed.length&&<p>Belum ada murid yang mengirim jawaban.</p>}
        {completed.map(student=><section key={student.id} className="panel pad">
          <h2>{student.full_name||student.username}</h2><small>{student.username} · {student.attempts} evaluasi</small>
          {rows.filter(row=>row.student_id===student.id).map(({id,report:r,submitted_at})=>
            <details key={id}><summary>{r.title} · {r.score}/100 · {r.decision.focus||r.suggestion?.title||r.decision.label.title}</summary>
              <small>{submitted_at.toLocaleString('id-ID',{timeZone:'Asia/Makassar'})} WITA · {r.correct} dari {r.total} benar penuh</small>
              <h3>Jalur pohon keputusan</h3>
              <ol>{r.decision.details.split('\n').map((step:string,i:number)=><li key={i}>{step}</li>)}</ol>
              <b>{r.decision.label.title}</b><p>{r.suggestion?.reason}</p>
              <p>Modul tujuan: {r.suggestion?.title}</p>
            </details>)}
        </section>)}</>:<>
        <h1>Murid</h1><div className="roster"><StudentForm/>
          <section className="panel pad"><h2>Daftar murid</h2>
          {!students.length&&<p>Buat akun pertama untuk kelas ini.</p>}
          {students.map(s=><details key={s.id}><summary>{s.full_name||s.username} · {s.username}</summary>
            <p>{s.temporary?'Menunggu penggantian kata sandi':'Aktif'} · {s.attempts} evaluasi</p>
            <details><summary>Atur ulang akses</summary><p>Tindakan ini mengakhiri sesi murid dan mengganti kata sandinya.</p><StudentForm id={s.id}/></details>
          </details>)}</section></div></>}
    </main>
  </div>
}
