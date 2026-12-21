import {rulesOnly} from '../src/state'
import {Pool} from 'pg'
import {cookies} from 'next/headers'
import {createHash} from 'node:crypto'

const scope=globalThis as typeof globalThis & {pool?:Pool}
export const db=scope.pool??=new Pool({connectionString:process.env.DATABASE_URL,max:8})
export const digest=(token:string)=>createHash('sha256').update(token).digest('hex')
export async function session(){
  const token=(await cookies()).get('raisa')?.value
  if(!token) return null
  const result=await db.query(`
    SELECT a.id,a.username,a.role,a.teacher_id,a.room_code,a.full_name,a.temporary,w.revision,w.data FROM sessions s
    JOIN accounts a ON a.id=s.account_id JOIN workspaces w ON w.account_id=a.id
    WHERE s.token_hash=$1 AND s.expires_at>now()`,[digest(token)])
  const user=result.rows[0]
  if(user)user.data.config=rulesOnly(user.data.config)
  return user??null
}
