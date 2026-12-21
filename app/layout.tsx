import '../src/app.css'
import './web.css'
export const metadata={title:'SIMA',description:'Belajar membangun web server dengan asesmen dan praktik Apache.'}
export default function Layout({children}:{children:React.ReactNode}){
  return <html lang="id" suppressHydrationWarning><body>{children}</body></html>
}
