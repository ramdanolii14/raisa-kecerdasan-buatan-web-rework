import DecisionPath from './decision-path'
import {participation} from '../lib/engine'
import {db} from '../lib/db'
import {StudentForm} from './accounts'
import Navbar from './navbar'
import Roster from './roster'
import {Users,ClipboardCheck,Clock,ChartNoAxesColumn} from 'lucide-react'
import Workspace from './workspace'
import type {State} from '../src/state'

type User={id:string,username:string,revision:number,data:State}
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
  const stats=settings?null:await participation(students.map(s=>s.attempts))
  return <div className="teacher">
    <Navbar role="teacher" name={user.username} active={settings?'Pengaturan':results?'Hasil Belajar':'Murid'}/>
    <main>
      {settings?<Workspace user={user}/>:<>
      <div className="page-intro"><small>{user.data.config.course.topic}</small>
        <h1>{results?'Hasil Belajar':'Kelola murid'}</h1>
        <p>{results?'Buka evaluasi untuk melihat nilai dan jalur keputusan setiap murid.':'Kelola akun dan pantau keikutsertaan murid dalam evaluasi.'}</p>
      </div>
      <div className="figures">
        <div><Users/><span>Total murid</span><b>{stats?.total}</b></div>
        <div><ClipboardCheck/><span>Sudah mengerjakan</span><b>{stats?.completed}</b></div>
        <div><Clock/><span>Belum mengerjakan</span><b>{stats?.pending}</b></div>
      </div>
      {results?<div className="reports">
        {!completed.length&&<div className="panel blank"><ChartNoAxesColumn/><b>Belum ada hasil</b><p>Hasil akan muncul setelah murid mengirim jawaban.</p></div>}
        {completed.map(student=><section key={student.id} className="panel pad">
          <div className="row"><span className="avatar">{(student.full_name||student.username).slice(0,1).toUpperCase()}</span>
            <div className="grow"><h2>{student.full_name||student.username}</h2><small>{student.username}</small></div><span className="tag">{student.attempts} evaluasi</span></div>
          {rows.filter(row=>row.student_id===student.id).map(({id,report:r,submitted_at})=>
            <details key={id}><summary><span className="report-grade">{r.score}/100</span>{r.title}<small>{r.decision.focus||r.suggestion?.title||r.decision.label.title}</small></summary>
              <small>{submitted_at.toLocaleString('id-ID',{timeZone:'Asia/Makassar'})} WITA · {r.correct} dari {r.total} benar penuh</small>
              {r.engine&&<p>{r.passed?'Nilai memenuhi target guru':'Nilai di bawah target guru'} · Batas tuntas {r.passMark}</p>}
              {r.prediction&&<p>Kemampuan {r.prediction} · Percobaan {r.attempt} dari 3 · {r.canContinue?'Bisa lanjut':r.exhausted?'Percobaan habis':'Belajar ulang'}</p>}
              <h3>Jalur pohon keputusan</h3>
              <DecisionPath decision={r.decision}/>
              <b>{r.decision.label.title}</b><p>{r.suggestion?.reason}</p>
              <p>Modul tujuan: {r.suggestion?.title}</p>
            </details>)}
        </section>)}</div>:<div className="roster"><StudentForm/><Roster students={students}/></div>}
      </>}
    </main>
  </div>
}
