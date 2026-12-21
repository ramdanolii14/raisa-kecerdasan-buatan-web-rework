import { between, ensure, freeze, round, unique, validText } from './quiz.ts'
import type { Policy } from './quiz.ts'
import { demo } from './demo.ts'

export const sources = ['quiz_score', 'previous_average', 'attempt_count', 'correct', 'total', 'incorrect'] as const
type Source = typeof sources[number]
type Feature = Readonly<{ name: string, source: Source, center?: number, scale?: number, min?: number, max?: number }>
type Tree = Readonly<{label: string}> | Readonly<{index: number, at: number, left: Tree, right: Tree}>
export const destinations = ['remedial','practice','advanced'] as const
export type Route = typeof destinations[number]
type Label = Readonly<{ value: string, title: string, target: Route }>
export type Model = Readonly<{
  format: 'raisa-1', name: string, demo?: boolean,
  features: readonly Feature[], labels: readonly Label[], tree?: Tree,
  linear?: Readonly<{weights: readonly (readonly number[])[], bias: readonly number[]}>
}>
export type Setup = Readonly<{
  mode: 'rules' | 'demo' | 'model'
  custom: Model | null
  // Tujuan per jalur. ID kosong memakai navigasi relatif ke modul saat ini.
  routes: Readonly<Record<Route, string>>
}>
export const initialSetup: Setup = freeze({
  mode: 'rules', custom: null, routes: {remedial:'',practice:'',advanced:''}
})
export const builtin = freeze(demo)
export const modelFor = (s: Setup) => s.mode === 'rules' ? null : s.mode === 'demo' ? builtin : s.custom
export const modeName = (s: Setup) => s.mode === 'rules' ? 'Aturan nilai' :
  s.mode === 'demo' || s.custom?.demo ? 'Demo sintetis' : s.custom?.name ?? 'Model belum dikonfigurasi'

export function checkModel(m: Model) {
  ensure(m?.format === 'raisa-1' && validText(m.name, 120) && (m.demo == null || typeof m.demo === 'boolean'),
    'Gunakan model JSON raisa-1 dengan nama yang jelas.')
  ensure(Array.isArray(m.features) && between(m.features.length,1,32) && unique(m.features.map(f=>f.name)),
    'Masukkan 1 sampai 32 fitur dengan nama berbeda sesuai urutan pelatihan.')
  for (const f of m.features) {
    ensure(validText(f.name,80) && sources.includes(f.source) &&
      (f.center === undefined || Number.isFinite(f.center)) &&
      (f.scale === undefined || (Number.isFinite(f.scale) && f.scale > 0)) &&
      (f.min === undefined || Number.isFinite(f.min)) && (f.max === undefined || Number.isFinite(f.max)) &&
      (f.min === undefined || f.max === undefined || f.min <= f.max),
      'Periksa sumber, batas, pusat dan skala setiap fitur.')
  }
  ensure(Array.isArray(m.labels) && between(m.labels.length,2,50) &&
    m.labels.every(l => validText(l.value,80) && validText(l.title,160) && destinations.includes(l.target)) &&
    unique(m.labels.map(l=>l.value)), 'Setiap label harus unik dan memiliki judul serta tujuan belajar.')
  ensure(Boolean(m.tree) !== Boolean(m.linear), 'Pilih satu jenis model, tree atau linear.')
  if (m.tree) {
    const walk = (node: Tree, depth: number): void => {
      ensure(depth <= 48 && node && typeof node === 'object', 'Struktur pohon tidak lengkap atau terlalu dalam.')
      if ('label' in node) {
        ensure(m.labels.some(l=>l.value===node.label), 'Label pada daun pohon belum memiliki tujuan.')
        return
      }
      ensure(Number.isInteger(node.index) && between(node.index,0,m.features.length-1) &&
        Number.isFinite(node.at), 'Indeks fitur atau batas cabang pohon tidak valid.')
      walk(node.left,depth+1)
      walk(node.right,depth+1)
    }
    walk(m.tree,0)
  } else {
    const linear = m.linear!
    ensure(Array.isArray(linear.weights) && Array.isArray(linear.bias) &&
      linear.weights.length === m.labels.length && linear.bias.length === m.labels.length &&
      linear.bias.every(Number.isFinite) && linear.weights.every(w => Array.isArray(w) &&
        w.length === m.features.length && w.every(Number.isFinite)), 'Dimensi bobot atau bias tidak cocok.')
  }
}

export type Input = Readonly<Record<Source, number>>
export function features(score: number, correct: number, total: number, previous: readonly number[]): Input {
  ensure(between(score,0,100) && previous.every(v => between(v,0,100)) &&
    Number.isInteger(correct) && Number.isInteger(total) && total > 0 && between(correct,0,total),
    'Nilai atau jumlah jawaban tidak valid untuk prediksi.')
  return freeze({quiz_score:score, correct, total, incorrect:total-correct, attempt_count:previous.length,
    previous_average:previous.length ? round(previous.reduce((a,b)=>a+b,0)/previous.length,1) : 0})
}
export function predict(m: Model, input: Input) {
  checkModel(m)
  const vector = m.features.map(f => {
    const v = input[f.source]
    ensure(between(v,f.min ?? -Infinity,f.max ?? Infinity), 'Masukan di luar rentang fitur ' + f.name + '.')
    const x = (v - (f.center ?? 0)) / (f.scale ?? 1)
    const value = m.tree ? Math.fround(x) : x
    ensure(Number.isFinite(value), 'Praproses menghasilkan angka tidak valid.')
    return value
  })
  if (m.tree) {
    let node = m.tree
    while ('index' in node) node = vector[node.index] <= node.at ? node.left : node.right
    const value = node.label
    const label = m.labels.find(l => l.value === value)
    ensure(label, 'Label keluaran belum dipetakan.')
    return freeze({label,vector})
  }
  const linear = m.linear!
  const scores = linear.weights.map((w,i)=>w.reduce((sum,k,j)=>sum+k*vector[j],linear.bias[i]))
  ensure(scores.every(Number.isFinite), 'Skor model tidak valid.')
  return freeze({label:m.labels[scores.indexOf(Math.max(...scores))],vector})
}

const rules: Readonly<Record<Route, Label>> = {
  remedial:{value:'remedial',title:'Perkuat konsep dasar',target:'remedial'},
  practice:{value:'practice',title:'Latihan terarah',target:'practice'},
  advanced:{value:'advanced',title:'Lanjutkan pembelajaran',target:'advanced'}
}
export type Decision = Readonly<{
  name:string, demo:boolean, label:Label | null, error:string, details:string
}>
export function decide(setup: Setup, input: Input, policy: Policy): Decision {
  const name = modeName(setup)
  const m = modelFor(setup)
  const synthetic = Boolean(m?.demo)
  if (setup.mode === 'rules') {
    const route = input.quiz_score < policy.low ? 'remedial' : input.quiz_score < policy.high ? 'practice' : 'advanced'
    const reason = route === 'remedial' ? 'di bawah ' + policy.low :
      route === 'practice' ? 'antara ' + policy.low + ' dan kurang dari ' + policy.high : 'minimal ' + policy.high
    return { name, demo:false, label:rules[route],error:'',details:'Nilai ' + input.quiz_score + ' masuk rentang ' + reason + '.' }
  }
  try {
    ensure(m, 'Model belum dikonfigurasi.')
    const {label,vector} = predict(m,input)
    return {name, demo:synthetic,label,error:'',details:m.features.map((f,i)=>f.name + ' = ' + vector[i]).join(' · ')}
  } catch (e) {
    return {name,demo:synthetic,label:null,details:'',error:e instanceof Error ? e.message : 'Prediksi gagal.'}
  }
}
