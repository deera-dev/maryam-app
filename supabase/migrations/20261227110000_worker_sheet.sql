create function private.keep_worker_account(
  brand_id uuid, worker_id uuid, kind public.payment_account_kind, provider text, account_number text, account_holder text
) returns void language plpgsql set search_path = '' as $$
declare
  digits text := regexp_replace(keep_worker_account.account_number, '[^0-9]', '', 'g');
  current_account public.worker_payment_accounts;
begin
  select * into current_account from public.worker_payment_accounts as accounts
  where accounts.worker_id = keep_worker_account.worker_id and accounts.replaced_at is null;
  if (current_account.kind, current_account.provider, current_account.account_number, current_account.account_holder)
    is distinct from
    (keep_worker_account.kind, trim(keep_worker_account.provider), digits, trim(keep_worker_account.account_holder))
  then
    perform private.close_worker_account(keep_worker_account.worker_id);
    insert into public.worker_payment_accounts (brand_id, worker_id, kind, provider, account_number, account_holder)
    values (
      keep_worker_account.brand_id, keep_worker_account.worker_id, keep_worker_account.kind,
      trim(keep_worker_account.provider), digits, trim(keep_worker_account.account_holder)
    );
  end if;
end
$$;

CREATE OR REPLACE FUNCTION public.save_worker(worker_id uuid, brand_id uuid, code text, name text, phone text, note text, does_sewing boolean, does_finishing boolean, makes_samples boolean, account_kind payment_account_kind DEFAULT NULL::payment_account_kind, provider text DEFAULT NULL::text, account_number text DEFAULT NULL::text, account_holder text DEFAULT NULL::text, draft_id uuid DEFAULT NULL::uuid, editing_key uuid DEFAULT NULL::uuid, does_cutting boolean DEFAULT NULL::boolean)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  perform private.require_brand(save_worker.brand_id, '{sewing}');

  insert into public.workers as saved (
    id, brand_id, code, name, phone, note, does_sewing, does_finishing, makes_samples, does_cutting
  ) values (
    save_worker.worker_id,
    save_worker.brand_id,
    upper(regexp_replace(trim(save_worker.code), '\s+', ' ', 'g')),
    trim(save_worker.name),
    private.clean_text(save_worker.phone),
    private.clean_text(save_worker.note),
    save_worker.does_sewing,
    save_worker.does_finishing,
    save_worker.makes_samples,
    coalesce(save_worker.does_cutting, false)
  )
  on conflict (id) do update set
    code = excluded.code,
    name = excluded.name,
    phone = excluded.phone,
    note = excluded.note,
    does_sewing = excluded.does_sewing,
    does_finishing = excluded.does_finishing,
    makes_samples = excluded.makes_samples,
    does_cutting = coalesce(save_worker.does_cutting, saved.does_cutting)
  where saved.brand_id = excluded.brand_id;
  if not found then
    raise exception 'This worker belongs to another brand' using errcode = '42501';
  end if;

  if coalesce(save_worker.account_number, '') !~ '[0-9]' then
    perform private.close_worker_account(save_worker.worker_id);
  else
    perform private.keep_worker_account(
      save_worker.brand_id, save_worker.worker_id, save_worker.account_kind,
      save_worker.provider, save_worker.account_number, save_worker.account_holder
    );
  end if;

  perform private.finish_draft(save_worker.draft_id, save_worker.editing_key);
end
$function$
;

insert into private.draft_forms (form_name, roles) values ('worker_sheet', '{sewing}');

create function private.has_old_advance(worker_id uuid) returns boolean
language sql stable set search_path = '' as $$
  select exists (
    select from public.cash_advance_movements as movements
    where movements.worker_id = has_old_advance.worker_id and movements.kind = 'opening' and movements.voided_at is null
  )
$$;

create function public.get_worker_sheet(brand_id uuid) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.require_brand(get_worker_sheet.brand_id, '{sewing}');
  return coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'id', workers.id, 'code', workers.code, 'name', workers.name,
        'cutting', workers.does_cutting, 'sewing', workers.does_sewing,
        'finishing', workers.does_finishing, 'samples', workers.makes_samples,
        'provider', accounts.provider, 'account_number', accounts.account_number,
        'has_old_advance', private.has_old_advance(workers.id)
      ) order by workers.code
    )
    from public.workers
    left join public.worker_payment_accounts as accounts on accounts.worker_id = workers.id and accounts.replaced_at is null
    where workers.brand_id = get_worker_sheet.brand_id and workers.archived_at is null
  ), '[]');
end
$$;

create function public.save_worker_sheet(brand_id uuid, workers jsonb, draft_id uuid default null, editing_key uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare
  typed record;
begin
  perform private.require_brand(save_worker_sheet.brand_id, '{sewing}');
  if jsonb_array_length(save_worker_sheet.workers) = 0 then
    raise exception 'There is nothing to save' using errcode = '23514';
  end if;

  for typed in
    select * from jsonb_to_recordset(save_worker_sheet.workers) as entered (
      worker_id uuid, code text, name text, work_kind public.work_kind,
      account_kind public.payment_account_kind, provider text, account_number text, account_holder text,
      old_advance bigint
    )
    order by entered.worker_id
  loop
    if typed.code is not null then
      insert into public.workers (id, brand_id, code, name, does_cutting, does_sewing, does_finishing, makes_samples)
      values (
        typed.worker_id, save_worker_sheet.brand_id,
        upper(regexp_replace(trim(typed.code), '\s+', ' ', 'g')), trim(typed.name),
        typed.work_kind = 'cutting', typed.work_kind = 'sewing',
        typed.work_kind = 'finishing', typed.work_kind = 'samples'
      );
    end if;
    perform private.lock_worker(save_worker_sheet.brand_id, typed.worker_id);
    if typed.account_number is not null then
      perform private.keep_worker_account(
        save_worker_sheet.brand_id, typed.worker_id, typed.account_kind,
        typed.provider, typed.account_number, typed.account_holder
      );
    end if;
    if typed.old_advance is not null then
      if private.has_old_advance(typed.worker_id) then
        raise exception 'The old advance of this worker is already recorded' using errcode = 'WP013';
      end if;
      perform public.record_cash_advance(
        save_worker_sheet.brand_id, typed.worker_id, 'opening', typed.old_advance,
        (now() at time zone 'Asia/Jakarta')::date
      );
    end if;
  end loop;

  perform private.finish_draft(save_worker_sheet.draft_id, save_worker_sheet.editing_key);
end
$$;
revoke execute on function public.get_worker_sheet(uuid), public.save_worker_sheet(uuid, jsonb, uuid, uuid) from public, anon;
grant execute on function public.get_worker_sheet(uuid), public.save_worker_sheet(uuid, jsonb, uuid, uuid) to authenticated;
