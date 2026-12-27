create function private.patch_function(target text, changes text[][], is_replaced boolean default false) returns void
language plpgsql set search_path = ''
as $$
declare
  found_function regprocedure := case
    when strpos(patch_function.target, '(') > 0 then patch_function.target::regprocedure
    else patch_function.target::regproc::oid::regprocedure
  end;
  definition text := pg_get_functiondef(found_function);
begin
  for place in 1 .. array_length(patch_function.changes, 1) loop
    if strpos(definition, changes[place][1]) = 0 then
      raise exception 'The function % changed: % is not in it', target, changes[place][1];
    end if;
    definition := replace(definition, changes[place][1], changes[place][2]);
  end loop;
  if patch_function.is_replaced then
    execute 'drop function ' || found_function;
  end if;
  execute definition;
end
$$;

select private.patch_function('public.list_sewing_cards', array[
  ['page_size integer DEFAULT 30)', 'page_size integer DEFAULT 30, only_with_rejects boolean DEFAULT false)'],
  ['    and (taken_from is null or sorted.taken_on >= taken_from)
', '    and (
      not only_with_rejects
      or exists (
        select from public.inspections
        join public.inspection_items as lines on lines.inspection_id = inspections.id and lines.outcome = ''rejected''
        where inspections.sewing_card_id = sorted.id and inspections.voided_at is null
      )
      or exists (
        select from public.finishing_defects as defects
        where defects.sewing_card_id = sorted.id and defects.outcome = ''rejected'' and defects.voided_at is null
      )
    )
    and (taken_from is null or sorted.taken_on >= taken_from)
']
], true);

select private.patch_function('public.list_workers', array[
  ['page_size integer DEFAULT 30)', 'page_size integer DEFAULT 30, only_with_advance boolean DEFAULT false)'],
  ['archived_at timestamp with time zone)', 'archived_at timestamp with time zone, advance bigint)'],
  ['      workers.*,
', '      workers.*,
      ledger.advance,
'],
  ['        when ''code'' then length(workers.code)
', '        when ''code'' then length(workers.code)
        when ''largest_advance'' then -ledger.advance
'],
  ['    from public.workers
', '    from public.workers
    cross join lateral (
      select coalesce(sum(
        case when movements.kind in (''opening'', ''advance'') then movements.amount else -movements.amount end
      ), 0)::bigint as advance
      from public.cash_advance_movements as movements
      where movements.worker_id = workers.id and movements.voided_at is null
    ) as ledger
'],
  ['sorted.does_cutting, sorted.archived_at
', 'sorted.does_cutting, sorted.archived_at, sorted.advance
'],
  ['    and private.has_status(', '    and (not only_with_advance or sorted.advance > 0)
    and private.has_status(']
], true);

select private.patch_function('public.list_cash_advances', array[
  ['page_size integer DEFAULT 30)', 'page_size integer DEFAULT 30, moved_from date DEFAULT NULL::date, moved_until date DEFAULT NULL::date)'],
  ['    and (
      after_id is null', '    and (moved_from is null or sorted.last_moved_on >= moved_from)
    and (moved_until is null or sorted.last_moved_on <= moved_until)
    and (
      after_id is null']
], true);
select private.patch_function('public.list_staff_cash_advances', array[
  ['page_size integer DEFAULT 30)', 'page_size integer DEFAULT 30, moved_from date DEFAULT NULL::date, moved_until date DEFAULT NULL::date)'],
  ['    and (
      after_id is null', '    and (moved_from is null or sorted.last_moved_on >= moved_from)
    and (moved_until is null or sorted.last_moved_on <= moved_until)
    and (
      after_id is null']
], true);

do $$
declare
  changed regprocedure;
begin
  foreach changed in array array[
    'public.list_sewing_cards'::regproc, 'public.list_workers'::regproc,
    'public.list_cash_advances'::regproc, 'public.list_staff_cash_advances'::regproc
  ]::oid[]::regprocedure[] loop
    execute format('revoke execute on function %s from public, anon', changed);
    execute format('grant execute on function %s to authenticated', changed);
  end loop;
end
$$;

drop function private.patch_function(text, text[], boolean);
