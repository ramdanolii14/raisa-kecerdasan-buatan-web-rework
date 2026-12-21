import test from 'node:test'
import assert from 'node:assert/strict'
import {initial,checkConfig} from '../src/state.ts'
import {evaluate} from '../lib/engine.ts'

test('Soal buatan guru mengarahkan ke bacaan khusus',async()=>{
  const {config}=initial
  const q={...config.course.lessons[0].questions[0],id:'custom',topic:'Paket',reading:'Ulangi materi paket'}
  const lesson={...config.course.lessons[1],questions:[q]}
  const report=await evaluate({...config,course:{...config.course,lessons:[lesson]}},
    {moduleId:lesson.id,questions:[q],responses:{custom:[q.options.find(v=>!q.keys.includes(v))]}})
  assert.equal(report.decision.focus,q.topic)
  assert.equal(report.suggestion.reason,q.reading)
  assert.equal(report.engine,'python-v2')
})
test('Tujuan yang tidak ada ditolak',()=>{
  const setup={...initial.config.setup,routes:{...initial.config.setup.routes,practice:'missing'}}
  assert.throws(()=>checkConfig({...initial.config,setup}))
})
