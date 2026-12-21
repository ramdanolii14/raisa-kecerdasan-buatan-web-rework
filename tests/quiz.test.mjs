import test from 'node:test'
import assert from 'node:assert/strict'
import { grade, initialPolicy as policy, prepare, freeze } from '../src/quiz.ts'

const a = freeze({id:'a',kind:'multi',prompt:'Pilih dua',keys:['A','B'],options:['A','B','C'],
  explanation:'Contoh uji.',weight:3,exact:false,tolerance:0})
const b = {...a, id:'b',kind:'text',keys:['SQL','structured query language'],options:[],weight:1}
test('Nilai penuh, parsial, penalti, batas tuntas dan bobot setara',()=>{
  const answers = {a:['A'],b:[' sql ']}
  assert.equal(grade([a,b],answers,policy).score,25)
  assert.equal(grade([a,b],answers,{...policy,partial:true}).score,62.5)
  assert.equal(grade([a,b],answers,{...policy,penalty:20}).score,10)
  assert.equal(grade([a,b],answers,{...policy,method:'equal',pass:50}).passed,true)
  assert.equal(grade([a],{a:['A','C']},{...policy,partial:true}).score,0)
  assert.equal(grade([a],{a:['B','A']},policy).score,100)
  assert.equal(grade([{...b,exact:true}],answers,policy).score,0)
})
test('Toleransi angka, koma desimal, dan jawaban tidak valid',()=>{
  const q = {...b,kind:'number',keys:['2.5'],tolerance:.1}
  assert.equal(grade([q],{b:['2,6']},policy).score,100)
  assert.equal(grade([q],{b:['3']},policy).score,0)
  for (const bad of [[],[' '],['3e'],['abc']]) assert.throws(()=>grade([q],{b:bad},policy))
  for (const bad of [['A','A'],['X']]) assert.throws(()=>grade([a],{a:bad},policy))
  assert.throws(()=>grade([a],{},policy))
  assert.throws(()=>grade([],{},policy))
  assert.throws(()=>grade([a],{a:['A']},{...policy,low:85}))
})
test('Pengacakan tidak mengubah bank soal atau kunci',()=>{
  const list=prepare([a,b],{...policy,mixOptions:true,limit:1})
  assert.deepEqual(a.options,['A','B','C'])
  assert.equal(grade(list,{a:['A','B']},policy).score,100)
  assert.throws(()=>list.push(a))
})
