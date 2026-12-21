import {BookOpen,ChartNoAxesColumn,GraduationCap,History,LogOut,Settings,Users} from 'lucide-react'
import {logout} from './actions'

type Props={role:'teacher'|'student',name:string,active:string}
const teacherLinks=[
  ['Murid','/',Users],['Hasil Belajar','/?view=results',ChartNoAxesColumn],['Pengaturan','/?view=settings',Settings]
] as const
const studentLinks=[
  ['Materi','/murid',BookOpen],['Analisis','/murid/analisis',ChartNoAxesColumn],['Riwayat','/murid?view=history',History]
] as const

export default function Navbar({role,name,active}:Props){
  const teacher=role==='teacher'
  return <header className="dock">
    <div className="dock-inner">
      <a className="wordmark" href={teacher?'/':'/murid'}>
        <span><GraduationCap size={24}/></span>SIMA
      </a>
      <nav aria-label="Navigasi utama">
        {(teacher?teacherLinks:studentLinks).map(([label,href,Icon])=>
          <a key={href} href={href} aria-current={active===label?'page':undefined}><Icon size={17}/>{label}</a>)}
      </nav>
      <div className="identity">
        <div><b>{name}</b><small>{teacher?'Guru':'Murid'}</small></div>
        <form action={logout}><button aria-label="Keluar" title="Keluar"><LogOut size={18}/></button></form>
      </div>
    </div>
  </header>
}
