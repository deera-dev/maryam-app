import type { Database } from '@/lib/database.types'
import type { AppClient } from '@/lib/supabase'

type Enums = Database['public']['Enums']
type Functions = Database['public']['Functions']
type Nullable<Row, Keys extends keyof Row> = Omit<Row, Keys> & {
  [Key in Keys]: Row[Key] | null
}

export type SalaryStatus = Enums['salary_status']
export type SalarySort = Enums['salary_sort']
export type SalaryLineKind = Enums['salary_line_kind']

type LineRow = Functions['list_salaries']['Returns'][number]
type SlipKeys = 'salary_payment_id' | 'document_number' | 'paid_on'
export type SalaryLine = Nullable<LineRow, SlipKeys> & { id: string }

type ItemRow = Functions['list_salary_items']['Returns'][number]
export type SalaryItem = Nullable<ItemRow, 'label'>

type PersonRow = Functions['get_staff_salary']['Returns'][number]
export type StaffSalary = Nullable<PersonRow, 'staff_salary_id' | 'next_change'>

export async function getSalaryMonth(client: AppClient, brandId: string) {
  const { data, error } = await client
    .rpc('get_salary_month', { brand_id: brandId })
    .single()
  if (error) throw error
  return data
}

type SalaryChoices = {
  search?: string
  sort?: SalarySort
  only_statuses?: SalaryStatus[]
  only_location_ids?: string[]
  only_staff_id?: string
}

export async function listSalaries(
  client: AppClient,
  brandId: string,
  month: string,
  choices: SalaryChoices = {},
): Promise<SalaryLine[]> {
  const { data, error } = await client.rpc('list_salaries', {
    brand_id: brandId,
    month,
    ...choices,
  })
  if (error) throw error
  return data.map((line) => ({ ...line, id: line.staff_id }))
}

export async function listSalaryItems(
  client: AppClient,
  brandId: string,
  staffId: string,
  month: string,
): Promise<SalaryItem[]> {
  const { data, error } = await client.rpc('list_salary_items', {
    brand_id: brandId,
    staff_id: staffId,
    month,
  })
  if (error) throw error
  return data
}

export async function getStaffSalary(
  client: AppClient,
  brandId: string,
  staffId: string,
): Promise<StaffSalary | null> {
  const { data, error } = await client
    .rpc('get_staff_salary', { brand_id: brandId, staff_id: staffId })
    .maybeSingle()
  if (error) throw error
  return data
}

export async function setPayDay(client: AppClient, brandId: string, payDay: number) {
  const { error } = await client.rpc('set_pay_day', {
    brand_id: brandId,
    pay_day: payDay,
  })
  if (error) throw error
}

export async function loadStores(client: AppClient, brandId: string) {
  const { data, error } = await client
    .from('locations')
    .select('value:id, label:name')
    .eq('brand_id', brandId)
    .eq('kind', 'store')
    .is('archived_at', null)
    .order('name')
  if (error) throw error
  return data
}
