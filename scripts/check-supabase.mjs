import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
createRequire(import.meta.url)('@next/env').loadEnvConfig(root)

async function check() {
  const url = process.env.NAMI_SUPABASE_URL?.trim()
  const key = process.env.NAMI_SUPABASE_SECRET_KEY?.trim()
  if (!url || !key) throw new Error('Configure the shared Nami Supabase connection in .env.local.')
  if ((process.env.ASKNAMI_STORAGE_DRIVER || 'supabase') !== 'supabase') throw new Error('Set ASKNAMI_STORAGE_DRIVER=supabase to use cloud storage.')
  const origin = new URL(url)
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Use the Supabase HTTPS project origin.')
  if (!key.startsWith('sb_secret_')) {
    let role
    try { role = JSON.parse(Buffer.from(key.split('.')[1] || '', 'base64url').toString('utf8')).role } catch { /* Invalid key is rejected below. */ }
    if (role !== 'service_role') throw new Error('A server-only secret or service_role key is required.')
  }
  const client = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })
  const collections = [
    ['asknami_state', 'id,revision,data,updated_at'],
    ['asknami_questions', 'ref'],
    ['asknami_answers', 'id'],
    ['asknami_suggestions', 'id'],
    ['asknami_reports', 'id'],
  ]
  const counts = []
  for (const [table, columns] of collections) {
    const { error, count } = await client.from(table).select(columns, { count: 'exact', head: true })
    if (error) throw new Error(`${table} is unavailable (code ${error.code || 'unknown'}). Apply supabase/schema.sql in the existing Nami2027 project.`)
    counts.push(`${table}=${count ?? 0}`)
  }
  const { data: bucket, error } = await client.storage.getBucket('asknami-videos')
  if (error || !bucket) throw new Error('Private Ask Nami video storage is unavailable. Apply supabase/schema.sql.')
  const expected = ['video/3gpp', 'video/mp4', 'video/quicktime', 'video/webm'].sort()
  if (bucket.public || Number(bucket.file_size_limit) !== 50 * 1024 * 1024 || JSON.stringify([...(bucket.allowed_mime_types || [])].sort()) !== JSON.stringify(expected)) throw new Error('The Ask Nami video bucket must be private, 50 MiB, and restricted to its four supported video types.')
  console.log(`Verified ${origin.hostname}: ${counts.join(', ')}; private video bucket ready. No records changed.`)
}
check().catch(error => {
  console.error(error instanceof TypeError ? 'Unable to reach Supabase. Check the project status, URL and network.' : error.message)
  process.exitCode = 1
})
