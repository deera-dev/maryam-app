import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { callFunction, password, signInAs } from '../api/staff'
import { runSql } from '../run-sql'

const firstData = readFileSync('supabase/production/first-data.sql', 'utf8')

test('the migrations leave no business data behind', () => {
  const filled = runSql(`
    select string_agg(relname, ', ') from pg_class
    where relnamespace = 'public'::regnamespace and relkind = 'r'
      and (xpath('/row/n/text()', query_to_xml(format('select count(*) as n from public.%I', relname), false, true, '')))[1]::text <> '0'
  `)
  expect(filled).toBe('')
})

test('the first data makes one brand, and only once', () => {
  runSql(firstData)
  expect(() => runSql(firstData)).toThrow('This database already has a company')
  expect(runSql('select name, subdomain from public.brands')).toBe(
    'Maryam Premium|maryam',
  )
})

test('every document type has a prefix', () => {
  const missing = runSql(`
    select string_agg(type::text, ', ') from unnest(enum_range(null::public.document_type)) as type
    where type not in (select document_type from public.document_prefixes)
  `)
  expect(missing).toBe('')
})

test('the daily jobs are set', () => {
  const jobs = runSql('select jobname from cron.job order by jobname').split('\n')
  expect(jobs).toEqual(['daily-summary', 'send-notifications', 'tidy-cron-history'])
})

test('the first people sign up, become developer and owner, and add staff', async () => {
  for (const username of ['first.developer', 'first.owner']) {
    const account = { username, password, brand_subdomain: 'maryam' }
    expect((await callFunction('sign-up', account)).status).toBe(201)
  }
  runSql(`select private.make_developer('first.developer')`)
  runSql(`select private.make_owner('first.owner')`)

  await signInAs('first.developer')
  const { client, token } = await signInAs('first.owner')
  const { data: brands } = await client.rpc('my_brands')
  expect(brands).toMatchObject([{ name: 'Maryam Premium', is_owner: true }])
  const { data: waiting, error } = await client.rpc('my_waiting_work', {
    brand_id: brands[0].id,
  })
  expect(error).toBeNull()
  expect(waiting).toEqual([])

  const staff = {
    username: 'first.cashier',
    password,
    brand_id: brands[0].id,
    roles: ['cashier'],
  }
  const created = await callFunction('create-staff', staff, { authorization: token })
  expect(created.status).toBe(201)
})
