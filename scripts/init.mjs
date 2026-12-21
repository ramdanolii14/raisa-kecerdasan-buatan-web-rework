import env from '@next/env'
import {readFile} from 'node:fs/promises'
import pg from 'pg'
env.loadEnvConfig(process.cwd())
if(!process.env.DATABASE_URL) throw Error('DATABASE_URL belum diatur')
const client=new pg.Client({connectionString:process.env.DATABASE_URL})
await client.connect()
try {
  await client.query(await readFile('schema.sql','utf8'))
} finally {
  await client.end()
}
