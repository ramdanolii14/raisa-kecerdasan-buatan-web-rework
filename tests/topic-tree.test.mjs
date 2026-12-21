import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/state.ts'
import {evaluate} from '../lib/engine.ts'

test('Tujuan pengajar tetap berlaku walau soal diacak',async()=>{
  const {config}=initial
  const setup={...config.setup,routes:{...config.setup.routes,advanced:'praktik-apache'}}
  const lesson=config.course.lessons[0]
  const questions=[...lesson.questions].reverse()
  const responses=Object.fromEntries(questions.map(q=>[q.id,q.keys]))
  const report=await evaluate({...config,setup},{moduleId:lesson.id,questions,responses})
  assert.equal(report.suggestion.moduleId,'praktik-apache')
  assert.equal(report.decision.demo,false)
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
  const {feedbackFor}=await import('../src/topic-tree.ts')
  const {checkQuestion}=await import('../src/quiz.ts')
  const lesson=initial.config.course.lessons[1]
  const questions=lesson.questions.map((q,i)=>({...q,kind:'multi',options:['A','B','C'],keys:['A','B'],
    correctFeedback:'Benar '+i,wrongFeedback:'Tinjau '+i,explanation:''}))
  const policy={...initial.config.policy,partial:true}
  for(const [answer,credit] of [[['A'],0.5],[['C'],0],[['A','B'],1]]){
    const responses=Object.fromEntries(questions.map((q,i)=>[q.id,i===1?answer:q.keys]))
    const course={...initial.config.course,lessons:[{...lesson,questions}]}
    const {decision}=await evaluate({...initial.config,course,policy},
      {moduleId:lesson.id,questions:[...questions].reverse(),responses})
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
