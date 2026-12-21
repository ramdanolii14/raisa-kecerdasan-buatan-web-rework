import type { State, Attempt } from './state.ts'
import { validAnswer, round } from './quiz.ts'
import { modeName } from './model.ts'

export const esc = (v:unknown) => String(v ?? '').replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
export const icon = (name:string, size=18) => `<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="#i${name}"/></svg>`
export const btn = (action:string,label:string,i='',style='',id='') =>
  `<button type="button" class="${style}" data-act="${action}" data-id="${esc(id)}">${i?icon(i):''}${esc(label)}</button>`
export const tool = (action:string,label:string,i:string,id='') =>
  `<button type="button" class="tool bare" title="${esc(label)}" aria-label="${esc(label)}" data-act="${action}" data-id="${esc(id)}">${icon(i)}</button>`
export const empty = (title:string,info:string,actions:string) =>
  `<div class="panel empty">${icon('BookOpen',34)}<h2>${esc(title)}</h2><p>${esc(info)}</p>${actions}</div>`
export const fmt = (v:number) => round(v,2).toLocaleString('id-ID',{maximumFractionDigits:2})
export const dateText=(a:Attempt)=>new Date(a.date).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'})
const num=(n:number)=>String(n+1).padStart(2,'0')
export const pages = [
  ['Beranda','House','Beranda'],['Materi Pembelajaran','BookOpen','Materi'],['Evaluasi','ClipboardList','Evaluasi'],
  ['Hasil Belajar','ChartNoAxesCombined','Hasil'],['Progres','History','Progres'],['Pengaturan','Settings','Atur']
] as const
export function shell(s:State,page:number,content:string) {
  const nav=pages.map(([name,i,short],n)=>`<button type="button" data-act="nav" data-id="${n}" aria-label="${name}" ${n===page?'aria-current="page"':''}>
    ${icon(i,20)}<span>${name}</span><small>${short}</small></button>`).join('')
  return `<aside>
    <div class="brand"><b>${icon('Layers3',23)}</b><div>Raisa<small>Ruang Belajar Adaptif</small></div></div>
    <nav aria-label="Navigasi utama">${nav}</nav>
  </aside>
  <div class="workspace">
    <header><div class="row"><span class="mobilebrand">${icon('Layers3',23)} Raisa</span><span class="desk">${pages[page][0]}</span></div>
      <div class="row"><button type="button" class="bare status" data-act="model">${icon('SlidersHorizontal',16)}<span>${esc(modeName(s.config.setup))}</span></button>
      ${tool('theme','Ganti tema',document.documentElement.dataset.theme==='dark'?'Sun':'Moon')}<button type="button" data-act="logout">Keluar</button></div>
    </header><main tabindex="-1">${content}</main></div>`
}
export const completed = (s:State,id:string)=>s.history.some(a=>a.moduleId===id && a.result.passed)
export const current = (s:State)=>s.config.course.lessons.find(l=>l.id===s.current) ?? s.config.course.lessons[0]
export function list(s:State,quiz=false) {
  return `<section class="panel modules">${s.config.course.lessons.map((l,n)=>{
    const done=completed(s,l.id), draft=s.draft?.moduleId===l.id
    const label=draft?'Sedang dikerjakan':done?'Tuntas':s.read.includes(l.id)?'Sudah dibaca':''
    const type:Record<string,string>={diagnostik:'ClipboardList','konsep-web':'BookOpen','praktik-apache':'CodeXml','multi-domain':'Combine'}
    return `<button type="button" class="module" data-act="${quiz?'start':'read'}" data-id="${l.id}">
      <span class="tile">${icon(type[l.id]??'BookOpen',22)}</span>
      <span class="grow"><strong>${esc(l.title)}</strong><small>Modul ${num(n)}<i>·</i>${l.questions.length} soal${label?'<i>·</i>'+label:''}</small></span>
      ${icon(done?'CircleCheck':'ChevronRight',19)}</button>`
  }).join('')}</section>`
}
function stats(s:State,link=true) {
  const total=s.config.course.lessons.length, done=s.config.course.lessons.filter(l=>completed(s,l.id)).length
  const pc=Math.round(100*done/total)
  const avg=s.history.length?fmt(s.history.reduce((sum,a)=>sum+a.result.score,0)/s.history.length):'Belum ada'
  return `<section class="panel stats"><div class="meter">
    <svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="53"/><circle class="filled" pathLength="100" stroke-dasharray="${pc} 100" cx="60" cy="60" r="53"/></svg>
    <strong>${pc}<small>%</small></strong></div>
    <b>${done} dari ${total} modul tuntas</b>
    <div class="between"><span>Evaluasi</span><strong>${s.history.length} kali</strong></div>
    <div class="between"><span>Rata-rata nilai</span><strong>${avg}</strong></div>
    ${link?btn('nav','Lihat progres','ArrowRight','flip soft','4'):''}</section>`
}

export function home(s:State) {
  const {course:c}=s.config
  const context=[c.level,c.school,c.curriculum].filter(Boolean).join(' · ')
  const next=s.history[0]?.suggestion
  const resume=s.draft||s.read.length||s.history.length||s.current!==c.lessons[0].id
  const id=s.draft?.moduleId ?? (next && c.lessons.some(l=>l.id===next.moduleId)?next.moduleId:s.current)
  const action=s.draft?'resume':!resume?'start':next?.action==='quiz' && next.moduleId===id?'start':'read'
  return `<div class="intro"><h1>Selamat datang${resume?' kembali':''}!</h1>
    <p>${context?esc(context):resume?'Lanjutkan dari langkah belajarmu yang terakhir.':'Jawab asesmen awal. Hasil rekomendasi menentukan paket belajar berikutnya.'}</p></div>
    <section class="hero">
      <div class="heroCopy"><div class="kicker">${icon('GraduationCap',18)} ${c.lessons.length} modul <i>·</i> ${c.lessons.reduce((n,l)=>n+l.questions.length,0)} soal</div>
      <h2>${esc(c.topic)}</h2><p>${esc(c.description)}</p>
      ${btn(action,s.draft?'Lanjutkan evaluasi':!resume?'Mulai asesmen awal':'Lanjutkan belajar','ArrowRight','flip light',id)}</div>
      ${c.topic.toLowerCase()==='web server'?'<div class="art" aria-hidden="true"></div>':''}
    </section>
    <div class="homegrid"><div><div class="sectionhead"><h2>Modul pembelajaran</h2>${btn('nav','Lihat semua','ArrowUpRight','bare flip small','1')}</div>
      ${list(s)}</div><div><div class="sectionhead"><h2>Progres belajar</h2></div>${stats(s)}</div></div>`
}

export function reading(s:State) {
  const l=current(s), lessons=s.config.course.lessons, n=lessons.indexOf(l)
  return `<div class="between">${btn('nav','Semua materi','ArrowLeft','bare','1')}
    <span class="muted">Modul ${n+1} dari ${lessons.length}</span></div>
    <article class="panel pad reading"><h1>${esc(l.title)}</h1>
      <div class="callout">${icon('Target',22)}<p>${esc(l.goal)}</p></div>
      ${l.body.split(/\n\n+/).map(p=>`<p>${esc(p)}</p>`).join('')}
      ${l.example?`<h2>Contoh</h2><pre>${esc(l.example)}</pre>`:''}
      <h2>Ringkasan</h2><p>${esc(l.summary)}</p>
      <details><summary>Sumber bacaan</summary><p class="lines">${esc(l.source)}</p></details>
      <div class="actions">${btn('mark',s.read.includes(l.id)?'Sudah dibaca':'Tandai sudah dibaca','BookOpenCheck','',l.id)}
      ${l.questions.length?btn('start',s.draft?.moduleId===l.id?'Lanjutkan evaluasi':'Mulai evaluasi','ArrowRight','primary flip',l.id):'<p>Belum ada soal untuk modul ini.</p>'}</div>
    </article>
    <div class="between">${n?btn('read','Sebelumnya','ChevronLeft','bare',lessons[n-1].id):'<span></span>'}
    ${n<lessons.length-1?btn('read','Modul berikutnya','ChevronRight','bare flip',lessons[n+1].id):''}</div>`
}
export const typeNames={single:'Pilihan tunggal',multi:'Pilih beberapa',text:'Isian singkat',number:'Jawaban angka'}
export function quizPage(s:State) {
  const d=s.draft
  if (!d) return `<h1>Pilih evaluasi</h1><p>Jawaban disimpan selama kamu mengerjakan soal. Batas tuntas saat ini ${fmt(s.config.policy.pass)}.</p>${list(s,true)}`
  const q=d.questions[d.index], answer=d.responses[q.id]??[], p=s.config.policy
  const l=s.config.course.lessons.find(l=>l.id===d.moduleId)!
  const choices=q.options.map((v,n)=>`<label class="choice">
    <input type="${q.kind==='single'?'radio':'checkbox'}" name="answer" value="${n}" ${answer.includes(v)?'checked':''}>
    <span>${esc(v)}</span></label>`).join('')
  return `<div class="between"><h1>${esc(l.title)}</h1>${btn('pause','Jeda','History','bare')}</div>
    <section class="panel pad quiz"><div class="between"><b>Soal ${d.index+1} dari ${d.questions.length}</b>
    <span>${typeNames[q.kind]} · Bobot ${fmt(p.method==='equal'?1:q.weight)}</span></div>
    <progress value="${d.index+1}" max="${d.questions.length}"></progress>
    <fieldset><legend>${esc(q.prompt)}</legend>
    ${choices||`<label>${q.kind==='number'?'Masukkan angka. Toleransi ' + fmt(q.tolerance):q.exact?'Huruf besar dan kecil dibedakan':'Ketik jawabanmu'}
    <input name="answer" type="text" maxlength="1000" ${q.kind==='number'?'inputmode="decimal"':''} autocomplete="off" value="${esc(answer[0])}"></label>`}</fieldset>
    <small>${p.penalty?'Jawaban salah mengurangi '+p.penalty+'% dari bobot soal. ':''}${q.kind==='multi'&&p.partial?'Nilai parsial aktif. ':''}Jawaban tersimpan otomatis.</small>
    <div class="positions">${d.questions.map((item,i)=>`<button data-act="step" data-id="${i}" aria-label="Soal ${i+1}" class="${i===d.index?'primary':validAnswer(item,d.responses[item.id])?'soft':''}">${i+1}</button>`).join('')}</div>
    <div class="between">${d.index?btn('step','Sebelumnya','ChevronLeft','',String(d.index-1)):'<span></span>'}
    ${d.index+1===d.questions.length?btn('submit','Kirim jawaban','Check','primary'):btn('step','Berikutnya','ChevronRight','primary flip',String(d.index+1))}</div></section>`
}

export function results(s:State,n:number) {
  const a=s.history[n]
  if (!a) return empty('Belum ada hasil','Selesaikan satu evaluasi untuk melihat nilai dan rekomendasi.',btn('nav','Buka evaluasi','ClipboardList','primary','2'))
  const {result:r,decision:d,suggestion:rec,policy:p}=a
  const dest=s.config.course.lessons.find(l=>l.id===rec?.moduleId)
  const original=s.config.course.lessons.find(l=>l.id===a.moduleId)
  return `<h1>${esc(a.title)}</h1><p>${dateText(a)}</p>
    <div class="columns"><section class="panel pad"><h2>Nilai evaluasi</h2><div class="score">${fmt(r.score)} <small>/ 100</small></div>
    <strong>${r.passed?'Tuntas':'Perlu penguatan'}</strong><p>${r.correct} dari ${r.total} benar penuh · Batas ${fmt(p.pass)}</p>
    <details><summary>Perhitungan nilai</summary><p>${fmt(r.points)} ÷ ${fmt(r.max)} × 100, minimal 0. Pembulatan ${p.decimals} desimal.</p>
    <p>Bobot ${p.method==='equal'?'sama':'per soal'} · Penalti ${p.penalty}% · Parsial ${p.partial?'aktif':'nonaktif'}</p></details></section>
    <section class="panel pad"><h2>${a.rules?(d.name==='Pohon keputusan topik' ? 'Pohon keputusan topik' : 'Aturan nilai'):d.demo?'Prediksi demo sintetis':'Prediksi model impor'}</h2>
    ${d.error?`<p class="danger">${esc(d.error)} Prediksi tidak tersedia. Periksa model dan ulangi evaluasi.</p>${btn('model','Periksa model','Settings')}`:
    `<h3>${esc(d.label?.title)}</h3>${a.rules?'':`<p>${esc(d.name)} · Label <b>${esc(d.label?.value)}</b></p>
    <small>${d.demo?'Data sintetis untuk pengujian. Model Tugas 4 belum digunakan.':'Prediksi adalah estimasi berdasarkan masukan saat ini.'}</small>`}
    <p class="lines">${esc(d.details)}</p>`}</section></div>
    <section class="panel pad"><h2>Tugas pilihan rekomendasi</h2>
    ${rec&&dest&&(rec.action==='read'||dest.questions.length)?`<h3>${esc(dest.title)}</h3><p>${esc(rec.reason)}</p>
    ${btn(rec.action==='quiz'?'start':'read',rec.action==='quiz'?'Kerjakan latihan':d.label?.target==='practice'?'Lihat petunjuk tugas':'Baca materi pilihan','ArrowRight','primary flip',dest.id)}`:'<p>Rekomendasi belum tersedia. Pilih materi secara manual.</p>'}
    ${original?.questions.length?btn('start','Ulangi evaluasi','RotateCcw','bare',a.moduleId):btn('nav','Semua materi','BookOpen','bare','1')}</section>
    ${p.review?`<h2>Pembahasan jawaban</h2>${r.rows.map(({q,answer,points,weight,credit},i)=>`<details class="panel review"><summary>${i+1}. ${esc(q.prompt)}</summary>
      <strong>${credit===1?'Benar':credit?'Sebagian benar':'Perlu ditinjau'} · ${fmt(points)} / ${fmt(weight)} poin</strong>
      <p>Jawabanmu <b>${esc(answer.join(', '))}</b><br>Kunci <b>${esc(q.keys.join(' / '))}</b></p><p>${esc(q.explanation)}</p></details>`).join('')}`:''}`
}

export function progress(s:State) {
  return `<h1>Progres belajar</h1><p>Modul tuntas setelah kamu mencapai batas nilai pada evaluasi.</p>
    <div class="homegrid"><div>${list(s)}</div>${stats(s,false)}</div>
    <h2>Riwayat evaluasi</h2><section class="panel modules">${s.history.map((a,n)=>`<button class="module" data-act="result" data-id="${n}">
      <span class="grow"><strong>${esc(a.title)}</strong><small>${dateText(a)} · ${esc(a.decision.label?.title||'Tanpa prediksi')}</small></span>
      <strong>${fmt(a.result.score)}</strong>${icon('ChevronRight')}</button>`).join('')||'<p class="pad">Belum ada evaluasi yang dikirim.</p>'}</section>`
}
