import { execFileSync } from 'node:child_process'

const database = [
  ...['exec', '-i', 'supabase_db_maryam-app', 'psql', '-U', 'postgres'],
  ...['-v', 'ON_ERROR_STOP=1', '-qAt'],
]

export function runSql(statement: string) {
  return execFileSync('docker', [...database, '-c', statement])
    .toString()
    .trim()
}

export function runSqlFile(script: string) {
  execFileSync('docker', [...database, '-1', '-f', '-'], {
    input: script,
    stdio: ['pipe', 'ignore', 'inherit'],
  })
}
