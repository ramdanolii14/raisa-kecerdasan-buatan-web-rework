import test from 'node:test'
import assert from 'node:assert/strict'
import {initial} from '../src/state.ts'
import {checkPolicy} from '../src/quiz.ts'
import {evaluate,prepare} from '../lib/engine.ts'

test('Pengacakan mempertahankan bank soal dan kunci',async()=>{
  const {config}=initial
  const {questions:bank,id}=config.course.lessons[0]
  const snapshot=structuredClone(bank)
  const questions=await prepare(bank,{...config.policy,shuffle:true,mixOptions:true,limit:5})
  assert.deepEqual(bank,snapshot)
  assert.equal(questions.length,5)
  const responses=Object.fromEntries(questions.map(q=>[q.id,q.keys]))
  const report=await evaluate(config,{questions,responses,moduleId:id})
  assert.equal(report.score,100)
  assert.equal(report.decision.incomplete,true)
  assert.equal(report.passed,true)
  assert.throws(()=>checkPolicy({...config.policy,low:85}))
})
