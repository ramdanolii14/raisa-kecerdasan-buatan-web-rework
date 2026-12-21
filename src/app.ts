import { ensure, freeze } from './quiz.ts'
import type { Question } from './quiz.ts'
import { rulesOnly, checkConfig, initial, validateState } from './state.ts'
import type { State, Config } from './state.ts'
import { btn, current, esc } from './views.ts'
import { treeView, settings, readForm, lessonForm, questionForm, keyFields, optionField } from './studio.ts'
import { download, migrate, pickFile, readJson } from './storage.ts'

export function mount(saved:State,persist:(s:State)=>void,signal:AbortSignal,verifyBackup:(raw:string)=>Promise<boolean>){
const root=document.querySelector<HTMLElement>('#app')!
const dialog=document.querySelector<HTMLDialogElement>('dialog')!
const toast=document.querySelector<HTMLElement>('#toast')!
const system=matchMedia('(prefers-color-scheme: dark)')
let state:State=initial
let tab=0, bankId=''
let pending:(()=>void)|undefined
let timeout=0
const bank=()=>state.config.course.lessons.find(l=>l.id===bankId)??current(state)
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
  root.innerHTML=settings(state,tab,bank())
  window.scrollTo(0,keep?y:0)
}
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
async function importData(action:string) {
  const raw=await readJson(await pickFile())
  if(!raw)return
  const data=JSON.parse(raw)
  data.config=rulesOnly(data.config)
  if(action==='importCourse') {
    ensure(data.kind==='raisa-course-1','Gunakan berkas hasil ekspor kelas.')
    checkConfig(data.config)
  }
  const next=action==='restore'?migrate(data):{...initial,config:data.config,current:data.config.course.lessons[0].id,theme:state.theme}
  if(next.history.length)ensure(await verifyBackup(JSON.stringify(next)),'Nilai cadangan tidak sesuai dengan jawaban.')
  confirmAction('Ganti data akun?', 'Materi, pengaturan, dan progres saat ini akan diganti. Ekspor cadangan dahulu bila diperlukan.','Ganti data',()=>{
    commit({...next,draft:null});bankId='';tab=0;render();note('Data berhasil diimpor.')
  })
}
function showNode(index:number){
  const selector=root.querySelector<HTMLSelectElement>('#treeLesson')!
  const view=root.querySelector<HTMLElement>('#treeView')!
  view.innerHTML=treeView(state.config,Number(selector.value),index)
  const active=view.querySelector<HTMLButtonElement>('[aria-pressed=true]')
  if(active){
    active.focus({preventScroll:true})
    const list=active.parentElement!
    list.scrollTop=active.offsetTop-list.clientHeight/2
    list.scrollLeft=active.offsetLeft-list.clientWidth/2
  }
}
async function handle(action:string,id:string,button:HTMLElement) {
  const {config:c,draft:d}=state, k=c.course, lessons=k.lessons, l=bank()
  const editQuestions=(qs:readonly Question[])=>update({...c,course:{...k,lessons:lessons.map(m=>m.id===l.id?{...m,questions:qs}:m)}})
  const editLessons=(items:typeof lessons)=>update({...c,course:{...k,lessons:items}})
  switch(action) {
    case 'node':showNode(Number(id));break
    case 'tab':tab=+id;render();break
    case 'cancel':dialog.close();break
    case 'confirm':{const next=pending;pending=undefined;dialog.close();next?.();break}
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
case 'importCourse':case 'restore':await importData(action);break
    case 'backup':case 'exportCourse':{
      const all=action==='backup'
      const ok=await download(all?'cadangan-sima.json':'kelas-sima.json',all?state:{kind:'raisa-course-1',config:c})
      if(ok) note('Ekspor berhasil.')
      break
    }
  }
}

document.addEventListener('click',e=>{
  const b=(e.target as Element).closest<HTMLElement>('[data-act]')
  if(b) handle(b.dataset.act!,b.dataset.id??'',b).catch(problem)
},{signal})
document.addEventListener('change',e=>{
  const t=e.target as HTMLSelectElement
  try {
    if(t.name==='kind') dialog.querySelector('#keys')!.innerHTML=keyFields(t.value as Question['kind'])
    if(t.id==='bankLesson'){bankId=t.value;render(true)}
    if(t.id==='treeLesson')showNode(0)
    if(t.id==='theme'){commit({...state,theme:t.value as State['theme']});render(true)}
  } catch(error) {problem(error)}
},{signal})
document.addEventListener('submit',e=>{
  if(!root.contains(e.target as Node)&&!dialog.contains(e.target as Node))return
  e.preventDefault()
  const form=e.target as HTMLFormElement
  try {
    update(readForm(form,state.config,bank()))
  }catch(error){problem(error)}
},{signal})
system.addEventListener('change',()=>{if(state.theme==='auto')document.documentElement.dataset.theme=system.matches?'dark':'light'},{signal})
state=validateState({...saved,draft:null})
render()
return ()=>{clearTimeout(timeout);delete document.documentElement.dataset.theme}
}
