'use server'
import {redirect} from 'next/navigation'
import {classroom} from '../../lib/classroom'
import {latestQuiz,withStudent} from '../../lib/attempts'
import {db} from '../../lib/db'
import {prepare,evaluate} from '../../lib/engine'
import {validAnswer,type Question} from '../../src/quiz'

export async function join(form:FormData){
  const {user}=await classroom()
  const code=String(form.get('code')).trim().toUpperCase()
  if(user.teacher_id||!/^K[0-9]{4,19}$/.test(code))redirect('/murid?error=code')
  const updated=await db.query(`UPDATE accounts s SET teacher_id=t.id FROM accounts t
    WHERE s.id=$1 AND s.role='student' AND t.role='teacher' AND s.teacher_id IS NULL AND t.room_code=$2`,[user.id,code])
  redirect(updated.rowCount?'/murid':'/murid?error=code')
}

export async function begin(form:FormData){
  const {user,config,owner,fingerprint}=await classroom()
  const lesson=config.course.lessons.find(l=>l.id===form.get('lesson'))
  if(!lesson?.questions.length||form.get('owner')!==owner) redirect('/murid?error=changed')
  const questions=await prepare(lesson.questions,config.policy)
  const id=await withStudent(user.id,owner,async client=>{
    const status=await latestQuiz(client,user.id,owner,lesson.id)
    if(!status.canOpen)return null
    const row=await client.query(`INSERT INTO student_attempts(student_id,owner_id,module_id,fingerprint,questions)
    VALUES ($1,$2,$3,$4,$5) ON CONFLICT(student_id,owner_id,module_id) WHERE submitted_at IS NULL
    DO UPDATE SET questions=excluded.questions,fingerprint=excluded.fingerprint,id=excluded.id RETURNING id`,
    [user.id,owner,lesson.id,fingerprint,JSON.stringify(questions)])
    return row.rows[0].id
  })
  redirect(id?'/murid?quiz='+id:'/murid?lesson='+lesson.id+'&error=locked')
}

export async function finish(form:FormData){
  const {user,config,owner,fingerprint}=await classroom()
  const id=String(form.get('quiz'))
  const draft=(await db.query(`SELECT * FROM student_attempts
    WHERE id::text=$1 AND student_id=$2 AND owner_id=$3 AND submitted_at IS NULL`,[id,user.id,owner])).rows[0]
  if(!draft||draft.fingerprint!==fingerprint)redirect('/murid?error=changed')
  const questions:Question[]=draft.questions
  const responses=Object.fromEntries(questions.map(q=>[q.id,form.getAll('q-'+q.id).map(String)]))
  if(questions.some(q=>!validAnswer(q,responses[q.id])))redirect('/murid?quiz='+id+'&error=answer')
  const status=await latestQuiz(db,user.id,owner,draft.module_id)
  if(!status.canOpen)redirect('/murid?lesson='+draft.module_id+'&error=locked')
  const report=await evaluate(config,{moduleId:draft.module_id,questions,responses,index:0},status.attempts+1)
  const saved=await withStudent(user.id,owner,async client=>{
    const current=await latestQuiz(client,user.id,owner,draft.module_id)
    if(!current.canOpen||current.id!==status.id)return false
    const row=await client.query(`UPDATE student_attempts SET submitted_at=now(),report=$1,questions=NULL
    WHERE id=$2 AND student_id=$3 AND owner_id=$4 AND submitted_at IS NULL`,[JSON.stringify(report),id,user.id,owner])
    return row.rowCount===1
  })
  redirect(saved?'/murid?result='+id:'/murid?error=changed')
}

export async function reviewed(form:FormData){
  const {user,owner,config}=await classroom()
  const lesson=config.course.lessons.find(l=>l.id===form.get('lesson'))
  if(!lesson)redirect('/murid?error=changed')
  await withStudent(user.id,owner,async client=>{
    const status=await latestQuiz(client,user.id,owner,lesson.id)
    if(status.needsReview&&status.id===form.get('attempt')){
      await client.query('UPDATE student_attempts SET reviewed_at=now() WHERE id=$1 AND student_id=$2 AND owner_id=$3',
        [status.id,user.id,owner])
    }
  })
  redirect('/murid?lesson='+lesson.id)
}

export async function resetProgress(form:FormData){
  const {user,owner}=await classroom()
  if(form.get('confirmation')!=='RESET'||form.get('owner')!==owner||form.get('student')!==user.id)
    redirect('/murid?view=history&error=reset')
  // Keep submitted reports available to teachers. Cancel only unfinished attempts.
  await withStudent(user.id,owner,client=>client.query(`WITH cancelled AS (
    DELETE FROM student_attempts WHERE student_id=$1 AND owner_id=$2 AND submitted_at IS NULL
  )
  UPDATE student_attempts SET archived_at=now()
    WHERE student_id=$1 AND owner_id=$2 AND submitted_at IS NOT NULL AND archived_at IS NULL`,[user.id,owner]))
  redirect('/murid?view=history&reset=done')
}
