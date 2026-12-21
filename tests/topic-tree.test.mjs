import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,start,submit} from '../src/state.ts'
import {results} from '../src/views.ts'

function attempt(mask,state=initial,omit='') {
  const s=start(state,state.config.course.lessons[0])
  const questions=s.draft.questions.filter(q=>q.id!==omit).reverse()
  const responses=Object.fromEntries(questions.map(q=>{
    const bit=1<<(Number(q.id.slice(1))-1)
    return [q.id,mask&bit?q.keys:[q.options.find(v=>!q.keys.includes(v))??'salah']]
  }))
  return submit({...s,draft:{...s.draft,questions,responses}},'2026-12-21T00:00:00Z')
}

test('Seluruh pola jawaban dan jalur hasil asesmen',()=>{
  for(let mask=0;mask<1024;mask++){
    const state=attempt(mask)
    const {decision,suggestion}=state.history[0]
    assert.equal(suggestion.moduleId,mask===1023?'multi-domain':(mask&15)===7?'praktik-apache':'konsep-web')
    const firstMiss=[1,2,4,8,16,32,64,128,256,512].findIndex(bit=>!(mask&bit))
    assert.equal(decision.details.split('\n').length,firstMiss<0?10:firstMiss+1)
    assert.match(results(state,0),/Pohon keputusan topik/)
  }
})

test('Tujuan pengajar dan aturan cadangan tetap berlaku',()=>{
  const {config}=initial
  const setup={...config.setup,routes:{...config.setup.routes,advanced:'praktik-apache'}}
  assert.equal(attempt(1023,{...initial,config:{...config,setup}}).history[0].suggestion.moduleId,'praktik-apache')
  assert.equal(attempt(1023,initial,'d4').history[0].decision.incomplete,true)
  assert.equal(attempt(1023,{...initial,config:{...config,setup:{...setup,mode:'demo'}}}).history[0].decision.demo,false)
})

test('Konfigurasi lama memakai aturan dan mempertahankan materi buatan guru',async()=>{
  const {rulesOnly}=await import('../src/state.ts')
  const {config}=initial
  const course={...config.course,description:'Deskripsi khusus',lessons:[{...config.course.lessons[0],body:'Isi khusus'}]}
  const updated=rulesOnly({...config,course,setup:{...config.setup,mode:'model',custom:{}}})
  assert.equal(updated.setup.mode,'rules')
  assert.equal(updated.setup.custom,null)
  assert.deepEqual(updated.course,course)
})

test('Bank standar berisi 40 soal dan migrasi hanya berjalan satu kali',async()=>{
  const {course,currentCourse}=await import('../src/course.ts')
  assert.deepEqual(course.lessons.map(l=>l.questions.length),[10,10,10,10])
  const legacy={...course,bankVersion:undefined,lessons:course.lessons.map((l,i)=>({...l,questions:l.questions.slice(0,[4,3,4,6][i])}))}
  const upgraded=currentCourse(legacy)
  assert.deepEqual(upgraded.lessons.map(l=>l.questions.length),[10,10,10,10])
  const edited={...upgraded,lessons:upgraded.lessons.map(l=>({...l,questions:l.questions.slice(0,9)}))}
  assert.deepEqual(currentCourse(edited),edited)
})

test('Kredit penuh melanjutkan jalur, kredit parsial dan nol memilih deskripsi salah',async()=>{
  const {topicDecision,feedbackFor}=await import('../src/topic-tree.ts')
  const {grade,checkQuestion}=await import('../src/quiz.ts')
  const lesson=initial.config.course.lessons[1]
  const questions=lesson.questions.map((q,i)=>({...q,kind:'multi',options:['A','B','C'],keys:['A','B'],
    correctFeedback:'Benar '+i,wrongFeedback:'Tinjau '+i,explanation:''}))
  const policy={...initial.config.policy,partial:true}
  for(const [answer,credit] of [[['A'],0.5],[['C'],0],[['A','B'],1]]){
    const responses=Object.fromEntries(questions.map((q,i)=>[q.id,i===1?answer:q.keys]))
    const result=grade([...questions].reverse(),responses,policy)
    const decision=topicDecision({...lesson,questions},result)
    assert.equal(decision.steps[0].feedback,'Benar 0')
    assert.equal(decision.steps[1].credit,credit)
    assert.equal(decision.steps[1].feedback,credit===1?'Benar 1':'Tinjau 1')
    assert.equal(decision.steps.length,credit===1?questions.length:2)
    assert.equal(feedbackFor(questions[2],1),'Benar 2')
    assert.equal(decision.label.target,credit===1?'advanced':'remedial')
  }
  assert.throws(()=>checkQuestion({...questions[0],wrongFeedback:'  '}))
  assert.throws(()=>checkQuestion({...questions[0],correctFeedback:'a'.repeat(1501)}))
  assert.throws(()=>checkQuestion({...questions[0],correctFeedback:undefined}))
})
