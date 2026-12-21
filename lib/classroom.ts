import {redirect} from 'next/navigation'
import {db,session,digest} from './db'
import {initial,rulesOnly,type Config} from '../src/state'

export async function classroom(){
  const user=await session()
  if(user?.role!=='student'||user.temporary)redirect('/')
  const owner:string=user.teacher_id??user.id
  const teacher=(await db.query(`SELECT a.username,w.data->'config' AS config
    FROM accounts a JOIN workspaces w ON w.account_id=a.id WHERE a.id=$1 AND a.role='teacher'`,[owner])).rows[0]
  const config:Config=rulesOnly(teacher?.config??initial.config)
  return {user,owner,config,teacher:teacher?.username,fingerprint:digest(JSON.stringify(config))}
}
