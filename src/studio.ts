import {destinations,subtopic,readingFor,feedbackFor} from './topic-tree.ts'
import { btn, esc, icon, tool, typeNames, empty } from './views.ts'
import type { State, Config } from './state.ts'
import type { Lesson } from './course.ts'
import type { Question, Policy } from './quiz.ts'
import { ensure, checkQuestion } from './quiz.ts'

export const tabs=['Materi','Bank soal','Penilaian','Pohon keputusan','Data & tema']
const opt=(v:string,text:string,selected:string)=>`<option value="${esc(v)}" ${selected===v?'selected':''}>${esc(text)}</option>`
const field=(name:string,title:string,value:unknown,max=120,required=true)=>
  `<label>${title}<input name="${name}" maxlength="${max}" value="${esc(value)}" ${required?'required':''}></label>`
const area=(name:string,title:string,value:unknown,rows=3,max=5000,required=true)=>
  `<label>${title}<textarea name="${name}" rows="${rows}" maxlength="${max}" ${required?'required':''}>${esc(value)}</textarea></label>`
const number=(name:string,title:string,value:number,min=0,max=100,step='any')=>
  `<label>${title}<input name="${name}" type="number" step="${step}" min="${min}" max="${max}" value="${value}" required></label>`
const toggle=(name:string,title:string,on:boolean)=>`<label class="toggle"><input type="checkbox" name="${name}" ${on?'checked':''}>${title}</label>`
const save=(title='Simpan perubahan')=>`<button type="submit" class="primary">${icon('Check')}${title}</button>`
const actions=(title:string)=>`<div class="actions">${btn('cancel','Batal')}${save(title)}</div>`
const selectLesson=(lessons:readonly Lesson[],id:string)=>`<label>Modul<select id="bankLesson">${lessons.map(l=>opt(l.id,l.title,id)).join('')}</select></label>`
const titles={remedial:'Penguatan',practice:'Praktik',advanced:'Tantangan'}
const defaults={remedial:'Materi penguatan',practice:'Tugas praktik',advanced:'Tantangan lanjutan'}

function editor(c:Config) {
  const {course:k}=c
  return `<section class="panel pad"><div class="between"><h2>Daftar modul</h2>${btn('lesson','Tambah modul','Plus','primary')}</div>
    ${k.lessons.map((l,n)=>`<div class="editrow"><span class="grow"><strong>${n+1}. ${esc(l.title)}</strong><small>${l.questions.length} soal</small></span>
    <div class="row">${n?tool('up','Naikkan modul','ArrowUp',l.id):''}${n<k.lessons.length-1?tool('down','Turunkan modul','ArrowDown',l.id):''}
    ${tool('lesson','Edit modul','Pencil',l.id)}${tool('questions','Kelola soal','ListChecks',l.id)}
    ${k.lessons.length>1?tool('removeLesson','Hapus modul','Trash2',l.id):''}</div></div>`).join('')}</section>
    <form data-form="course" class="panel pad"><h2>Identitas pembelajaran</h2>
    ${field('topic','Topik',k.topic,100)}${area('description','Deskripsi beranda',k.description,2,500)}
    ${field('level','Jenjang dan kelas (opsional)',k.level,120,false)}${field('school','Sekolah di Gorontalo (opsional)',k.school,120,false)}
    ${field('curriculum','Kurikulum (opsional)',k.curriculum,120,false)}${save()}</form>`
}
function bank(c:Config,l:Lesson) {
  return `<section class="panel pad"><div class="between"><h2>Bank soal</h2>${btn('question','Tambah soal','Plus','primary')}</div>
    ${selectLesson(c.course.lessons,l.id)}
    ${l.questions.map((q,n)=>`<div class="editrow"><span class="grow"><strong>${n+1}. ${esc(q.prompt)}</strong><small>${esc(subtopic(q))} · ${typeNames[q.kind]} · Bobot ${q.weight}</small></span>
    <div class="row">${n?tool('qUp','Naikkan soal','ArrowUp',q.id):''}${n<l.questions.length-1?tool('qDown','Turunkan soal','ArrowDown',q.id):''}
    ${tool('question','Edit soal','Pencil',q.id)}${tool('copyQ','Salin soal','Copy',q.id)}${tool('removeQ','Hapus soal','Trash2',q.id)}</div></div>`).join('')||'<p>Modul ini belum memiliki soal.</p>'}</section>`
}
function scoring(p:Policy) {
  return `<form data-form="policy" class="panel pad"><h2>Perhitungan nilai</h2>
    <p>Nilai = jumlah poin ÷ total bobot × 100, minimal 0. Jawaban benar mendapat seluruh bobot. Penalti mengurangi poin untuk jawaban tanpa kredit.</p>
    <div class="columns"><label>Metode<select name="method">${opt('weighted','Bobot tiap soal',p.method)}${opt('equal','Semua soal setara',p.method)}</select></label>
    ${number('penalty','Penalti salah (%)',p.penalty)}${number('decimals','Angka desimal',p.decimals,0,2,'1')}${number('pass','Nilai minimum tuntas',p.pass)}</div>
    ${toggle('partial','Nilai parsial untuk pilihan jamak',p.partial)}
    <small>Proporsi poin = (pilihan benar dikurangi pilihan keliru) ÷ jumlah kunci. Jika hasil nol atau negatif, penalti salah berlaku.</small>
    <h2>Prediksi kemampuan</h2>
    <p>Rendah untuk nilai di bawah 60, Sedang mulai 60 sampai di bawah 80, dan Tinggi mulai 80. Murid dapat lanjut saat mencapai Tinggi. Batas tuntas guru dinilai terpisah.</p>
    <p>Murid memiliki tiga percobaan per modul dan perlu belajar ulang sebelum mencoba lagi.</p>
    <h2>Penyajian kuis</h2>${number('limit','Maksimal soal per sesi (0 untuk semua)',p.limit,0,200,'1')}
    ${toggle('shuffle','Acak urutan soal',p.shuffle)}${toggle('mixOptions','Acak pilihan jawaban',p.mixOptions)}${toggle('review','Tampilkan kunci dan pembahasan setelah kuis',p.review)}
    ${save()}</form>`
}
export function treeView(c:Config,moduleIndex:number,index:number){
  const lesson=c.course.lessons[moduleIndex]
  const q=lesson.questions[index]
  if(!q)return empty('Belum ada soal','Tambahkan soal melalui Bank soal untuk melihat cabang keputusan.',btn('questions','Kelola soal','ListChecks','primary',lesson.id))
  const next=lesson.questions[index+1]
  const diagnostic=lesson.id==='diagnostik'
  const apache=diagnostic&&q.id==='d4'&&['d1','d2','d3'].every(id=>lesson.questions.some(item=>item.id===id))
  const destination=(route:typeof destinations[number])=>{
    const fixed=diagnostic&&c.setup.routes[route]
    return (fixed&&c.course.lessons.find(l=>l.id===fixed)?.title)||
      (route==='advanced'?c.course.lessons[moduleIndex+1]?.title:'')||lesson.title
  }
  return `<div class="tree-layout">
    <div class="tree-list" aria-label="Urutan soal">${lesson.questions.map((item,n)=>
      `<button type="button" data-act="node" data-id="${n}" aria-pressed="${n===index}"><span>${n+1}</span>${esc(subtopic(item).slice(0,90))}</button>`).join('')}</div>
    <div class="tree-map" aria-live="polite">
      <div class="node-prompt"><small>Soal ${index+1} dari ${lesson.questions.length}</small>
        <h3>${esc(subtopic(q))}</h3><p>${esc(q.prompt)}</p></div>
      <div class="branches">
        <section><b>${icon('CircleCheck')} Benar</b>
          <p class="lines">${esc(feedbackFor(q,1))}</p>
          ${next?btn('node','Lanjut ke soal '+(index+2),'ArrowRight','soft flip',String(index+1)):
            `<strong>Tujuan · ${esc(destination('advanced'))}</strong>`}</section>
        <section><b>${icon('CircleAlert')} Salah atau sebagian</b>
          <p class="lines">${esc(feedbackFor(q,0))}</p>
          <strong>${apache?'Praktik':'Penguatan'} · ${esc(destination(apache?'practice':'remedial'))}</strong>
          ${apache?'<small>Praktik jika d1, d2 dan d3 benar penuh. Jika tidak, gunakan penguatan.</small>':''}
          <details><summary>Bacaan rekomendasi</summary><p class="lines">${esc(readingFor(q)||lesson.summary)}</p></details>
        </section>
      </div>
    </div>
  </div>`
}
function treePanel(c:Config){
  const {setup:s,course:k}=c
  return `<form data-form="setup" class="tree-form">
    <section class="panel pad">
      <h2 class="row">${icon('Combine',22)} Pohon keputusan</h2>
      <p>Pilih soal untuk melihat kedua cabang. Urutan mengikuti bank soal. Pemeriksaan berhenti pada jawaban pertama yang belum benar penuh.</p>
      <label>Modul<select id="treeLesson">${k.lessons.map((l,i)=>opt(String(i),l.title+' ('+l.questions.length+' soal)','0')).join('')}</select></label>
      <div id="treeView">${treeView(c,0,0)}</div>
      <small>Tampilan ini menggunakan seluruh soal dan tujuan tersimpan. Jika hanya sebagian soal diujikan dan semuanya benar, murid tetap di modul ini untuk meninjau bagian yang belum diuji.</small>
    </section>
    <section class="panel pad"><h2>Tujuan asesmen awal</h2>
      <p>Atur modul yang dibuka untuk setiap hasil. Soal dan deskripsi tiap cabang bisa diubah di Bank soal.</p>
      <div class="routes">${destinations.map(d=>`<label>${titles[d]}<select name="${d}">${opt('',defaults[d],s.routes[d])}${k.lessons.filter(l=>d!=='practice'||l.questions.length).map(l=>opt(l.id,l.title,s.routes[d])).join('')}</select></label>`).join('')}</div>
      ${save('Simpan tujuan')}
    </section>
  </form>`
}
function dataPanel(s:State) {
  return `<section class="panel pad"><h2>Tampilan</h2><label>Tema<select id="theme">${opt('light','Terang',s.theme)}${opt('dark','Gelap',s.theme)}${opt('auto','Ikuti sistem',s.theme)}</select></label>
  <h2>Data akun</h2><p>Progres tersimpan di akun Anda. Tunggu status Tersimpan sebelum berpindah perangkat. Ekspor cadangan sebelum mengganti kelas.</p>
  <div class="actions">${btn('backup','Ekspor cadangan','Download','primary')}${btn('restore','Pulihkan data','Upload')}</div>
  <h3>Bagikan kelas</h3><p>Paket kelas berisi materi, soal, kunci jawaban, aturan nilai, dan pohon keputusan. Riwayat siswa tidak ikut disalin.</p>
  <div class="actions">${btn('exportCourse','Ekspor kelas','Download')}${btn('importCourse','Impor kelas','Upload')}</div>
</section>`
}
export function settings(s:State,tab:number,l:Lesson) {
  return `<h1>Pengaturan</h1><div class="tabs">${tabs.map((t,n)=>btn('tab',t,'',tab===n?'primary':'bare',String(n))).join('')}</div>
    ${[()=>editor(s.config),()=>bank(s.config,l),()=>scoring(s.config.policy),()=>treePanel(s.config),()=>dataPanel(s)][tab]()}`
}

export function lessonForm(l?:Lesson) {
  return `<form data-form="lesson" data-id="${l?.id??''}"><h2>${l?'Edit':'Tambah'} modul</h2>
    ${field('title','Judul modul',l?.title,150)}${area('goal','Tujuan belajar',l?.goal,2)}
    ${area('body','Isi materi',l?.body,7,30000)}${area('example','Contoh atau kode (opsional)',l?.example,3,5000,false)}
    ${area('summary','Ringkasan',l?.summary,2)}${area('source','Sumber bacaan',l?.source,2)}
    ${actions('Simpan modul')}</form>`
}
export function questionForm(q?:Question) {
  return `<form data-form="question" data-id="${q?.id??''}"><h2>${q?'Edit':'Tambah'} soal</h2>
  <div class="columns"><label>Jenis jawaban<select name="kind">${Object.entries(typeNames).map(([k,v])=>opt(k,v,q?.kind??'single')).join('')}</select></label>
  ${number('weight','Bobot soal',q?.weight??1,0.01,1000)}</div>${area('prompt','Pertanyaan',q?.prompt,2,2000)}
  ${field('topic','Judul submateri',q?.topic??(q?subtopic(q).slice(0,140):''),140,false)}
  <div id="keys">${keyFields(q?.kind??'single',q)}</div>
  <fieldset class="branch-editor"><legend>Deskripsi hasil jawaban</legend>
    <small>Setelah evaluasi dikirim, murid melihat deskripsi sesuai jawabannya. Hindari menuliskan kunci di sini.</small>
    ${area('correctFeedback','Deskripsi jika jawaban benar',q?feedbackFor(q,1):'',3,1500)}
    <small>Jelaskan kemampuan yang sudah dikuasai. Pemeriksaan berlanjut ke soal berikutnya.</small>
    ${area('wrongFeedback','Deskripsi jika jawaban salah',q?feedbackFor(q,0):'',3,1500)}
    <small>Terangkan apa yang perlu diperbaiki. Kredit sebagian juga memakai deskripsi ini. Kesalahan pertama menentukan fokus belajar.</small>
  </fieldset>
  ${area('reading','Bacaan jika jawaban belum tepat',q?readingFor(q):'',3,5000,false)}
  <small>Jika kosong, judul mengikuti soal dan bacaan memakai ringkasan modul.</small>
  ${area('explanation','Pembahasan tambahan (opsional)',q?.explanation,2,3000,false)}
  <small>Pembahasan hanya muncul saat ulasan soal diaktifkan.</small>
  ${actions('Simpan soal')}</form>`
}
export function keyFields(kind:Question['kind'],q?:Question) {
  if(kind==='text') return area('keys','Kunci jawaban, satu alternatif per baris',q?.keys.join('\n'),3,15030)+toggle('exact','Bedakan huruf besar dan kecil',q?.exact??false)
  if(kind==='number') return field('key','Kunci angka',q?.keys[0],500)+number('tolerance','Toleransi selisih',q?.tolerance??0,0,1e9)
  return `<p>Isi pilihan dan tandai ${kind==='single'?'satu':'semua'} jawaban benar.</p><div id="options">${(q?.options.length?q.options:['','']).map(v=>optionField(kind,v,q?.keys.includes(v))).join('')}</div>
    ${btn('addOption','Tambah pilihan','Plus','soft')}`
}
export function optionField(kind:string,v='',checked=false) {
  return `<div class="optionrow"><input type="${kind==='single'?'radio':'checkbox'}" name="correct" aria-label="Kunci jawaban" ${checked?'checked':''}>
    <input type="text" name="option" aria-label="Pilihan jawaban" value="${esc(v)}" required maxlength="500">${tool('delOption','Hapus pilihan','X')}</div>`
}
export function readForm(form:HTMLFormElement,config:Config,l:Lesson):Config {
  const data=new FormData(form)
  const get=(name:string)=>String(data.get(name)??'').trim()
  const id=form.dataset.id || 'id-'+Date.now().toString(36)
  const c=config.course
  const put=(item:Lesson)=>({...config,course:{...c,lessons:form.dataset.form==='lesson' && !form.dataset.id?[...c.lessons,item]:c.lessons.map(m=>m.id===item.id?item:m)}})
  switch(form.dataset.form){
    case 'course': return {...config,course:{...c,topic:get('topic'),description:get('description'),level:get('level'),school:get('school'),curriculum:get('curriculum')}}
    case 'lesson': return put({id,title:get('title'),goal:get('goal'),body:get('body'),summary:get('summary'),source:get('source'),example:get('example'),questions:c.lessons.find(m=>m.id===id)?.questions??[]})
    case 'question': {
      const kind=get('kind') as Question['kind']
      const rows=Array.from(form.querySelectorAll<HTMLElement>('.optionrow'))
      const options=data.getAll('option').map(v=>String(v).trim())
      const keys=kind==='number'?[get('key')]:kind==='text'?get('keys').split('\n').map(v=>v.trim()).filter(Boolean):
        options.filter((_,i)=>rows[i].querySelector('input:checked'))
      const q:Question={id,kind,topic:get('topic')||undefined,reading:get('reading')||undefined,prompt:get('prompt'),
        correctFeedback:get('correctFeedback'),wrongFeedback:get('wrongFeedback'),
        explanation:get('explanation'),options,keys,
        exact:data.has('exact'),tolerance:Number(get('tolerance')),weight:Number(get('weight'))}
      checkQuestion(q)
      return put({...l,questions:form.dataset.id?l.questions.map(v=>v.id===id?q:v):[...l.questions,q]})
    }
    case 'policy': return {...config,policy:{method:get('method') as Policy['method'],partial:data.has('partial'),
      penalty:+get('penalty'),decimals:+get('decimals'),pass:+get('pass'),low:config.policy.low,high:config.policy.high,
      shuffle:data.has('shuffle'),mixOptions:data.has('mixOptions'),limit:+get('limit'),review:data.has('review')}}
    case 'setup': return {...config,setup:{mode:'rules',custom:null,
      routes:{remedial:get('remedial'),practice:get('practice'),advanced:get('advanced')}}}
    default: throw Error('Formulir tidak dikenal.')
  }
}
