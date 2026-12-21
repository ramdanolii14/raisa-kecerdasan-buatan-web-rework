import type {Lesson} from '../../src/course'

export default function Reading({lesson}:{lesson:Lesson}){
  const sections=lesson.body.trim().split(/^## /m).filter(Boolean).map(block=>{
    const [heading,...rest]=block.trim().split('\n')
    return block.startsWith(heading)&&rest.length&&lesson.body.includes('## '+heading)
      ? {heading,body:rest.join('\n')}:{heading:'',body:block}
  })
  return <article className="panel pad reading">
    <h2>Tujuan belajar</h2><p>{lesson.goal}</p>
    {sections.length>1&&<div className="contents">
      <h2>Isi bacaan</h2>
      <ol>{sections.map(({heading},i)=><li key={i}><a href={'#bagian-'+i}>{heading||'Pengantar'}</a></li>)}</ol>
    </div>}
    {sections.map(({heading,body},i)=><section className="chapter" id={'bagian-'+i} key={i}>
      {heading&&<h2>{heading}</h2>}
      {body.trim().split(/\n\s*\n/).map((para,n)=><p key={n}>{para}</p>)}
    </section>)}
    {lesson.example&&<section><h2>Contoh kerja</h2><pre>{lesson.example}</pre></section>}
    <section className="recap"><h2>Ringkasan</h2><p>{lesson.summary}</p></section>
    <section><h3>Sumber bacaan</h3><p className="citation">{lesson.source}</p></section>
  </article>
}
