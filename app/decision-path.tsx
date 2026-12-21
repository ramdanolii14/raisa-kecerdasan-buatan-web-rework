import type {Decision} from '../src/topic-tree'

export default function DecisionPath({decision}:{decision:Decision}){
  if(!decision.steps?.length){
    return <ol className="path">{decision.details.split('\n').map((step,i)=><li key={i}>{step}</li>)}</ol>
  }
  return <ol className="path branch-path">{decision.steps.map(step=>
    <li key={step.id}>
      <strong>{step.topic}</strong>
      <small>{step.credit===1?'Benar':step.credit>0?'Sebagian benar':'Salah'}</small>
      <p className="lines">{step.feedback}</p>
    </li>
  )}</ol>
}
