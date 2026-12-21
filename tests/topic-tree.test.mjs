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
  for(let mask=0;mask<16;mask++){
    const state=attempt(mask)
    const {decision,suggestion}=state.history[0]
    assert.equal(suggestion.moduleId,mask===15?'multi-domain':mask===7?'praktik-apache':'konsep-web')
    const firstMiss=[1,2,4,8].findIndex(bit=>!(mask&bit))
    assert.equal(decision.details.split('\n').length,firstMiss<0?4:firstMiss+1)
    assert.match(results(state,0),/Pohon keputusan topik/)
  }
})

test('Tujuan pengajar dan aturan cadangan tetap berlaku',()=>{
  const {config}=initial
  const setup={...config.setup,routes:{...config.setup.routes,advanced:'praktik-apache'}}
  assert.equal(attempt(15,{...initial,config:{...config,setup}}).history[0].suggestion.moduleId,'praktik-apache')
  assert.equal(attempt(7,initial,'d4').history[0].decision.incomplete,true)
  assert.equal(attempt(15,{...initial,config:{...config,setup:{...setup,mode:'demo'}}}).history[0].decision.demo,false)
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
