import test from 'node:test'
import assert from 'node:assert/strict'
import { initial } from '../src/state.ts'

test('Migrasi kelas bawaan lama mengganti materi dan mempertahankan setelan serta nilai',async()=>{
  const {migrate}=await import('../src/storage.ts')
  const prior={...initial,theme:'dark',read:[],current:'table',draft:null,history:[],config:{...initial.config,
    policy:{...initial.config.policy,pass:85},
    course:{...initial.config.course,topic:'Basis Data',lessons:initial.config.course.lessons.map((l,i)=>i?l:{...l,id:'table'})}}
  }
  const migrated=migrate(prior)
  assert.equal(migrated.config.course.topic,'Web Server')
  assert.equal(migrated.config.policy.pass,85)
  assert.equal(migrated.theme,'dark')
  assert.deepEqual(migrated.read,[])
})
