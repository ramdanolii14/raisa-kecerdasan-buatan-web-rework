import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { builtin, checkModel, decide, predict, features, initialSetup } from '../src/model.ts'
import { initial, start, submit, validateState, checkConfig } from '../src/state.ts'

const lessons=initial.config.course.lessons
const reference=JSON.parse(readFileSync(new URL('./reference.json',import.meta.url),'utf8'))
const custom = {format:'raisa-1',name:'Uji teknis',features:[{name:'benar',source:'correct',center:2,scale:2}],
  labels:[{value:'A',title:'Latihan',target:'practice'},{value:'B',title:'Lanjut',target:'advanced'}],
  linear:{weights:[[-1],[1]],bias:[0,0]}}
test('Pohon demo setara dengan 120 pemanggilan scikit-learn sintetis',()=>{
  assert.equal(reference.length,120)
  for(const [[score,avg,n],label] of reference) {
    const v=features(score,1,3,Array(n).fill(avg))
    const r=predict(builtin,{...v,previous_average:avg})
    assert.equal(r.label.value,label)
    assert.deepEqual(r.vector,[score,avg,n])
  }
})
test('Urutan dan skala fitur berasal dari konfigurasi',()=>{
  const v=features(75,3,4,[50,100])
  assert.deepEqual(v,{quiz_score:75,correct:3,total:4,incorrect:1,attempt_count:2,previous_average:75})
  assert.equal(predict(custom,v).label.value,'B')
  assert.equal(predict(custom,features(95,1,4,[])).label.value,'A')
  assert.throws(()=>checkModel({...custom,linear:{weights:[],bias:[]}}))
  assert.throws(()=>checkModel({...custom,labels:[]}))
  assert.throws(()=>checkModel({...custom,features:[{name:'x',source:'missing'}]}))
  assert.throws(()=>checkModel({...builtin,tree:{label:'zzz'}}))
})
test('Model hilang atau masukan di luar domain tidak dialihkan ke demo',()=>{
  for(const model of [null,{...custom,features:[{name:'benar',source:'correct',min:4}]}]) {
    const d=decide({...initialSetup,mode:'model',custom:model},features(100,3,3,[]),initial.config.policy)
    assert.ok(d.error)
    assert.equal(d.label,null)
  }
})
function finish(s, correct){
  const opened=start(s,lessons[0])
  const answers=Object.fromEntries(opened.draft.questions.map((q,i)=>[q.id,i<correct?q.keys:
    q.options.length?[q.options.find(o=>!q.keys.includes(o))]:['0']]))
  return submit({...opened,draft:{...opened.draft,responses:answers}},new Date().toISOString())
}
test('Aturan, demo, model impor dan tujuan khusus benar-benar mengubah langkah berikutnya',()=>{
  checkConfig(initial.config)
  assert.equal(finish(initial,0).history[0].suggestion.action,'read')
  assert.equal(finish(initial,2).history[0].decision.label.title,'Belum siap · penguatan konsep')
  assert.equal(finish(initial,3).history[0].decision.label.title,'Siap · tugas praktik Apache')
  assert.equal(finish(initial,4).history[0].decision.label.title,'Menguasai · tantangan multi-domain')
  assert.equal(finish(initial,3).history[0].suggestion.moduleId,'praktik-apache')
  assert.equal(finish(initial,4).history[0].suggestion.moduleId,'multi-domain')
  const demo={...initial,config:{...initial.config,setup:{...initial.config.setup,mode:'demo'}}}
  const first=finish(demo,4)
  assert.equal(first.history[0].decision.label.value,'practice')
  const next=finish(first,4)
  assert.equal(next.history[0].suggestion.moduleId,'multi-domain')
  assert.equal(finish(demo,0).history[0].decision.label.value,'remedial')
  assert.equal(first.history.length,1)
  const setup={...initialSetup,mode:'model',custom,routes:{...initialSetup.routes,advanced:'multi-domain'}}
  const result=finish({...initial,config:{...initial.config,setup}},3)
  assert.equal(result.history[0].suggestion.moduleId,'multi-domain')
  assert.equal(result.history[0].decision.demo,false)
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(result))),result)
  const damaged=structuredClone(result)
  damaged.history[0].result.score=17
  assert.throws(()=>validateState(damaged))
  assert.throws(()=>checkConfig({...initial.config,setup:{...setup,routes:{...setup.routes,practice:'missing'}}}))
})
