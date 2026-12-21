import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, start, submit, validateState, checkConfig } from '../src/state.ts'

const lessons=initial.config.course.lessons
function finish(s, correct){
  const opened=start(s,lessons[0])
  const answers=Object.fromEntries(opened.draft.questions.map((q,i)=>[q.id,i<correct?q.keys:
    q.options.length?[q.options.find(o=>!q.keys.includes(o))]:['0']]))
  return submit({...opened,draft:{...opened.draft,responses:answers}},new Date().toISOString())
}
test('Cadangan dengan label nilai palsu ditolak',()=>{
  const result=finish(initial,3)
  assert.deepEqual(validateState(JSON.parse(JSON.stringify(result))),result)
  const damaged=structuredClone(result)
  damaged.history[0].result.score=17
  assert.throws(()=>validateState(damaged))
})
test('Setiap submateri yang salah dipilih sesuai urutan guru',()=>{
  for(const lesson of lessons){
    for(const missed of lesson.questions){
      const state=start(initial,lesson)
      const responses=Object.fromEntries(lesson.questions.map(q=>[q.id,q===missed?[q.options.find(v=>!q.keys.includes(v))??'salah']:q.keys]))
      const {decision}=submit({...state,draft:{...state.draft,responses}},new Date().toISOString()).history[0]
      assert.ok(decision.focus)
      assert.ok(decision.reading)
      assert.equal(decision.details.split('\n').length,lesson.questions.indexOf(missed)+1)
    }
  }
})
test('Soal buatan guru mengarahkan ke bacaan khusus',()=>{
  const q={...lessons[0].questions[0],id:'custom',topic:'Paket',reading:'Ulangi materi paket'}
  const l={...lessons[1],questions:[q]}
  const state=start({...initial,config:{...initial.config,course:{...initial.config.course,lessons:[l]}}},l)
  const attempt=submit({...state,draft:{...state.draft,responses:{custom:[q.options[1]]}}},new Date().toISOString()).history[0]
  assert.equal(attempt.decision.focus,q.topic)
  assert.equal(attempt.suggestion.reason,q.reading)
})
test('Tujuan yang tidak ada ditolak',()=>{
  const setup={...initial.config.setup,routes:{...initial.config.setup.routes,practice:'missing'}}
  assert.throws(()=>checkConfig({...initial.config,setup}))
})
