import type { PostgrestError } from '@supabase/supabase-js'
import type { Database } from '../../../src/lib/database.types'
import { Rejection, rejectionOf } from './rejection'

export type Tables = Database['public']['Tables']
export type Enums = Database['public']['Enums']
export type WageLevel = Enums['wage_level']

type Answer<Data> = { data: Data; error: PostgrestError | null }

export async function read<Data>(
  request: PromiseLike<Answer<Data>>,
): Promise<NonNullable<Data>> {
  const { data, error } = await request
  if (error) throw rejectionOf(error)
  if (data === null) throw new Rejection('NOT_FOUND')
  return data as NonNullable<Data>
}

export async function find<Data>(request: PromiseLike<Answer<Data>>): Promise<Data> {
  const { data, error } = await request
  if (error) throw rejectionOf(error)
  return data
}

export async function run(
  request: PromiseLike<Answer<unknown>>,
  codes?: Record<string, string>,
) {
  const { error } = await request
  if (error) throw rejectionOf(error, codes)
}
