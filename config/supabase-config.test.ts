import { readdirSync, readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

const config = JSON.parse(readFileSync('supabase/config.jsonc', 'utf8'))

const functionFolders = readdirSync('supabase/functions', { withFileTypes: true })
  .filter((entry) => entry.isDirectory() && entry.name !== '_shared')
  .map((entry) => entry.name)

it('declares every Edge Function, so a merge into dev deploys it', () => {
  expect(Object.keys(config.functions).sort()).toEqual(functionFolders.sort())
})

it('keeps local sign-in settings and sample data away from hosted databases', () => {
  expect(config).not.toHaveProperty('remotes')
})

it('holds no secrets', () => {
  expect(config).not.toHaveProperty('db.vault')
  expect(config).not.toHaveProperty('edge_runtime.secrets')
})
