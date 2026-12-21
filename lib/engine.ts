import {execFile} from 'node:child_process'
import {join} from 'node:path'
import {readingFor,subtopic,type Decision} from '../src/topic-tree.ts'
import type {Config,Draft,State,Suggestion} from '../src/state.ts'
import type {Question,Policy} from '../src/quiz.ts'

export type QuizStatus={canContinue:boolean,exhausted:boolean,needsReview:boolean,canOpen:boolean}
export function quizStatus(prediction:string|null,attempts:number,reviewed:boolean){
  return run<QuizStatus>('quiz_status',{prediction,attempts,reviewed})
}

type Report=QuizStatus & {
  prediction:'Rendah'|'Sedang'|'Tinggi',attempt:number,
  title:string,score:number,total:number,correct:number,passed:boolean,passMark:number,
  points:number,max:number,decision:Decision,suggestion:Suggestion,engine:string,
  review:{prompt:string,answer:string[],credit:number,feedback:string,explanation:string}[]
}

function run<T>(operation:string,data:unknown):Promise<T>{
  return new Promise((resolve,reject)=>{
    const path=join(process.cwd(),'engine','sima.py')
    const child=execFile(process.env.SIMA_PYTHON||'python3',['-I','-X','utf8',path],
      {timeout:30000,maxBuffer:32*1024*1024,encoding:'utf8',windowsHide:true},(error,stdout)=>{
        if(error)return reject(new Error('Mesin Python gagal menjalankan '+operation+' ('+error.code+'). Periksa SIMA_PYTHON.'))
        try{resolve(JSON.parse(stdout))}catch{reject(new Error('Keluaran Python tidak valid.'))}
      })
    child.stdin!.on('error',reject)
    child.stdin!.end(JSON.stringify({operation,data}))
  })
}

export function prepare(questions:readonly Question[],policy:Policy){
  return run<Question[]>('prepare',{questions,policy})
}

export function evaluate(config:Config,draft:Draft,attempt=1){
  const {course:{lessons},policy,setup:{routes}}=config
  const lesson=lessons.find(l=>l.id===draft.moduleId)
  if(!lesson)throw new Error('Modul tidak ditemukan.')
  const bank=lesson.questions.map(q=>({id:q.id,topic:subtopic(q),reading:readingFor(q),
    correctFeedback:q.correctFeedback,wrongFeedback:q.wrongFeedback}))
  return run<Report>('evaluate',{
    lesson:{id:lesson.id,title:lesson.title,summary:lesson.summary,questions:bank},
    modules:lessons.map(({id,title})=>({id,title})),routes,policy,
    attempt,questions:draft.questions,answers:draft.responses
  })
}

export function verify(history:State['history']){
  return run<boolean>('verify',{history:history.map(({result,policy})=>({result,policy}))})
}

export function progress(available:string[],submitted:string[]){
  return run<{count:number,total:number}>('progress',{available,submitted})
}

export function participation(attempts:number[]){
  return run<{total:number,completed:number,pending:number}>('participation',{attempts})
}

export type ModuleAnalysis={
  moduleId:string,title:string,number:number,score:number|null,prediction:Report['prediction']|null,
  resultId?:string,correct?:number,total?:number,priority:number|null,reading?:string,pending?:string,
  exhausted?:boolean,gaps:{topic:string,credit:number|null}[]
}

export function studyPlan(modules:{id:string,title:string}[],reports:Record<string,unknown>){
  return run<{items:ModuleAnalysis[],completed:number,high:number,average:number|null}>('study_plan',{modules,reports})
}
