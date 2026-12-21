import type { Decision, Route } from './model.ts'
import type { grade } from './quiz.ts'

type Node = Route | Readonly<{id:string, topic:string, yes:Node, no:Node}>
const tree:Node = {
  id:'d1', topic:'Instalasi paket di Debian', no:'remedial',
  yes:{
    id:'d2', topic:'Penyuntingan berkas konfigurasi', no:'remedial',
    yes:{
      id:'d3', topic:'Pengujian halaman dari komputer klien', no:'remedial',
      yes:{id:'d4', topic:'Pengenalan layanan Apache', no:'practice', yes:'advanced'}
    }
  }
}

const titles = {
  remedial:'Belum siap · penguatan konsep',
  practice:'Siap · tugas praktik Apache',
  advanced:'Menguasai · tantangan multi-domain'
}

export function topicDecision(result:ReturnType<typeof grade>):Decision|null {
  const answers = new Map(result.rows.map(r=>[r.q.id,r.credit===1] as const))
  // Validate the whole diagnostic before taking even an early exit.
  if (!['d1','d2','d3','d4'].every(id=>answers.has(id))) return null
  let node:Node = tree
  const steps:string[] = []
  while (typeof node !== 'string') {
    const passed = answers.get(node.id)
    steps.push(node.topic + (passed ? ' dijawab benar.' : ' perlu dipelajari kembali.'))
    node = passed ? node.yes : node.no
  }
  return {
    name:'Pohon keputusan topik', demo:false, error:'',
    label:{value:node,target:node,title:titles[node]},
    details:steps.join('\n')
  }
}
