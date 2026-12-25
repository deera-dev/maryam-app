import { expect, it } from 'vitest'
import { resolveDeployEnv } from './deploy-target'

const devBuild = {
  WORKERS_CI: '1',
  WORKERS_CI_BRANCH: 'dev',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
}

it('leaves builds outside Cloudflare alone', () => {
  expect(resolveDeployEnv({ WORKERS_CI_BRANCH: 'main' })).toEqual({})
})

it('connects each branch to its own database', () => {
  const dev = resolveDeployEnv(devBuild)
  const prod = resolveDeployEnv({ ...devBuild, WORKERS_CI_BRANCH: 'main' })
  expect(dev.VITE_SUPABASE_URL).toBe('https://ehtcssjcuxkerzifqxqo.supabase.co')
  expect(prod.VITE_SUPABASE_URL).toBe('https://kahfzaigzhzohoruhvvy.supabase.co')
})

it.each(['feat/anything', '', undefined])('refuses to build branch "%s"', (branch) => {
  expect(() => resolveDeployEnv({ ...devBuild, WORKERS_CI_BRANCH: branch })).toThrow(
    'no deploy target',
  )
})

it('refuses a dev build that is given another database', () => {
  const source = {
    ...devBuild,
    VITE_SUPABASE_URL: 'https://kahfzaigzhzohoruhvvy.supabase.co',
  }
  expect(() => resolveDeployEnv(source)).toThrow('VITE_SUPABASE_URL')
})

it('refuses a build without its publishable key', () => {
  const source = { ...devBuild, VITE_SUPABASE_PUBLISHABLE_KEY: undefined }
  expect(() => resolveDeployEnv(source)).toThrow('VITE_SUPABASE_PUBLISHABLE_KEY')
})
