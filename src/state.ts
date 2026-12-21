import { topicDecision } from './topic-tree.ts'
import { course } from './course.ts'
import type { Course, Lesson } from './course.ts'
import { ensure, between, unique, validId, validText, freeze, prepare, grade, checkQuestion, checkPolicy, initialPolicy, validAnswer } from './quiz.ts'
import type { Policy, Responses, Question } from './quiz.ts'
import { destinations, decide, features, initialSetup, checkModel } from './model.ts'
import type { Setup, Decision } from './model.ts'

export type Config = Readonly<{course:Course,policy:Policy,setup:Setup}>
export type Draft = Readonly<{
  moduleId:string, questions:readonly Question[], responses:Responses, index:number
}>
export type Suggestion = Readonly<{moduleId:string, action:'read'|'quiz', reason:string, title:string}>
export type Attempt = Readonly<{
  date:string, title:string, moduleId:string, policy:Policy, result:ReturnType<typeof grade>,
  decision:Decision, suggestion:Suggestion|null, rules:boolean
}>
export type State = Readonly<{
  version:1, config:Config, history:readonly Attempt[], read:readonly string[],
  theme:'light'|'dark'|'auto', draft:Draft|null, current:string
}>
const courseSetup:Setup = freeze({...initialSetup,routes:{remedial:'konsep-web',practice:'praktik-apache',advanced:'multi-domain'}})
export const initial:State = freeze({version:1,config:{course, policy:initialPolicy, setup:courseSetup},
  history:[],read:[],theme:'light',draft:null,current:course.lessons[0].id})

export function checkConfig({course:c,policy,setup}:Config) {
  checkPolicy(policy)
  ensure(validText(c.topic,100) && validText(c.description,500) &&
    [c.level,c.school,c.curriculum].every(v=>typeof v==='string' && v.length<=120),
    'Isi topik dan deskripsi singkat.')
  ensure(Array.isArray(c.lessons) && between(c.lessons.length,1,80) && unique(c.lessons.map(l=>l.id)),
    'Sediakan 1 sampai 80 modul dengan ID berbeda.')
  for(const l of c.lessons) {
    ensure(validId(l.id) && validText(l.title,150) && validText(l.goal) && validText(l.body,30000) &&
      typeof l.example === 'string' && l.example.length <= 5000 && validText(l.summary) && validText(l.source),
      'Lengkapi judul, tujuan, isi, ringkasan dan sumber modul.')
    ensure(Array.isArray(l.questions) && l.questions.length <= 200 && unique(l.questions.map((q:Question)=>q.id)),
      'Periksa ID soal. Satu modul menampung maksimal 200 soal.')
    l.questions.forEach(checkQuestion)
  }
  ensure(['rules','demo','model'].includes(setup.mode) && (setup.mode!=='model'||setup.custom),
    'Impor model sebelum mengaktifkannya.')
  if (setup.custom !== null) checkModel(setup.custom)
  for (const route of destinations) {
    const target = setup.routes[route]
    ensure(target === '' || c.lessons.some(l=>l.id === target && (route!=='practice'||l.questions.length)),
      'Perbarui tujuan adaptasi. Modul latihan harus memiliki soal.')
  }
}

export function recommend(lessons:readonly Lesson[], id:string, d:Decision, setup:Setup):Suggestion|null {
  if (!d.label) return null
  const route = d.label.target
  // Semua jalur membuka petunjuk tugas terlebih dahulu; siswa dapat mulai kuis dari materi.
  const action = 'read' as const
  const i = lessons.findIndex(l=>l.id===id)
  const fixed = setup.routes[route]
  const target = fixed ? lessons.find(l=>l.id===fixed) :
    route === 'advanced' ? lessons[i+1] ?? lessons[i] : lessons[i]
  if (!target) return null
  const last = route==='advanced' && !fixed && target.id===id
  const reason = route==='remedial' ? 'Model memilih paket penguatan konsep berdasarkan hasil evaluasi. Baca materi lalu kerjakan evaluasinya.' :
    route==='practice' ? 'Model memilih tugas praktik ini berdasarkan hasil evaluasi. Baca petunjuk, lalu kerjakan kuis pendamping.' :
    last ? 'Model memilih tantangan lanjutan. Ini modul terakhir; lanjutkan dengan skenario lain atau pengayaan.' :
    'Gunakan pemahamanmu untuk mempelajari konsep berikutnya.'
  return {moduleId:target.id,action,reason,title:target.title}
}
export function start(s:State, l:Lesson):State {
  ensure(l.questions.length,'Modul ini belum memiliki soal. Tambahkan di Pengaturan.')
  return freeze({...s,current:l.id,draft:{moduleId:l.id, questions:prepare(l.questions,s.config.policy), index:0,responses:{}}})
}

export function submit(s:State, date:string):State {
  const {draft,config:{policy,setup,course:c}} = s
  ensure(draft,'Evaluasi belum dimulai.')
  const lesson = c.lessons.find(l=>l.id===draft.moduleId)
  ensure(lesson,'Materi tidak ditemukan.')
  const result = grade(draft.questions,draft.responses,policy)
  const moduleIds = new Set(c.lessons.map(l=>l.id))
  const previous = s.history.filter(a=>moduleIds.has(a.moduleId)).map(a=>a.result.score)
  const input = features(result.score,result.correct,result.total,previous)
  const diagnostic = setup.mode==='rules' && lesson.id==='diagnostik' ? topicDecision(result) : null
  const decision = diagnostic ?? decide(setup,input,policy)
  const suggestion = recommend(c.lessons,lesson.id,decision,setup)
  const attempt = {date,title:lesson.title,moduleId:lesson.id,policy,result,decision,suggestion,rules:setup.mode==='rules'}
  return freeze({...s,current:lesson.id,history:[attempt,...s.history],draft:null})
}

export function validateState(s:State) {
  ensure(s.version===1 && ['light','dark','auto'].includes(s.theme),'Versi cadangan tidak sesuai.')
  checkConfig(s.config)
  const exists = (id:string)=>s.config.course.lessons.some(l=>l.id===id)
  ensure(exists(s.current) && Array.isArray(s.read) && s.read.every(exists) && Array.isArray(s.history),
    'Daftar modul dan progres tidak cocok.')
  for (const a of s.history as readonly Attempt[]) {
    ensure(validId(a.moduleId) && validText(a.title,150) && Number.isFinite(Date.parse(a.date)) &&
      typeof a.rules === 'boolean' && typeof a.decision.demo==='boolean' && validText(a.decision.name,120) &&
      typeof a.decision.error==='string' && typeof a.decision.details==='string' &&
      (!a.decision.label || (validText(a.decision.label.title,160) && validText(a.decision.label.value,80) &&
      destinations.includes(a.decision.label.target))) &&
      (!a.suggestion || (validId(a.suggestion.moduleId) && ['read','quiz'].includes(a.suggestion.action) &&
      validText(a.suggestion.title,150) && validText(a.suggestion.reason))) &&
      Array.isArray(a.result.rows) && between(a.result.rows.length,1,200),'Riwayat tidak valid.')
    const result = grade(a.result.rows.map(r=>r.q),Object.fromEntries(a.result.rows.map(r=>[r.q.id,r.answer])),a.policy)
    ensure(canonical(result) === canonical(a.result),'Nilai pada cadangan berbeda dari perhitungan jawaban.')
  }
  const d=s.draft
  if (d) {
    const l=s.config.course.lessons.find(m=>m.id===d.moduleId)
    ensure(l && Array.isArray(d.questions) && d.questions.length>0 && unique(d.questions.map(q=>q.id)) &&
      Number.isInteger(d.index) && between(d.index,0,d.questions.length-1),'Posisi evaluasi tidak valid.')
    for (const q of d.questions as readonly Question[]) {
      checkQuestion(q)
      const original=l.questions.find(o=>o.id===q.id)
      ensure(original && canonical({...q,options:[...q.options].sort()})===
        canonical({...original,options:[...original.options].sort()}),'Soal evaluasi tidak sesuai.')
      const a=d.responses[q.id]
      ensure(a===undefined || (Array.isArray(a) && (a.length===0 || validAnswer(q,a) ||
        (!q.options.length && a.length===1 && typeof a[0]==='string' && a[0].length<=1000))),
        'Jawaban sementara rusak.')
    }
  }
  return freeze(s)
}

// JSONB can reorder object keys, but the order of answers and rows matters.
function canonical(value:unknown){
  return JSON.stringify(value,(_,v)=>v && typeof v==='object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v)
}
