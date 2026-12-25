import { execFileSync } from 'node:child_process'

export function runSql(statement: string) {
  return execFileSync('docker', [
    ...['exec', 'supabase_db_maryam-app', 'psql', '-U', 'postgres'],
    ...['-v', 'ON_ERROR_STOP=1', '-qAtc', statement],
  ])
    .toString()
    .trim()
}
