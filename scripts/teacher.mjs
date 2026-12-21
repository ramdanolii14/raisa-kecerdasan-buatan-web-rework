import env from '@next/env'
import pg from 'pg'
import {randomBytes,scryptSync} from 'node:crypto'
import {initial} from '../src/state.ts'
env.loadEnvConfig(process.cwd())
const name=process.argv[2]?.toLowerCase()
if(!process.env.DATABASE_URL||!name||!/^[a-z0-9._-]{3,40}$/.test(name))throw Error('Periksa DATABASE_URL dan nama pengguna.')
const password=process.env.RAISA_PASSWORD||randomBytes(15).toString('base64url')
if(password.length<10||password.length>128)throw Error('Panjang kata sandi 10 sampai 128 karakter.')
const salt=randomBytes(16).toString('hex')
const hash=salt+':'+scryptSync(password,salt,64).toString('hex')
const db=new pg.Client({connectionString:process.env.DATABASE_URL})
await db.connect()
try {
  const added=await db.query(`WITH created AS (
    INSERT INTO accounts(username,password_hash,role) VALUES($1,$2,'teacher')
    ON CONFLICT DO NOTHING RETURNING id)
    INSERT INTO workspaces(account_id,data) SELECT id,$3::jsonb FROM created`,[name,hash,JSON.stringify(initial)])
  if(!added.rowCount) throw Error('Nama sudah digunakan.')
  console.log('Akun guru dibuat',name)
  if(!process.env.RAISA_PASSWORD)console.log('Simpan kata sandi ini',password)
} finally {await db.end()}
