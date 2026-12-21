import DecisionPath from '../decision-path'
import Reading from './reading'
import {progress as calculateProgress} from '../../lib/engine'
import {latestQuiz} from '../../lib/attempts'
import {classroom} from '../../lib/classroom'
import {db} from '../../lib/db'
import Navbar from '../navbar'
import Reset from './reset'
import {BookOpen,ArrowRight,CircleCheck,History,ClipboardList,Network,Server,Layers,Monitor} from 'lucide-react'
import {begin,finish,join,reviewed} from './actions'
import type {Question} from '../../src/quiz'
import type {Lesson} from '../../src/course'

type Query={view?:string,reset?:string,lesson?:string,quiz?:string,result?:string,error?:string}
type Review={prompt:string,answer:string[],credit:number,feedback?:string,explanation:string}
export default async function Student({searchParams}:{searchParams:Promise<Query>}){
  const query=await searchParams
  const {user,config,owner,teacher,fingerprint}=await classroom()
  const {lessons,topic}=config.course
  const showHistory=query.view==='history'
  const progress=(await db.query(`SELECT DISTINCT ON(module_id) module_id,report->>'prediction' AS prediction FROM student_attempts
    WHERE student_id=$1 AND owner_id=$2 AND submitted_at IS NOT NULL AND archived_at IS NULL ORDER BY module_id,submitted_at DESC`,[user.id,owner])).rows
  const done=new Set(progress.map(p=>p.module_id))
  const history=(await db.query(`SELECT id,report->>'prediction' AS prediction,report->>'title' AS title,report->>'score' AS score,submitted_at
    FROM student_attempts WHERE student_id=$1 AND owner_id=$2 AND submitted_at IS NOT NULL AND archived_at IS NULL
    ORDER BY submitted_at DESC LIMIT 50`,[user.id,owner])).rows
  const attempt=(query.quiz||query.result)?(await db.query(`SELECT * FROM student_attempts
    WHERE student_id=$1 AND owner_id=$2 AND archived_at IS NULL AND id::text=$3`,[user.id,owner,query.quiz||query.result])).rows[0]:null
  const lesson=lessons.find(l=>l.id===(attempt?.module_id??query.lesson))
  const report=attempt?.report
  const overview=!showHistory&&!report&&!lesson
  const {count,total}=overview?await calculateProgress(lessons.filter(l=>l.questions.length).map(l=>l.id),[...done]):{count:0,total:0}
  const target=lessons.find(l=>l.id===report?.suggestion?.moduleId)
  const status=lesson&&!report?await latestQuiz(db,user.id,owner,lesson.id):null
  const next=lesson?lessons[lessons.indexOf(lesson)+1]:undefined
  const onward=next?<a href={'/murid?lesson='+next.id}>Lanjut ke {next.title}</a>:<p>Modul terakhir selesai.</p>
  const start=(l:Lesson)=>l.questions.length>0&&status&&<section className="panel pad">
    <h2>Evaluasi modul</h2>
    {status.canContinue?<><p>Kemampuan Tinggi. Evaluasi selesai.</p>{onward}</>:
      status.exhausted?<p>Tiga percobaan sudah digunakan. Diskusikan hasilmu dengan guru.</p>:
      status.needsReview?<form action={reviewed}>
        <p>Baca kembali materi sebelum membuka percobaan berikutnya.</p>
        <input type="hidden" name="lesson" value={l.id}/><input type="hidden" name="attempt" value={status.id}/>
        <button className="primary">Saya sudah belajar ulang</button>
      </form>:<form action={begin}>
    <p>Percobaan {status.attempts+1} dari 3. Raih kategori Tinggi untuk lanjut.</p>
    <input type="hidden" name="owner" value={owner}/><input type="hidden" name="lesson" value={l.id}/>
    <button className="primary"><ClipboardList size={18}/>Kerjakan soal</button></form>}</section>
  return <div className="student">
    <Navbar role="student" name={user.full_name||user.username} active={showHistory||report?'Riwayat':'Materi'}/>
    <main className={!query.lesson&&!query.quiz&&!report?'overview':''}>
      {query.error&&<p role="alert">{query.error==='locked'?'Evaluasi belum dapat dibuka. Periksa status di bawah materi.':query.error==='reset'?'Konfirmasi tidak sesuai. Progres tidak diubah.':query.error==='code'?'Kode kelas tidak ditemukan.':query.error==='answer'?'Lengkapi semua jawaban dengan format yang sesuai.':'Kelas atau soal berubah. Buka kembali materi.'}</p>}
      {showHistory?<><div className="between page-intro">
        <div><small>Evaluasi</small><h1>Riwayat hasil</h1></div>
        <Reset owner={owner} student={user.id}/></div>
        {query.reset==='done'&&<p className="success-note" role="status">Progres telah direset. Kamu bisa mulai dari awal.</p>}
        {history.length===0?<div className="panel blank"><History/><b>Belum ada hasil</b><a href="/murid">Buka materi</a></div>:
          <div className="panel timeline">{history.map(h=><a key={h.id} href={'/murid?result='+h.id}>
            <span className="avatar"><ClipboardList size={19}/></span><span className="grow">{h.title}{h.prediction&&' · '+h.prediction}<small>{h.submitted_at.toLocaleString('id-ID',{timeZone:'Asia/Makassar'})} WITA</small></span><b>{h.score} / 100</b><ArrowRight size={17}/></a>)}</div>}
        </>:report?<><h1>Hasil evaluasi</h1>
        <section className="panel pad result-head"><h2>{report.title}</h2>
          <div className="score">{report.score} / 100</div><p>{report.correct} dari {report.total} jawaban benar penuh</p>
          {report.engine&&<p>{report.passed?'Nilai memenuhi target guru':'Nilai di bawah target guru'} · Batas tuntas {report.passMark}</p>}</section>
        {report.prediction&&<section className="panel pad">
          <h2>Kemampuan {report.prediction}</h2>
          <p>Percobaan {report.attempt} dari 3 · {report.total-report.correct} jawaban belum benar penuh</p>
          {report.canContinue?onward:report.exhausted?<p>Percobaan habis. Diskusikan hasilmu dengan guru.</p>:
            <p>Pelajari kembali materi sebelum mencoba lagi.</p>}
        </section>}
        <section className="panel pad"><h2>Jalur pohon keputusan</h2>
          <DecisionPath decision={report.decision}/>
          <small>Rekomendasi submateri</small>
          <h2>{report.decision.focus??report.suggestion?.title}</h2>
          <p className="lines">{report.suggestion?.reason}</p>
          {target&&<a href={'/murid?lesson='+target.id}>Buka {target.title}</a>}</section>
        <p><a href="/murid/analisis" className="row"><Network size={17}/>Lihat prioritas belajar semua modul</a></p>
        {report.review.length>0&&<section className="panel pad"><h2>Pembahasan</h2>{report.review.map((item:Review,i:number)=>
          <details key={i}><summary>{item.prompt}</summary><p>Jawabanmu: {item.answer.join(', ')}</p><b>{item.credit===1?'Benar':item.credit>0?'Sebagian benar':'Salah'}</b>
          {item.feedback&&<p className="lines">{item.feedback}</p>}
          {item.explanation&&<p className="lines">{item.explanation}</p>}</details>)}</section>}
        {lesson&&<a href={'/murid?lesson='+lesson.id}>{report.canContinue||report.exhausted?'Baca kembali materi':'Baca kembali sebelum mengulang'}</a>}</>:query.quiz?
        attempt&&lesson&&status?.canOpen&&attempt.fingerprint===fingerprint?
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
        <section className="course-cover">
          <div><small>{teacher?'Kelas '+teacher:'Kelas mandiri'}</small><h1>{topic}</h1>
            <p>{count} dari {total} modul sudah dikerjakan</p>
            <progress aria-label="Progres modul" value={count} max={total||1}/></div>
          <div className="course-art" aria-hidden="true"><Server size={62}/><Network size={42}/></div>
        </section>
        {!user.teacher_id&&<form action={join} className="panel pad">
          <label>Kode kelas dari guru<input name="code" placeholder="Contoh K0001" required maxLength={36}/></label>
          <button>Gabung kelas</button></form>}
        <div className="between"><h2>Materi dan evaluasi</h2><a href="/murid?view=history" className="row"><History size={16}/>Riwayat hasil</a></div>
        <div className="course-grid">{lessons.map((l,i)=>{
          const Icon=[Monitor,BookOpen,Server,Layers][i%4]
          return <section key={l.id} className="panel course-card">
            <div className="row"><span className="avatar"><Icon size={20}/></span>
              <small className="grow">Modul {String(i+1).padStart(2,'0')}</small>
              {done.has(l.id)&&<span className="tag"><CircleCheck size={14}/>{progress.find(p=>p.module_id===l.id)?.prediction||'Dikerjakan'}</span>}</div>
            <h3>{l.title}</h3><p>{l.goal}</p>
            <div className="between"><small>{l.questions.length} soal</small><a aria-label="Baca materi" href={'/murid?lesson='+l.id}>Baca materi <ArrowRight size={16}/></a></div>
          </section>
        })}</div>
      </>}
      {(query.lesson||query.quiz||query.result)&&<p><a href="/murid">Kembali ke daftar materi</a></p>}
    </main>
  </div>
}
