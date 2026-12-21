import test from 'node:test'
import assert from 'node:assert/strict'
import {course,currentCourse} from '../src/course.ts'
import {additions as legacy} from '../src/legacy-questions.ts'
import {initial,checkConfig} from '../src/state.ts'

test('Empat modul memiliki bacaan, contoh, rangkuman, sumber dan sepuluh soal',()=>{
  checkConfig(initial.config)
  for(const l of course.lessons){
    assert.ok(l.body.split(/\s+/).length>400)
    assert.ok(l.body.match(/^## /gm).length>=6)
    assert.match(l.source,/hlm\. PDF/i)
    assert.ok(l.example&&l.summary)
    assert.equal(l.questions.length,10)
  }
  const multi=course.lessons[3].body
  assert.match(multi,/150\.150\.10\.3\/praktik/)
  assert.match(multi,/192\.168\.10\.3 dan \/data\/website3/)
})

test('Kelas versi dua mempertahankan isi guru, penghapusan dan urutan soal',()=>{
  const old=legacy.diagnostik
  const changed={...old[1],reading:'Catatan praktik guru'}
  const l={...course.lessons[0],body:'Bacaan guru',source:'Dokumen kelas',questions:[changed,old[0]]}
  const saved={...course,bankVersion:2,lessons:[l]}
  const upgraded=currentCourse(saved)
  const updated=upgraded.lessons[0]
  assert.equal(updated.body,l.body)
  assert.equal(updated.source,l.source)
  assert.deepEqual(updated.questions[0],changed)
  assert.equal(updated.questions[1].topic,'Sumber paket')
  assert.equal(updated.questions.length,2)
  assert.deepEqual(currentCourse(upgraded),upgraded)
})
