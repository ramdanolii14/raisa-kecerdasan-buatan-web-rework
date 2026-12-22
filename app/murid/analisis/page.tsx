import {ArrowRight,BookOpen,ChartColumn,Layers,Target} from 'lucide-react'
import Navbar from '../../navbar'
import {classroom} from '../../../lib/classroom'
import {db} from '../../../lib/db'
import {studyPlan} from '../../../lib/engine'
import ScoreChart from './chart'

export default async function Analysis(){
  const {user,owner,config}=await classroom()
  const modules=config.course.lessons.filter(l=>l.questions.length).map(({id,title})=>({id,title}))
  const {rows}=await db.query(`SELECT DISTINCT ON (module_id) module_id,id,report-'review' AS report
    FROM student_attempts WHERE student_id=$1 AND owner_id=$2 AND submitted_at IS NOT NULL
    AND archived_at IS NULL AND module_id=ANY($3::text[])
    ORDER BY module_id,submitted_at DESC,id DESC`,[user.id,owner,modules.map(m=>m.id)])
  const {items,completed,average}=await studyPlan(modules,Object.fromEntries(rows.map(r=>[r.module_id,r])))
  const category=average===null?null:average<60?'Rendah':average<80?'Sedang':'Tinggi'
  const ranked=items.filter(m=>m.priority!==null).sort((a,b)=>a.priority!-b.priority!)
  const missing=items.find(m=>m.score===null)
  return <div className="student">
    <Navbar role="student" active="Analisis" name={user.full_name||user.username}/>
    <main className="overview analysis">
      <div className="page-intro"><small>{config.course.topic}</small><h1>Analisis belajar</h1>
        <p>Kategori mengikuti rata-rata nilai terakhir dari modul yang sudah dikerjakan. Decision Tree memprediksi kemampuan per modul dari nilai dan jumlah jawaban benar penuh.</p>
      </div>
      {completed===0?<section className="panel blank">
        <ChartColumn size={36}/><h2>Belum ada hasil evaluasi</h2>
        <p>{missing?'Kerjakan kuis untuk melihat grafik nilai dan saran belajar.':'Belum ada modul dengan soal.'}</p>
        {missing&&<a href={'/murid?lesson='+missing.moduleId}>Baca {missing.title}</a>}
      </section>:<>
        <div className="figures">
          <div><BookOpen/><span>Modul dikerjakan</span><b>{completed} / {items.length}</b></div>
          <div><ChartColumn/><span>Rata-rata nilai</span><b>{average?.toLocaleString('id-ID')}</b></div>
          <div><Layers/><span>Kategori</span><b>{category}</b></div>
        </div>
        <section className="panel analysis-panel">
          <h2>Nilai dan prediksi kemampuan</h2>
          <div className="analysis-comparison">
            <div>
              <ScoreChart data={items.map(({number,title,score,prediction})=>({number,title,score,prediction}))}/>
              <div className="chart-key"><span>Rendah &lt; 60</span><span>Sedang 60 hingga &lt; 80</span><span>Tinggi ≥ 80</span></div>
            </div>
            <ol className="analysis-modules">{items.map(m=><li key={m.moduleId}>
              <a href={m.resultId?'/murid?result='+m.resultId:'/murid?lesson='+m.moduleId}>
                <span className="module-index">{m.number}</span>
                <span className="grow">{m.title}<small>{m.score===null?'Belum dikerjakan':
                  m.prediction+' · Nilai '+m.score.toLocaleString('id-ID')+' · '+m.correct+' dari '+m.total+' benar penuh'}</small></span>
                <ArrowRight size={16}/>
              </a>
            </li>)}</ol>
          </div>
          {missing&&<p className="analysis-note">Modul yang belum dikerjakan belum masuk rata-rata dan urutan prioritas. <a href={'/murid?lesson='+missing.moduleId}>Baca {missing.title}</a></p>}
        </section>
        <section className="study-priorities">
          <h2 className="row"><Target size={21}/>Prioritas penguatan</h2>
          {ranked.length>0?<p>Mulai dari kategori kemampuan terendah, lalu nilai terendah. Jika sama, ikuti urutan modul guru. Submateri mengikuti urutan soal guru.</p>:
            <p>Semua jawaban yang sudah dinilai benar penuh.</p>}
          {ranked.map(m=><article key={m.moduleId} className="analysis-panel panel">
            <div className="row"><span className="tag">Prioritas {m.priority}</span><small>Modul {m.number} · {m.prediction} · Nilai {m.score?.toLocaleString('id-ID')}</small></div>
            <h3>{m.gaps[0]?.topic||m.title}</h3>
            <p>{m.reading||'Tinjau kembali jawaban yang belum benar penuh pada hasil evaluasi.'}</p>
            {m.gaps.length>1&&<details><summary>Submateri lain yang perlu diperkuat ({m.gaps.length-1})</summary>
              <ul>{m.gaps.slice(1).map((gap,i)=><li key={i}>{gap.topic}{gap.credit?' (sebagian benar)':''}</li>)}</ul>
            </details>}
            {m.exhausted&&<p>Kesempatan kuis sudah habis. Diskusikan bagian ini dengan guru.</p>}
            <div className="row"><a href={'/murid?lesson='+m.moduleId}>Baca {m.title}</a><a href={'/murid?result='+m.resultId}>Lihat hasil</a></div>
          </article>)}
          {items.filter(m=>m.pending).map(m=><p key={m.moduleId}>Belum diujikan di modul {m.number}. <a href={'/murid?lesson='+m.moduleId}>{m.pending}</a></p>)}
        </section>
      </>}
    </main>
  </div>
}
