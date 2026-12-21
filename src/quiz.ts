export type Question = Readonly<{
  id: string
  kind: 'single' | 'multi' | 'text' | 'number'
  correctFeedback?:string
  wrongFeedback?:string
  topic?:string
  reading?:string
  prompt: string
  options: readonly string[]
  keys: readonly string[]
  exact: boolean
  tolerance: number
  weight: number
  explanation: string
}>

export type Policy = Readonly<{
  method: 'weighted' | 'equal'
  partial: boolean
  penalty: number
  decimals: number
  pass: number
  low: number
  high: number
  shuffle: boolean
  mixOptions: boolean
  limit: number
  review: boolean
}>

export type Answer = readonly string[]
export type Responses = Readonly<Record<string, Answer>>
export const initialPolicy: Policy = {
  method: 'weighted', partial: false, penalty: 0, decimals: 1,
  pass: 70, low: 60, high: 80, shuffle: false, mixOptions: false, limit: 0, review: true
}

export function ensure(test: unknown, message: string): asserts test {
  if (!test) throw new Error(message)
}
export const between = (n: number, min: number, max: number) =>
  Number.isFinite(n) && n >= min && n <= max
export const validText = (s: string, limit = 5000) =>
  typeof s === 'string' && s.trim().length > 0 && s.length <= limit
export const validId = (s: string) => typeof s === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(s)
export const unique = (list: readonly string[]) => new Set(list).size === list.length
export const round = (n: number, digits: number) => Math.round((n + Number.EPSILON) * 10 ** digits) / 10 ** digits

export function freeze<T>(value: T): T {
  if (value && typeof value === 'object' && !Object.isFrozen(value)) {
    Object.freeze(value)
    Object.values(value).forEach(freeze)
  }
  return value
}

export function checkPolicy(p: Policy) {
  ensure(['weighted', 'equal'].includes(p.method) && between(p.penalty, 0, 100) &&
    Number.isInteger(p.decimals) && between(p.decimals, 0, 2) && between(p.pass, 0, 100),
    'Periksa metode, penalti, pembulatan, dan batas tuntas.')
  ensure(between(p.low, 0, 100) && between(p.high, 0, 100) && p.low < p.high,
    'Batas penguatan harus lebih kecil dari batas lanjutan, keduanya antara 0 dan 100.')
  ensure(Number.isInteger(p.limit) && between(p.limit, 0, 200) &&
    [p.partial, p.shuffle, p.mixOptions, p.review].every(v => typeof v === 'boolean'),
    'Jumlah soal harus bilangan bulat dari 0 sampai 200. Periksa juga opsi kuis.')
}

export const asNumber = (v: string) =>
  /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/.test(v.trim()) ? Number(v.replace(',', '.')) : NaN
const normalize = (v: string, exact: boolean) =>
  exact ? v.trim() : v.trim().replace(/\s+/g, ' ').toLocaleLowerCase('id')

export function checkQuestion(q: Question) {
  const legacy=q.correctFeedback===undefined&&q.wrongFeedback===undefined
  ensure(legacy||(validText(q.correctFeedback??'',1500)&&validText(q.wrongFeedback??'',1500)),
    'Lengkapi deskripsi benar dan salah, masing-masing maksimal 1.500 karakter.')
  ensure((q.topic===undefined||validText(q.topic,140))&&(q.reading===undefined||validText(q.reading,5000)),'Periksa judul dan isi submateri.')
  ensure(validId(q.id) && validText(q.prompt, 2000) && (validText(q.explanation, 3000)||(!legacy&&q.explanation==='')),
    'Periksa ID, pertanyaan dan panjang pembahasan.')
  ensure(between(q.weight, 0.01, 1000) && between(q.tolerance, 0, 1e9) && typeof q.exact === 'boolean',
    'Bobot harus 0,01 sampai 1.000 dan toleransi tidak boleh negatif.')
  ensure(Array.isArray(q.keys) && between(q.keys.length, 1, 30) && q.keys.every(k => validText(k, 500)) &&
    unique(q.keys) && Array.isArray(q.options), 'Isi kunci jawaban yang valid dan unik.')
  if (q.kind === 'single' || q.kind === 'multi') {
    ensure(between(q.options.length, 2, 30) && unique(q.options.map(o => normalize(o, false))) &&
      q.options.every(o => validText(o, 500)) && q.keys.every(k => q.options.includes(k)) &&
      (q.kind === 'multi' || q.keys.length === 1), 'Isi 2 sampai 30 pilihan berbeda dan pilih kunci yang sesuai.')
  } else {
    ensure(q.options.length === 0 && (q.kind === 'text' || (q.kind === 'number' &&
      q.keys.length === 1 && Number.isFinite(asNumber(q.keys[0])))), 'Periksa jenis isian atau kunci angka.')
  }
}

export function validAnswer(q: Question, a: Answer): boolean {
  return Array.isArray(a) && a.length > 0 && a.every(v => validText(v, 1000)) && unique(a) &&
    (q.kind === 'multi' || a.length === 1) &&
    (q.kind !== 'number' || Number.isFinite(asNumber(a[0]))) &&
    (!q.options.length || a.every(v => q.options.includes(v)))
}

function fraction(q: Question, a: Answer, partial: boolean) {
  if (q.kind === 'text') return Number(q.keys.some(k => normalize(k, q.exact) === normalize(a[0], q.exact)))
  if (q.kind === 'number') {
    const x = asNumber(a[0]), y = asNumber(q.keys[0])
    return Number(x === y || (q.tolerance > 0 && Math.abs(x - y) <= q.tolerance + Number.EPSILON * Math.abs(y)))
  }
  const hits = a.filter(v => q.keys.includes(v)).length
  if (q.kind === 'multi' && partial) return Math.max(0, (hits - (a.length - hits)) / q.keys.length)
  return Number(hits === q.keys.length && hits === a.length)
}

export function grade(questions: readonly Question[], answers: Responses, policy: Policy) {
  checkPolicy(policy)
  ensure(questions.length && unique(questions.map(q => q.id)), 'Belum ada soal atau ada ID soal yang sama.')
  const rows = questions.map((q, i) => {
    checkQuestion(q)
    const answer = answers[q.id]
    ensure(validAnswer(q, answer), 'Periksa jawaban nomor ' + (i + 1) + '.')
    const credit = fraction(q, answer, policy.partial)
    const weight = policy.method === 'equal' ? 1 : q.weight
    return { q, answer, credit, weight, points: weight * (credit || -policy.penalty / 100 || 0) } as const
  })
  const points = rows.reduce((s, r) => s + r.points, 0)
  const max = rows.reduce((s, r) => s + r.weight, 0)
  const score = round(Math.max(0, points / max * 100), policy.decimals)
  return freeze({ score, points, max, passed: score >= policy.pass, rows,
    correct: rows.filter(r => r.credit === 1).length, total: rows.length } as const)
}

function shuffled<T>(input: readonly T[]) {
  const copy = [...input]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j], copy[i]]
  }
  return copy
}
export function prepare(questions: readonly Question[], p: Policy) {
  const selected = (p.shuffle ? shuffled(questions) : questions).slice(0, p.limit || questions.length)
  return freeze(selected.map(q => p.mixOptions ? { ...q, options: shuffled(q.options) } : q))
}
