import { destinations, sources, checkModel } from './model.ts'
import type { Model } from './model.ts'
import { esc, btn } from './views.ts'
import { ensure } from './quiz.ts'

const numeric=(name:string,title:string,value:number) =>
  `<label>${esc(title)}<input name="${name}" type="number" step="any" required value="${value}"></label>`
const select=(name:string,options:readonly string[],labels:string[],value:string)=>
  `<select name="${name}">${options.map((key,i)=>`<option value="${key}" ${key===value?'selected':''}>${labels[i]}</option>`).join('')}</select>`
const sourceNames=['Nilai kuis','Rata-rata sebelumnya','Percobaan sebelumnya','Benar penuh','Total soal','Tidak benar penuh']

function branches(tree:Model['tree'],m:Model,path='') : string {
  if(!tree||'label' in tree) return ''
  return numeric('cut'+path,(path||'Akar')+' · '+m.features[tree.index].name+' ≤',tree.at)+
    branches(tree.left,m,path+'L')+branches(tree.right,m,path+'R')
}

export function modelForm(m:Model) {
  const size=JSON.stringify(m.tree??{}).split('"at":').length-1
  return `<form data-form="parameters"><h2>Parameter model</h2>
    <p>Perubahan di sini disalin ke editor. Aktifkan dengan menyimpan pengaturan model. Gunakan nilai sesuai pelatihan untuk evaluasi nyata.</p>
    <label>Nama model<input name="modelName" value="${esc(m.name)}" required maxlength="120"></label>
    <h3>Urutan masukan</h3>
    ${m.features.map((f,i)=>`<label>${i+1}. ${esc(f.name)}${select('src'+i,sources,sourceNames,f.source)}</label>
      <div class="columns">${numeric('offset'+i,'Pusat',f.center??0)}${numeric('scale'+i,'Skala',f.scale??1)}</div>`).join('')}
    <h3>Label keluaran</h3>
    ${m.labels.map((l,i)=>`<div class="columns"><label>Judul untuk ${esc(l.value)}<input name="title${i}" value="${esc(l.title)}" required maxlength="160"></label>
      <label>Jalur${select('route'+i,destinations,['Penguatan','Latihan','Lanjutan'],l.target)}</label></div>`).join('')}
    ${m.tree?`<h3>Batas cabang pohon</h3><small>L menuju anak kiri jika kondisi terpenuhi. R menuju anak kanan jika tidak.</small>
      ${size<=100?branches(m.tree,m):'<p>Ubah pohon besar di editor JSON.</p>'}`:''}
    ${m.linear?`<h3>Koefisien per label</h3>${m.linear.weights.map((w,i)=>`<details><summary>${esc(m.labels[i].value)}</summary>
      ${numeric('bias'+i,'Bias',m.linear!.bias[i])}${w.map((k,j)=>numeric('w'+i+'-'+j,m.features[j].name,k)).join('')}</details>`).join('')}`:''}
    <div class="actions">${btn('cancel','Batal')}<button type="submit" class="primary">Terapkan ke editor</button></div></form>`
}
export function applyParameters(m:Model,data:FormData) {
  const text=(key:string)=>String(data.get(key)??'').trim()
  function adjust(tree:Model['tree'],path=''):Model['tree'] {
    if(!tree||'label' in tree||!data.has('cut'+path)) return tree
    return {...tree,at:+text('cut'+path),left:adjust(tree.left,path+'L')!,right:adjust(tree.right,path+'R')!}
  }
  const updated:Model={...m,name:text('modelName'),
    features:m.features.map((f,i)=>({...f,source:text('src'+i) as typeof sources[number],center:+text('offset'+i),scale:+text('scale'+i)})),
    labels:m.labels.map((l,i)=>({...l,title:text('title'+i),target:text('route'+i) as typeof destinations[number]})),
    tree:adjust(m.tree),
    linear:m.linear?{weights:m.linear.weights.map((w,i)=>w.map((_,j)=>+text('w'+i+'-'+j))),bias:m.linear.bias.map((_,i)=>+text('bias'+i))}:undefined
  }
  checkModel(updated)
  const encoded=JSON.stringify(updated)
  ensure(encoded.length<=300000,'Model terlalu besar untuk editor.')
  return encoded
}
