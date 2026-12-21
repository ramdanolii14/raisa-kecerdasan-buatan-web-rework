'use server'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {db,digest} from '../lib/db'
import {initial,validateState} from '../src/state'
const derive=promisify(scrypt)

export async function authenticate(form:FormData){
  const username=String(form.get('username')??'').trim().toLowerCase()
  const password=String(form.get('password')??'')
  const register=form.get('mode')==='register'
  if(!/^[a-z0-9._-]{3,40}$/.test(username)||password.length<10||password.length>128)
    redirect('/?error=format')
  await db.query('DELETE FROM login_limits WHERE until_at<=now()')
  const limit=await db.query(`INSERT INTO login_limits VALUES ($1,1,now()+interval '10 minutes')
    ON CONFLICT(username) DO UPDATE SET attempts=login_limits.attempts+1 RETURNING attempts`,[username])
  if(limit.rows[0].attempts>12) redirect('/?error=limit')
  const user=(await db.query('SELECT id,password_hash FROM accounts WHERE username=$1',[username])).rows[0]
  const salt=user?.password_hash.split(':')[0]??randomBytes(16).toString('hex')
  const key=await derive(password,salt,64) as Buffer
  let id=user?.id
  if(register){
    const result=await db.query(`WITH added AS (
      INSERT INTO accounts(username,password_hash,role) VALUES($1,$2,$4)
      ON CONFLICT DO NOTHING RETURNING id)
      INSERT INTO workspaces(account_id,data) SELECT id,$3::jsonb FROM added RETURNING account_id`,
      [username,salt+':'+key.toString('hex'),JSON.stringify(initial),form.get('role')==='teacher'?'teacher':'student'])
    if(!result.rowCount) redirect('/?error=taken&register=1')
    id=result.rows[0].account_id
  }else if(!user||!timingSafeEqual(key,Buffer.from(user.password_hash.split(':')[1],'hex'))){
    redirect('/?error=login')
  }
  const token=randomBytes(32).toString('hex')
  await db.query('DELETE FROM login_limits WHERE username=$1',[username])
  await db.query('DELETE FROM sessions WHERE expires_at<=now()')
  await db.query("INSERT INTO sessions VALUES($1,$2,now()+interval '14 days')",[digest(token),id])
  const jar=await cookies()
  jar.set('raisa',token,{httpOnly:true,sameSite:'lax',secure:process.env.APP_HTTPS==='true',path:'/',maxAge:1209600})
  redirect('/')
}

export async function logout(){
  const jar=await cookies()
  await db.query('DELETE FROM sessions WHERE token_hash=$1',[digest(jar.get('raisa')?.value??'')])
  jar.delete('raisa')
  redirect('/')
}

export async function save(account:string,revision:number,raw:string){
  const token=(await cookies()).get('raisa')?.value
  if(!token||typeof account!=='string'||!Number.isSafeInteger(revision)) return false
  if(typeof raw!=='string'||Buffer.byteLength(raw)>4000000) return false
  validateState(JSON.parse(raw))
  const result=await db.query(`UPDATE workspaces w SET data=$1::jsonb,revision=revision+1,updated_at=now()
    FROM sessions s WHERE s.token_hash=$2 AND s.expires_at>now() AND w.account_id=s.account_id
    AND EXISTS (SELECT 1 FROM accounts WHERE id=w.account_id AND role='teacher') AND w.account_id=$3 AND w.revision=$4`,[raw,digest(token),account,revision])
  return result.rowCount===1
}
