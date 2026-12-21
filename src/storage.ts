import type { State } from './state.ts'
import { validateState, initial } from './state.ts'
import { ensure, freeze } from './quiz.ts'

const max=4_000_000
export function migrate(data:State) {
  const saved=validateState(data)
  // Replace the former built-in Basis Data class while preserving scores and teacher settings.
  if(saved.config.course.topic==='Basis Data' && saved.config.course.lessons.some(l=>l.id==='table')) {
    const migrated=validateState(freeze({...saved,
      config:{...saved.config,course:initial.config.course,
        setup:{...saved.config.setup,routes:initial.config.setup.routes}},
      read:[],draft:null,current:initial.config.course.lessons[0].id}))
    return migrated
  }
  return saved
}
export async function readJson(file:File|undefined,limit=max):Promise<string|null> {
  if(!file) return null
  ensure(file.size<=limit && file.name.toLowerCase().endsWith('.json'),'Pilih berkas JSON sesuai batas ukuran.')
  return file.text()
}
export function pickFile():Promise<File|undefined> {
  const input=document.createElement('input')
  input.type='file'
  input.accept='.json,application/json'
  return new Promise(resolve=>{
    input.onchange=()=>resolve(input.files?.[0])
    input.oncancel=()=>resolve(undefined)
    input.click()
  })
}
export async function download(name:string,value:unknown) {
  const text=JSON.stringify(value)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}))
    a.download=name
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  return true
}
