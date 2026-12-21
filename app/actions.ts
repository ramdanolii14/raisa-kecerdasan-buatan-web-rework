'use server'
import {randomBytes,scrypt,timingSafeEqual} from 'node:crypto'
import {promisify} from 'node:util'
import {cookies} from 'next/headers'
import {redirect} from 'next/navigation'
import {revalidatePath} from 'next/cache'
import {db,digest,session} from '../lib/db'
import {verify} from '../lib/engine'
import {initial,validateState} from '../src/state'
const derive=promisify(scrypt)

export async function authenticate(form:FormData){
  const username=String(form.get('username')??'').trim().toLowerCase()
  const password=String(form.get('password')??'')
  if(!/^[a-z0-9._-]{3,40}$/.test(username)||password.length<10||password.length>128)
    redirect('/?error=format')
  await db.query('DELETE FROM login_limits WHERE until_at<=now()')
  const limit=await db.query(`INSERT INTO login_limits VALUES ($1,1,now()+interval '10 minutes')
    ON CONFLICT(username) DO UPDATE SET attempts=login_limits.attempts+1 RETURNING attempts`,[username])
  if(limit.rows[0].attempts>12) redirect('/?error=limit')
  const user=(await db.query('SELECT id,password_hash FROM accounts WHERE username=$1',[username])).rows[0]
  const salt=user?.password_hash.split(':')[0]??randomBytes(16).toString('hex')
  const key=await derive(password,salt,64) as Buffer
  const id=user?.id
  if(!user||!timingSafeEqual(key,Buffer.from(user.password_hash.split(':')[1],'hex'))) redirect('/?error=login')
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

export async function verifyBackup(raw:string){
  if(typeof raw!=='string'||Buffer.byteLength(raw)>4000000)return false
  const user=await session()
  if(user?.role!=='teacher')return false
  const state=validateState(JSON.parse(raw))
  return !state.history.length||await verify(state.history)
}

export async function save(account:string,revision:number,raw:string){
  const token=(await cookies()).get('raisa')?.value
  if(!token||typeof account!=='string'||!Number.isSafeInteger(revision)) return false
  if(typeof raw!=='string'||Buffer.byteLength(raw)>4000000) return false
  const state=validateState(JSON.parse(raw))
  if(state.history.length){
    const user=await session()
    if(user?.role!=='teacher'||user.id!==account||!await verify(state.history))return false
  }
  const result=await db.query(`UPDATE workspaces w SET data=$1::jsonb,revision=revision+1,updated_at=now()
    FROM sessions s WHERE s.token_hash=$2 AND s.expires_at>now() AND w.account_id=s.account_id
    AND EXISTS (SELECT 1 FROM accounts WHERE id=w.account_id AND role='teacher') AND w.account_id=$3 AND w.revision=$4`,[raw,digest(token),account,revision])
  return result.rowCount===1
}

async function hashPassword(password:string){
  const salt=randomBytes(16).toString('hex')
  return salt+':'+((await derive(password,salt,64)) as Buffer).toString('hex')
}

export async function manageStudent(_: {message:string,password:string},form:FormData){
  const user=await session()
  if(user?.role!=='teacher')redirect('/')
  const id=String(form.get('id')??'')
  const username=String(form.get('username')??'').trim().toLowerCase()
  const name=String(form.get('name')??'').trim()
  if(!id&&(!/^[a-z0-9._-]{3,40}$/.test(username)||!name||name.length>100))
    return {message:'Periksa nama lengkap dan nama pengguna.',password:''}
  const password='SIMA-'+randomBytes(9).toString('base64url')
  const hash=await hashPassword(password)
  if(id){
    const changed=await db.query(`WITH changed AS (
      UPDATE accounts SET password_hash=$1,temporary=true
      WHERE id::text=$2 AND teacher_id=$3 AND role='student' RETURNING id),
      removed AS (DELETE FROM sessions WHERE account_id IN (SELECT id FROM changed))
      SELECT id FROM changed`,[hash,id,user.id])
    if(!changed.rowCount)return {message:'Akun tidak ditemukan.',password:''}
  }else{
    const result=await db.query(`WITH added AS (
      INSERT INTO accounts(username,full_name,password_hash,role,teacher_id,temporary)
      VALUES ($1,$2,$3,'student',$4,true) ON CONFLICT DO NOTHING RETURNING id)
      INSERT INTO workspaces(account_id,data) SELECT id,$5::jsonb FROM added`,
      [username,name,hash,user.id,JSON.stringify(initial)])
    if(!result.rowCount)return {message:'Nama pengguna sudah digunakan.',password:''}
  }
  revalidatePath('/')
  return {message:id?'Kata sandi lama dinonaktifkan.':'Akun '+username+' berhasil dibuat.',password}
}

export async function replacePassword(form:FormData){
  const user=await session()
  if(!user?.temporary||user.role!=='student')redirect('/')
  const password=String(form.get('new')??'')
  if(password.length<10||password.length>128||password!==form.get('repeat')||/^(SIMA|Raisa)-/.test(password))
    redirect('/?error=password')
  const token=(await cookies()).get('raisa')?.value
  const updated=await db.query(`UPDATE accounts a SET password_hash=$1,temporary=false
    WHERE a.id=$2 AND temporary AND EXISTS (SELECT 1 FROM sessions WHERE account_id=a.id AND token_hash=$3)`,
    [await hashPassword(password),user.id,digest(token??'')])
  if(!updated.rowCount)redirect('/')
  await db.query('DELETE FROM sessions WHERE account_id=$1 AND token_hash<>$2',[user.id,digest(token??'')])
  redirect('/murid')
}
