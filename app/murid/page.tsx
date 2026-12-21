import DecisionPath from '../decision-path'
import Reading from './reading'
import {classroom} from '../../lib/classroom'
import {db} from '../../lib/db'
import {logout} from '../actions'
import {begin,finish,join} from './actions'
import type {Question} from '../../src/quiz'
import type {Lesson} from '../../src/course'

type Query={lesson?:string,quiz?:string,result?:string,error?:string}
type Review={prompt:string,answer:string[],credit:number,feedback?:string,explanation:string}
export default async function Student({searchParams}:{searchParams:Promise<Query>}){
  const query=await searchParams
  const {user,config,owner,teacher,fingerprint}=await classroom()
  const {lessons,topic}=config.course
  const history=(await db.query(`SELECT id,report->>'title' AS title,report->>'score' AS score,submitted_at
    FROM student_attempts WHERE student_id=$1 AND owner_id=$2 AND submitted_at IS NOT NULL
    ORDER BY submitted_at DESC LIMIT 50`,[user.id,owner])).rows
  const attempt=(query.quiz||query.result)?(await db.query(`SELECT * FROM student_attempts
    WHERE student_id=$1 AND owner_id=$2 AND id::text=$3`,[user.id,owner,query.quiz||query.result])).rows[0]:null
  const lesson=lessons.find(l=>l.id===(attempt?.module_id??query.lesson))
  const report=attempt?.report
  const target=lessons.find(l=>l.id===report?.suggestion?.moduleId)
  const start=(l:Lesson)=>l.questions.length>0&&<form action={begin}>
    <input type="hidden" name="owner" value={owner}/><input type="hidden" name="lesson" value={l.id}/>
    <button className="primary">Kerjakan soal</button></form>
  return <div className="student">
    <header><a href="/murid">Raisa / Murid</a><div className="row">

      <form action={logout}><button>Keluar</button></form></div></header>
    <main>
      <small>{user.full_name||user.username} · {teacher?'Kelas '+teacher:'Kelas bawaan'}</small>
      {query.error&&<p role="alert">{query.error==='code'?'Kode kelas tidak ditemukan.':query.error==='answer'?'Lengkapi semua jawaban dengan format yang sesuai.':'Kelas atau soal berubah. Buka kembali materi.'}</p>}
      {report?<><h1>Hasil evaluasi</h1>
        <section className="panel pad"><h2>{report.title}</h2>
          <div className="score">{report.score} / 100</div><p>{report.correct} dari {report.total} jawaban benar penuh</p></section>
        <section className="panel pad"><h2>Jalur pohon keputusan</h2>
          <DecisionPath decision={report.decision}/>
          <small>Rekomendasi submateri</small>
          <h2>{report.decision.focus??report.suggestion?.title}</h2>
          <p className="lines">{report.suggestion?.reason}</p>
          {target&&<a href={'/murid?lesson='+target.id}>Buka {target.title}</a>}</section>
        {report.review.length>0&&<section className="panel pad"><h2>Pembahasan</h2>{report.review.map((item:Review,i:number)=>
          <details key={i}><summary>{item.prompt}</summary><p>Jawabanmu: {item.answer.join(', ')}</p><b>{item.credit===1?'Benar':item.credit>0?'Sebagian benar':'Salah'}</b>
          {item.feedback&&<p className="lines">{item.feedback}</p>}
          {item.explanation&&<p className="lines">{item.explanation}</p>}</details>)}</section>}
        {lesson&&<a href={'/murid?lesson='+lesson.id}>Baca kembali sebelum mengulang</a>}</>:query.quiz?
        attempt&&lesson&&attempt.fingerprint===fingerprint?
        <form action={finish} className="paper"><h1>{lesson.title}</h1>
          <a href={'/murid?lesson='+lesson.id} target="_blank" rel="noopener">Buka bacaan di tab baru</a>
          <input type="hidden" name="quiz" value={attempt.id}/>
          {(attempt.questions as Question[]).map((q,i)=><fieldset className="panel pad" key={q.id}>
            <legend>{i+1}. {q.prompt}</legend>
            {q.options.length?q.options.map(v=><label className="choice" key={v}>
              <input type={q.kind==='multi'?'checkbox':'radio'} name={'q-'+q.id} value={v} required={q.kind==='single'}/>{v}</label>):
            <input name={'q-'+q.id} aria-label={q.prompt} required maxLength={1000} inputMode={q.kind==='number'?'decimal':'text'}/>}
          </fieldset>)}
          <button className="primary">Kirim jawaban</button>
        </form>:<p>Soal telah berubah atau sesi sudah ditutup. Buka materi kembali.</p>:
        lesson?<><h1>{lesson.title}</h1><Reading lesson={lesson}/>{start(lesson)}</>:<>
        <h1>{topic}</h1>
        {!user.teacher_id&&<form action={join} className="panel pad">
          <label>Kode kelas dari guru<input name="code" placeholder="Contoh K0001" required maxLength={36}/></label>
          <button>Gabung kelas</button></form>}
        <h2>Materi dan evaluasi</h2>
        {lessons.map((l,i)=><section key={l.id} className="panel pad">
          <small>Modul {i+1} · {l.questions.length} soal</small><h3>{l.title}</h3><p>{l.goal}</p>
          <div className="actions"><a href={'/murid?lesson='+l.id}>Baca materi</a></div>
        </section>)}
        <h2>Riwayat hasil</h2>
        {history.length===0?<p>Belum ada hasil</p>:history.map(h=><a className="panel pad between" key={h.id} href={'/murid?result='+h.id}>
          <span>{h.title}<small>{h.submitted_at.toLocaleString('id-ID',{timeZone:'Asia/Makassar'})} WITA</small></span><b>{h.score} / 100</b></a>)}
      </>}
      {(query.lesson||query.quiz||query.result)&&<p><a href="/murid">Kembali ke daftar materi</a></p>}
    </main>
  </div>
}
