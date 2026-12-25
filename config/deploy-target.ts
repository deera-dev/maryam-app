type BuildEnv = Record<string, string | undefined>

const databaseByBranch: Record<string, string> = {
  dev: 'https://ehtcssjcuxkerzifqxqo.supabase.co',
  main: 'https://kahfzaigzhzohoruhvvy.supabase.co',
}

export function resolveDeployEnv(source: BuildEnv): BuildEnv {
  if (!source.WORKERS_CI) return {}

  const branch = source.WORKERS_CI_BRANCH ?? ''
  const database = databaseByBranch[branch]
  if (!database) throw new Error(`Branch "${branch}" has no deploy target`)

  if (source.VITE_SUPABASE_URL && source.VITE_SUPABASE_URL !== database) {
    throw new Error(`VITE_SUPABASE_URL does not belong to branch "${branch}"`)
  }
  if (!source.VITE_SUPABASE_PUBLISHABLE_KEY) {
    throw new Error('VITE_SUPABASE_PUBLISHABLE_KEY is missing from the build variables')
  }
  return { VITE_SUPABASE_URL: database }
}
