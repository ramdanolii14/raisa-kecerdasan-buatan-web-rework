import type {Pool,PoolClient} from 'pg'
import {db} from './db'
import {quizStatus} from './engine'

export async function latestQuiz(client:Pool|PoolClient,student:string,owner:string,moduleId:string){
  const {rows}=await client.query(`SELECT id,report->>'prediction' AS prediction,
    (report->>'attempt')::int AS attempts, reviewed_at IS NOT NULL AS reviewed
    FROM student_attempts WHERE student_id=$1 AND owner_id=$2 AND module_id=$3
    AND archived_at IS NULL AND submitted_at IS NOT NULL AND report ? 'prediction'
    ORDER BY submitted_at DESC LIMIT 1`,[student,owner,moduleId])
  const last=rows[0]
  const attempts:number=last?.attempts??0
  const status=await quizStatus(last?.prediction??null,attempts,last?.reviewed??false)
  return {...status,attempts,id:last?.id as string|undefined}
}

// Serialize changes from multiple tabs without holding a lock during model inference.
export async function withStudent<T>(student:string,owner:string,work:(client:PoolClient)=>Promise<T>){
  const client=await db.connect()
  try{
    await client.query('BEGIN')
    const account=await client.query(`SELECT id FROM accounts WHERE id=$1 AND role='student'
      AND coalesce(teacher_id,id)=$2 FOR UPDATE`,[student,owner])
    if(!account.rowCount)throw Error('Kelas berubah.')
    const result=await work(client)
    await client.query('COMMIT')
    return result
  }catch(error){
    await client.query('ROLLBACK')
    throw error
  }finally{client.release()}
}
