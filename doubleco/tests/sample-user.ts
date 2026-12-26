import type { StaffRole } from '../../src/shared/current-staff'
import { callFunction, password, signUp } from '../../tests/api/staff'
import { runSql } from '../../tests/run-sql'
import { addBrand, addMaterials } from '../../tests/sample-brand'
import { queryClient } from '../src/shared/lib/query-client'
import { supabase } from '../src/shared/lib/supabase'

export function giveRoles(username: string, subdomain: string, roles: StaffRole[]) {
  runSql(`
    with person as (
      update public.staff set status = 'active' where username = '${username}'
      returning id, company_id
    )
    insert into public.staff_brand_roles (company_id, staff_id, brand_id, role)
    select person.company_id, person.id, brands.id, wanted.role::public.staff_role
    from person
    join public.brands on brands.subdomain = '${subdomain}'
    cross join unnest(array['${roles.join("','")}']) as wanted (role)
  `)
}

export async function signInWith(subdomain: string, roles: StaffRole[]) {
  const username = await signUp()
  giveRoles(username, subdomain, roles)
  const { body } = await callFunction('sign-in', { username, password })
  const { error } = await supabase.auth.setSession(body)
  if (error) throw error
  queryClient.clear()
}

export function addSewingBrand() {
  const subdomain = addBrand()
  addMaterials(subdomain)
  runSql(`
    insert into public.wage_rates (brand_id, level, amount, effective_from)
    select brands.id, rate.level::public.wage_level, rate.amount, '2026-12-01'
    from public.brands
    cross join (values ('easy', 15000), ('medium', 20000), ('hard', 25000)) as rate (level, amount)
    where brands.subdomain = '${subdomain}';
    insert into public.reject_reasons (brand_id, name, is_sewing_fault)
    select id, 'Jahitan miring', true from public.brands where subdomain = '${subdomain}'
  `)
  return subdomain
}
