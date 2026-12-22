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
  const rows=results?(await db.query(`SELECT t.id,t.student_id,t.module_id,t.archived_at,t.submitted_at,
    (t.fingerprint='sima-simulation-v1' OR COALESCE(t.report->>'simulation','false')='true') AS simulated,COALESCE(t.report-'review','{}'::jsonb) AS report
    FROM student_attempts t JOIN accounts a ON a.id=t.student_id
    WHERE t.owner_id=$1 AND a.teacher_id=$1 AND a.role='student' AND t.submitted_at IS NOT NULL
    ORDER BY t.submitted_at DESC`,[user.id])).rows:[]
  const completed=students.filter(s=>s.attempts)
  const stats=settings?null:await participation(students.map(s=>s.attempts))
  const active=rows.filter(r=>!r.archived_at)
  const submissions=active.filter(r=>!r.simulated)
  const participants=new Set(submissions.map(r=>r.student_id)).size
  const scores=submissions.filter(r=>Number.isFinite(r.report?.score))
  const pass=user.data.config.policy.pass
  const passed=scores.filter(r=>r.report.score>=(r.report.passMark??pass)).length
  const average=(list:typeof scores)=>list.length
    ?(list.reduce((sum,r)=>sum+r.report.score,0)/list.length).toLocaleString('id-ID',{maximumFractionDigits:2})
    :'Belum ada nilai'
  const modules=user.data.config.course.lessons.filter(l=>l.questions.length)
  const metrics=[
    ['Total murid',students.length,Users],['Sudah mengirim',participants,ClipboardCheck],['Belum mengirim',students.length-participants,Clock],
    ['Kuis terkirim',submissions.length,ClipboardCheck],['Rata-rata per kuis',average(scores),ChartNoAxesColumn],['Kuis tuntas',passed+' / '+scores.length,ClipboardCheck]
  ] as const
  return <div className="teacher">
    <Navbar role="teacher" name={user.username} active={settings?'Pengaturan':results?'Hasil Belajar':'Murid'}/>
    <main>
      {settings?<Workspace user={user}/>:<>
      <div className="page-intro"><small>{user.data.config.course.topic}</small>
        <h1>{results?'Hasil Belajar':'Kelola murid'}</h1>
        <p>{results?'Buka evaluasi untuk melihat nilai dan jalur keputusan setiap murid.':'Kelola akun dan pantau keikutsertaan murid dalam evaluasi.'}</p>
      </div>
      {results?<section aria-label="Dashboard kelas" style={{display:'grid',gap:16}}>
        <div className="between"><h2>Ringkasan kelas</h2><b className="tag">{rows.length} total evaluasi</b></div>
        <div className="figures" style={{gridTemplateColumns:'repeat(auto-fit,minmax(min(100%,260px),1fr))'}}>
          {metrics.map(([label,value,Icon])=><div key={label}><Icon/><span>{label}</span><b>{value}</b></div>)}
        </div>
        <div className="panel pad" style={{display:'grid',gap:16}}>
          <h2>Partisipasi per modul</h2>
          {modules.map(m=>{
            const entries=submissions.filter(r=>r.module_id===m.id)
            const count=new Set(entries.map(r=>r.student_id)).size
            const graded=scores.filter(r=>r.module_id===m.id)
            return <div key={m.id}>
              <b>{m.title}</b>
              <progress aria-label={m.title} style={{display:'block',width:'100%',margin:'6px 0',accentColor:'var(--accent)'}} max={students.length||1} value={count}/>
              <small>{count} dari {students.length} murid · {entries.length} kuis · Rata-rata {average(graded)}</small>
            </div>
          })}
          <p>Setiap pengiriman aktif dihitung satu kali. Murid yang mengulang tetap dihitung satu orang. Ketuntasan mengikuti batas saat kuis dikirim atau batas kelas saat ini jika tidak tersimpan.</p>
          <small>{submissions.length} kuis aktif · {active.length-submissions.length} simulasi aktif · {rows.length-active.length} arsip. Simulasi dan arsip hanya masuk riwayat.</small>
        </div>
      </section>:<div className="figures">
        <div><Users/><span>Total murid</span><b>{stats?.total}</b></div>
        <div><ClipboardCheck/><span>Sudah mengerjakan</span><b>{stats?.completed}</b></div>
        <div><Clock/><span>Belum mengerjakan</span><b>{stats?.pending}</b></div>
      </div>}
      {results?<div className="reports">
        {!completed.length&&<div className="panel blank"><ChartNoAxesColumn/><b>Belum ada hasil</b><p>Hasil akan muncul setelah murid mengirim jawaban.</p></div>}
        {completed.map(student=><section key={student.id} className="panel pad">
          <div className="row"><span className="avatar">{(student.full_name||student.username).slice(0,1).toUpperCase()}</span>
            <div className="grow"><h2>{student.full_name||student.username}</h2><small>{student.username}</small></div><span className="tag">{student.attempts} evaluasi</span></div>
          {rows.filter(row=>row.student_id===student.id).map(({id,report:r,submitted_at,simulated,archived_at})=>
            <details key={id}><summary><span className="report-grade">{r.score}/100</span>{archived_at?'[Arsip] ':''}{simulated&&!r.title?.startsWith('[SIMULASI]')?'[Simulasi] ':''}{r.title}<small>{r.decision?.focus||r.suggestion?.title||r.decision?.label?.title}</small></summary>
              <small>{submitted_at.toLocaleString('id-ID',{timeZone:'Asia/Makassar'})} WITA · {r.correct} dari {r.total} benar penuh</small>
              {r.engine&&<p>{r.passed?'Nilai memenuhi target guru':'Nilai di bawah target guru'} · Batas tuntas {r.passMark}</p>}
              {r.prediction&&<p>Kemampuan {r.prediction} · Percobaan {r.attempt} dari 3 · {r.canContinue?'Bisa lanjut':r.exhausted?'Percobaan habis':'Belajar ulang'}</p>}
              {r.decision&&(r.decision.steps?.length||typeof r.decision.details==='string')?<><h3>Jalur pohon keputusan</h3>
              <DecisionPath decision={r.decision}/>
              <b>{r.decision.label?.title}</b><p>{r.suggestion?.reason}</p>
              <p>Modul tujuan: {r.suggestion?.title}</p></>:<p>Jalur keputusan tidak tersedia.</p>}
            </details>)}
        </section>)}</div>:<div className="roster"><StudentForm/><Roster students={students}/></div>}
      </>}
    </main>
  </div>
}
