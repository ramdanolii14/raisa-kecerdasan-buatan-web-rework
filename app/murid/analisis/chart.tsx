'use client'
import {useEffect,useRef} from 'react'
import {Chart,BarController,BarElement,CategoryScale,LinearScale,Tooltip} from 'chart.js'
import type {ModuleAnalysis} from '../../../lib/engine'

Chart.register(BarController,BarElement,CategoryScale,LinearScale,Tooltip)
type Datum=Pick<ModuleAnalysis,'number'|'title'|'prediction'|'score'>
const colors={Rendah:'#bd5335',Sedang:'#b47a13',Tinggi:'#11776b'}

export default function ScoreChart({data}:{data:Datum[]}){
  const canvas=useRef<HTMLCanvasElement>(null)
  useEffect(()=>{
    if(!canvas.current)return
    const chart=new Chart(canvas.current,{
      type:'bar',
      data:{labels:data.map(m=>'Modul '+m.number),datasets:[{
        data:data.map(m=>m.score),backgroundColor:data.map(m=>m.prediction?colors[m.prediction]:'#dae4e7'),
        borderRadius:6,borderSkipped:false,barThickness:20
      }]},
      options:{
        responsive:true,maintainAspectRatio:false,indexAxis:'y',animation:false,
        layout:{padding:{right:54}},
        scales:{
          x:{min:0,max:100,border:{display:false},grid:{color:'#e1e9eb'},ticks:{stepSize:20,color:'#566b73'}},
          y:{grid:{display:false},border:{display:false},ticks:{autoSkip:false,color:'#213c43',padding:8}}
        },
        plugins:{tooltip:{callbacks:{
          title:rows=>data[rows[0].dataIndex].title,
          label:row=>data[row.dataIndex].prediction+' · '+row.formattedValue+' / 100'
        }}}
      },
      plugins:[{id:'scores',afterDatasetsDraw({ctx,scales,chartArea}){
        ctx.save()
        ctx.font='bold 12px system-ui'
        ctx.textBaseline='middle'
        data.forEach((m,i)=>{
          const y=scales.y.getPixelForTick(i)
          ctx.fillStyle=m.prediction?colors[m.prediction]:'#617379'
          if(m.score===null)ctx.fillText('Belum dikerjakan',chartArea.left+6,y)
          else ctx.fillText(m.score.toLocaleString('id-ID'),chartArea.right+10,y)
        })
        ctx.restore()
      }}]
    })
    return ()=>chart.destroy()
  },[data])
  return <div className="analysis-chart" style={{height:data.length*48+38}}>
    <canvas ref={canvas} role="img" aria-label="Grafik nilai tiap modul. Rincian nilai tersedia di daftar modul."/>
  </div>
}
