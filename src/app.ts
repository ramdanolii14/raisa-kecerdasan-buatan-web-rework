import { modelForm, applyParameters } from './model-editor.ts'
import { ensure, freeze, validAnswer } from './quiz.ts'
import type { Question } from './quiz.ts'
import { checkConfig, start, submit, initial, validateState } from './state.ts'
import type { State, Config } from './state.ts'
import { btn, current, empty, esc, home, list, progress, quizPage, reading, results, shell } from './views.ts'
import { settings, readForm, lessonForm, questionForm, keyFields, optionField, getModel, exampleModel, testForm } from './studio.ts'
import { predict } from './model.ts'
import { download, migrate, pickFile, readJson } from './storage.ts'

export function mount(saved:State,persist:(s:State)=>void,logout:()=>Promise<void>,signal:AbortSignal){
const root=document.querySelector<HTMLElement>('#app')!
const dialog=document.querySelector<HTMLDialogElement>('dialog')!
const toast=document.querySelector<HTMLElement>('#toast')!
const system=matchMedia('(prefers-color-scheme: dark)')
let state:State=initial
let page=0, tab=0, attempt=0, reader=false, bankId=''
let pending:(()=>void)|undefined
let timeout=0
const bank=()=>state.config.course.lessons.find(l=>l.id===bankId)??current(state)
const modelInput=()=>document.querySelector<HTMLTextAreaElement>('textarea[name=custom]')!
const modeInput=()=>document.querySelector<HTMLSelectElement>('select[name=mode]')!

function note(message:string,bad=false) {
  clearTimeout(timeout)
  const target=dialog.open?dialog.querySelector<HTMLElement>('.notice')!:toast
  target.textContent=message
  target.classList.toggle('bad',bad)
  if(dialog.open) target.scrollIntoView({block:'nearest'})
  else timeout=window.setTimeout(()=>toast.textContent='',bad?7000:2800)
}
function problem(e:unknown) {
  note(e instanceof SyntaxError?'JSON tidak valid. Periksa format berkas.':
    e instanceof Error && !(e instanceof TypeError || e instanceof RangeError) ? e.message :
      'Gagal memproses data. Periksa isi berkas, izin akses, dan formatnya.',true)
}
function modal(body:string,action?:()=>void) {
  pending=action
  toast.textContent=''
  dialog.innerHTML=body+'<div class="notice" role="alert"></div>'
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
}
function confirmAction(title:string,text:string,yes:string,action:()=>void) {
  modal(`<h2>${esc(title)}</h2><p>${esc(text)}</p><div class="actions">${btn('cancel','Batal')}${btn('confirm',yes,'','primary')}</div>`,action)
}
function render(keep=false) {
  const y=window.scrollY
  const dark=state.theme==='dark'||(state.theme==='auto'&&system.matches)
  document.documentElement.dataset.theme=dark?'dark':'light'
  const views=[()=>home(state),()=>reader?reading(state):'<h1>Materi pembelajaran</h1><p>'+esc(state.config.course.topic)+'</p>'+list(state),
    ()=>quizPage(state),()=>results(state,attempt),()=>progress(state),()=>settings(state,tab,bank())]
  root.innerHTML=shell(state,page,views[page]())
  if(!keep) root.querySelector('main')?.focus({preventScroll:true})
  window.scrollTo(0,keep?y:0)
}
function go(n:number,read=false) {page=n;reader=read;render()}
function commit(s:State) {
  persist(s)
  state=freeze(s)
}
function update(c:Config) {
  ensure(!state.draft,'Selesaikan dahulu evaluasi yang aktif.')
  checkConfig(c)
  const exists=(id:string)=>c.course.lessons.some(l=>l.id===id)
  commit({...state,config:c,current:exists(state.current)?state.current:c.course.lessons[0].id,read:state.read.filter(exists)})
  if(dialog.open) dialog.close()
  render(true)
  note('Perubahan diterapkan.')
}
function swap<T extends {id:string}>(items:readonly T[],id:string,delta:number) {
  const i=items.findIndex(item=>item.id===id), j=i+delta
  ensure(i>=0 && j>=0 && j<items.length,'Urutan tidak tersedia.')
  return items.map((item,n)=>n===i?items[j]:n===j?items[i]:item)
}
function openQuiz(id:string) {
  const l=state.config.course.lessons.find(m=>m.id===id)
  ensure(l,'Modul tidak ditemukan.')
  ensure(l.questions.length,'Belum ada soal. Tambahkan melalui Pengaturan.')
  const begin=()=>{commit(start(state,l));go(2)}
  if(!state.draft) begin()
  else if(state.draft.moduleId===id) go(2)
  else confirmAction('Ganti sesi evaluasi?','Jawaban yang belum dikirim pada modul sebelumnya akan dihapus.','Ganti sesi',begin)
}

function record(input:HTMLInputElement) {
  const d=state.draft
  if(!d) return
  const q=d.questions[d.index]
  const values=q.options.length ? Array.from(root.querySelectorAll<HTMLInputElement>('input[name=answer]:checked')).map(el=>q.options[+el.value]):[input.value]
  commit({...state,draft:{...d,responses:{...d.responses,[q.id]:values}}})
}

async function importData(action:string) {
  const raw=await readJson(await pickFile(),action==='importModel'?300000:undefined)
  if(!raw) return
  if(action==='importModel'){
    const model=getModel(raw)
    modelInput().value=JSON.stringify(model)
    modeInput().value='model'
    note('Model valid. Uji prediksi lalu simpan untuk mengaktifkannya.')
    return
  }
  const data=JSON.parse(raw)
  if(action==='importCourse') {
    ensure(data.kind==='raisa-course-1','Gunakan berkas hasil ekspor kelas.')
    checkConfig(data.config)
  }
  const next=action==='restore'?migrate(data):{...initial,config:data.config,current:data.config.course.lessons[0].id,theme:state.theme}
  confirmAction('Ganti data akun?', 'Materi, pengaturan, dan progres saat ini akan diganti. Ekspor cadangan dahulu bila diperlukan.','Ganti data',()=>{
    commit(next);bankId='';attempt=0;tab=0;go(0);note('Data berhasil diimpor.')
  })
}
async function handle(action:string,id:string,button:HTMLElement) {
  const {config:c,draft:d}=state, k=c.course, lessons=k.lessons, l=bank()
  const editQuestions=(qs:readonly Question[])=>update({...c,course:{...k,lessons:lessons.map(m=>m.id===l.id?{...m,questions:qs}:m)}})
  const editLessons=(items:typeof lessons)=>update({...c,course:{...k,lessons:items}})
  switch(action) {
    case 'logout':await logout();break
    case 'nav':attempt=0;tab=0;go(+id);break
    case 'theme':{
      const theme=document.documentElement.dataset.theme==='dark'?'light':'dark'
      commit({...state,theme})
      document.documentElement.dataset.theme=theme
      button.querySelector('use')?.setAttribute('href',theme==='dark'?'#iSun':'#iMoon')
      const picker=document.querySelector<HTMLSelectElement>('#theme')
      if(picker) picker.value=theme
      break
    }
    case 'read':commit({...state,current:id});go(1,true);break
    case 'mark':
      if(!state.read.includes(id)) commit({...state,read:[...state.read,id]})
      render(true);note('Materi ditandai sudah dibaca.');break
    case 'start':openQuiz(id);break
    case 'resume':go(2);break
    case 'pause':go(0);break
    case 'step':
      if(d) {commit({...state,draft:{...d,index:+id}});render()}
      break
    case 'submit': {
      if(!d) break
      const missing=d.questions.findIndex(q=>!validAnswer(q,d.responses[q.id]))
      if(missing>=0) {
        confirmAction('Jawaban belum lengkap','Periksa isian nomor '+(missing+1)+' sebelum mengirim evaluasi.','Periksa jawaban',()=>{
          commit({...state,draft:{...d,index:missing}});render()
        })
      } else confirmAction('Kirim evaluasi?', 'Semua jawaban sudah terisi. Setelah dikirim, jawaban pada sesi ini tidak bisa diubah.', 'Kirim evaluasi',()=>{
        commit(submit(state,new Date().toISOString()));attempt=0;go(3)
      })
      break
    }
    case 'result':attempt=+id;go(3);break
    case 'model':tab=3;go(5);break
    case 'tab':tab=+id;render();break
    case 'cancel':dialog.close();break
    case 'confirm':{const next=pending;pending=undefined;dialog.close();next?.();break}
    case 'discard':confirmAction('Batalkan sesi?','Semua jawaban sementara akan dihapus.','Batalkan evaluasi',()=>{commit({...state,draft:null});render()});break
    case 'reset':confirmAction('Reset seluruh progres?','Semua riwayat, jawaban dan status membaca akan dihapus dari akun ini.','Reset progres',()=>{
      commit({...state,read:[],history:[],draft:null,current:lessons[0].id});attempt=0;render();note('Progres telah direset.')
    });break
    case 'questions':bankId=id;tab=1;render();break
    case 'lesson':modal(lessonForm(lessons.find(m=>m.id===id)));break
    case 'up':case 'down':editLessons(swap(lessons,id,action==='up'?-1:1));break
    case 'removeLesson':confirmAction('Hapus modul?','Materi dan bank soal modul ini akan dihapus. Riwayat nilai tetap tersimpan.','Hapus modul',()=>editLessons(lessons.filter(m=>m.id!==id)));break
    case 'question':modal(questionForm(l.questions.find(q=>q.id===id)));break
    case 'copyQ':editQuestions([...l.questions,{...l.questions.find(q=>q.id===id)!,id:'q-'+Date.now().toString(36)}]);break
    case 'qUp':case 'qDown':editQuestions(swap(l.questions,id,action==='qUp'?-1:1));break
    case 'removeQ':confirmAction('Hapus soal?','Soal ini akan dihapus dari evaluasi berikutnya.','Hapus soal',()=>editQuestions(l.questions.filter(q=>q.id!==id)));break
    case 'addOption':{
      const container=dialog.querySelector('#options')!
      ensure(container.childElementCount<30,'Maksimal 30 pilihan.')
      container.insertAdjacentHTML('beforeend',optionField(dialog.querySelector<HTMLSelectElement>('[name=kind]')!.value))
      container.lastElementChild?.querySelector<HTMLInputElement>('input[type=text]')?.focus()
      break
    }
    case 'delOption':ensure(dialog.querySelectorAll('.optionrow').length>2,'Minimal dua pilihan.');button.closest('.optionrow')?.remove();break
    case 'template':
      if(modelInput().value.trim()) confirmAction('Isi ulang editor?', 'Isi editor saat ini akan diganti dengan contoh sintetis. Model tersimpan belum berubah.', 'Gunakan contoh',()=>{modelInput().value=exampleModel()})
      else modelInput().value=exampleModel()
      break
    case 'parameters':case 'testModel':{
      ensure(modelInput().value.trim(),'Buka model atau pilih Lihat contoh terlebih dahulu.')
      const model=getModel(modelInput().value)
      modal(action==='parameters'?modelForm(model):testForm())
      break
    }
    case 'importModel':case 'importCourse':case 'restore':await importData(action);break
    case 'backup':case 'exportCourse':{
      const all=action==='backup'
      const ok=await download(all?'cadangan-raisa.json':'kelas-raisa.json',all?state:{kind:'raisa-course-1',config:c})
      if(ok) note('Ekspor berhasil.')
      break
    }
  }
}

document.addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLElement>('[data-act]')
  if(b) handle(b.dataset.act!,b.dataset.id??'',b).catch(problem)
},{signal})
document.addEventListener('input',e=>{
  const t=e.target as HTMLInputElement
  if(t.name==='answer') try{record(t)}catch(error){render(true);problem(error)}
},{signal})
document.addEventListener('change',e=>{
  const t=e.target as HTMLSelectElement
  try {
    if(t.name==='kind') dialog.querySelector('#keys')!.innerHTML=keyFields(t.value as Question['kind'])
    if(t.id==='bankLesson'){bankId=t.value;render(true)}
    if(t.id==='theme'){commit({...state,theme:t.value as State['theme']});render(true)}
  } catch(error) {problem(error)}
},{signal})
document.addEventListener('submit',e=>{
  e.preventDefault()
  const form=e.target as HTMLFormElement
  try {
    if(form.dataset.form==='parameters') {
      modelInput().value=applyParameters(getModel(modelInput().value),new FormData(form))
      modeInput().value='model'
      dialog.close()
      note('Parameter diperbarui di editor. Simpan pengaturan untuk mengaktifkannya.')
      return
    }
    if(form.dataset.form==='predict') {
      const data=new FormData(form)
      const n=(s:string)=>Number(data.get(s))
      const correct=n('correct'),total=n('total')
      ensure(correct<=total,'Jumlah benar melebihi jumlah soal.')
      const {label,vector}=predict(getModel(modelInput().value),{quiz_score:n('score'),previous_average:n('avg'),attempt_count:n('count'),correct,total,incorrect:total-correct})
      dialog.querySelector('#prediction')!.textContent=label.title+' ('+label.value+') • '+label.target+' • ['+vector.join(', ')+']'
      return
    }
    update(readForm(form,state.config,bank()))
  }catch(error){problem(error)}
},{signal})
system.addEventListener('change',()=>{if(state.theme==='auto')document.documentElement.dataset.theme=system.matches?'dark':'light'},{signal})
state=validateState(saved)
render()
return ()=>{clearTimeout(timeout);delete document.documentElement.dataset.theme}
}
