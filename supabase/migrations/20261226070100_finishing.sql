create type public.finishing_rate_scope as enum ('base', 'model');
create type public.finishing_stage as enum ('at_finishing', 'on_its_way', 'finished');
create type public.finishing_work_status as enum ('unpaid', 'on_slip', 'paid', 'voided');
create type public.finishing_defect_status as enum ('in_repair', 'returned', 'rejected', 'voided');
create type public.finishing_batch_status as enum ('sent', 'received', 'voided');

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'finishing_batch', 'SF' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'SF'
);

create table public.finishing_tasks (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 60),
  sort_order integer not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create unique index finishing_tasks_name_key on public.finishing_tasks (brand_id, lower(name))
where archived_at is null;
create index finishing_tasks_created_by_idx on public.finishing_tasks (created_by);

insert into public.finishing_tasks (brand_id, name, sort_order)
select brands.id, task.name, task.place
from public.brands
cross join unnest(array['Buang benang', 'Gosok', 'Label', 'Lipat', 'Seri', 'Pasang kancing'])
  with ordinality as task (name, place);

create table public.finishing_rates (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  finishing_task_id uuid not null,
  product_model_id uuid,
  amount bigint check (amount between 1 and 10000000),
  effective_from date not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (finishing_task_id, brand_id) references public.finishing_tasks (id, brand_id),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  constraint finishing_rates_day_key
    unique nulls not distinct (finishing_task_id, product_model_id, effective_from),
  constraint finishing_rates_base_check check (amount is not null or product_model_id is not null)
);

create index finishing_rates_brand_id_idx on public.finishing_rates (brand_id);
create index finishing_rates_finishing_task_id_idx on public.finishing_rates (finishing_task_id, brand_id);
create index finishing_rates_product_model_id_idx on public.finishing_rates (product_model_id, brand_id);
create index finishing_rates_created_by_idx on public.finishing_rates (created_by);

create table public.finishing_work_logs (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null,
  finishing_task_id uuid not null,
  worker_id uuid not null,
  quantity integer not null check (quantity > 0),
  rate bigint not null check (rate > 0),
  worked_on date not null,
  note text check (length(note) <= 500),
  wage_payment_id uuid,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (finishing_task_id, brand_id) references public.finishing_tasks (id, brand_id),
  foreign key (worker_id, brand_id) references public.workers (id, brand_id),
  foreign key (wage_payment_id, brand_id) references public.wage_payments (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2)),
  check (voided_at is null or wage_payment_id is null)
);

create index finishing_work_logs_brand_id_worked_on_idx on public.finishing_work_logs (brand_id, worked_on desc);
create index finishing_work_logs_product_model_id_idx on public.finishing_work_logs (product_model_id, brand_id);
create index finishing_work_logs_finishing_task_id_idx on public.finishing_work_logs (finishing_task_id, brand_id);
create index finishing_work_logs_worker_id_idx on public.finishing_work_logs (worker_id, brand_id);
create index finishing_work_logs_wage_payment_id_idx on public.finishing_work_logs (wage_payment_id, brand_id);
create index finishing_work_logs_created_by_idx on public.finishing_work_logs (created_by);
create index finishing_work_logs_voided_by_idx on public.finishing_work_logs (voided_by);

create table public.finishing_defects (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_item_id uuid not null,
  sewing_card_id uuid,
  outcome public.inspection_outcome not null check (outcome <> 'passed'),
  reject_reason_id uuid not null,
  quantity integer not null check (quantity > 0),
  found_on date not null,
  note text check (length(note) <= 500),
  returned_on date check (returned_on >= found_on),
  returned_by uuid references public.staff (id),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id),
  foreign key (sewing_card_id, brand_id) references public.sewing_cards (id, brand_id),
  foreign key (reject_reason_id, brand_id) references public.reject_reasons (id, brand_id),
  constraint finishing_defects_repair_check check (outcome = 'rejected' or sewing_card_id is not null),
  check (outcome = 'repair' or returned_on is null),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index finishing_defects_brand_id_found_on_idx on public.finishing_defects (brand_id, found_on desc);
create index finishing_defects_product_item_id_idx on public.finishing_defects (product_item_id, brand_id);
create index finishing_defects_sewing_card_id_idx on public.finishing_defects (sewing_card_id, brand_id);
create index finishing_defects_reject_reason_id_idx on public.finishing_defects (reject_reason_id, brand_id);
create index finishing_defects_returned_by_idx on public.finishing_defects (returned_by);
create index finishing_defects_created_by_idx on public.finishing_defects (created_by);
create index finishing_defects_voided_by_idx on public.finishing_defects (voided_by);

create table public.finishing_batches (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  location_id uuid not null,
  document_number text not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  received_at timestamptz,
  received_by uuid references public.staff (id),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, document_number),
  foreign key (location_id, brand_id) references public.locations (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index finishing_batches_brand_id_created_at_idx on public.finishing_batches (brand_id, created_at desc);
create index finishing_batches_location_id_idx on public.finishing_batches (location_id, brand_id);
create index finishing_batches_created_by_idx on public.finishing_batches (created_by);
create index finishing_batches_received_by_idx on public.finishing_batches (received_by);
create index finishing_batches_voided_by_idx on public.finishing_batches (voided_by);

create table public.finishing_batch_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  finishing_batch_id uuid not null,
  product_item_id uuid not null,
  quantity integer not null check (quantity > 0),
  received_quantity integer check (received_quantity between 0 and quantity),
  unique (finishing_batch_id, product_item_id),
  foreign key (finishing_batch_id, brand_id) references public.finishing_batches (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id)
);

create index finishing_batch_items_brand_id_idx on public.finishing_batch_items (brand_id);
create index finishing_batch_items_finishing_batch_id_idx
on public.finishing_batch_items (finishing_batch_id, brand_id);
create index finishing_batch_items_product_item_id_idx on public.finishing_batch_items (product_item_id, brand_id);

alter table public.deduction_proposals
  alter column inspection_id drop not null,
  add column finishing_defect_id uuid unique,
  add foreign key (finishing_defect_id, brand_id) references public.finishing_defects (id, brand_id),
  add constraint deduction_proposals_source_check check (num_nonnulls(inspection_id, finishing_defect_id) = 1);
create index deduction_proposals_finishing_defect_id_idx
on public.deduction_proposals (finishing_defect_id, brand_id);

alter table public.finishing_tasks enable row level security;
alter table public.finishing_rates enable row level security;
alter table public.finishing_work_logs enable row level security;
alter table public.finishing_defects enable row level security;
alter table public.finishing_batches enable row level security;
alter table public.finishing_batch_items enable row level security;

grant select,
  insert (id, brand_id, name, sort_order),
  update (name, sort_order, archived_at)
on public.finishing_tasks to authenticated;
grant select on
  public.finishing_rates, public.finishing_work_logs, public.finishing_defects,
  public.finishing_batches, public.finishing_batch_items
to authenticated;

create policy "staff read finishing tasks of their brands" on public.finishing_tasks for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add finishing tasks to their brands" on public.finishing_tasks for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit finishing tasks of their brands" on public.finishing_tasks for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create policy "finishing staff read rates of their brands" on public.finishing_rates for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finishing,sewing,finance}')));
create policy "finishing staff read work of their brands" on public.finishing_work_logs for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finishing,sewing,finance}')));
create policy "finishing staff read defects of their brands" on public.finishing_defects for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finishing,sewing,finance}')));
create policy "stock staff read finished batches of their brands" on public.finishing_batches
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finishing,distribution,cashier,finance}')));
create policy "stock staff read finished items of their brands" on public.finishing_batch_items
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{finishing,distribution,cashier,finance}')));

create trigger write_audit_log after insert or update or delete on public.finishing_tasks
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.finishing_rates
for each row execute function private.write_audit_log('finishing_task_id');
create trigger write_audit_log after insert or update or delete on public.finishing_work_logs
for each row execute function private.write_audit_log('product_model_id');
create trigger write_audit_log after insert or update or delete on public.finishing_defects
for each row execute function private.write_audit_log('product_item_id');
create trigger write_audit_log after insert or update or delete on public.finishing_batches
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.finishing_batch_items
for each row execute function private.write_audit_log('finishing_batch_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('finishing_work_logs', 'rate', 'view_salary'),
  ('finishing_work_logs', 'wage_payment_id', 'view_salary');

insert into private.draft_forms (form_name, roles) values
  ('finishing_task', '{}'),
  ('finishing_rates', '{}'),
  ('finishing_model_rates', '{}'),
  ('finishing_work', '{finishing}'),
  ('finishing_defects', '{finishing}'),
  ('finishing_batch', '{finishing}'),
  ('receive_finishing', '{distribution,cashier}');

create view private.finishing_items with (security_invoker = true) as
  select
    items.id as product_item_id,
    items.brand_id,
    items.product_model_id,
    results.quantity as cut,
    arrived.passed as arrived,
    arrived.last_on as last_arrived_on,
    defects.rejected,
    defects.in_repair,
    moved.on_its_way,
    moved.received,
    arrived.passed - defects.rejected - defects.in_repair - moved.on_its_way - moved.received as remaining
  from public.product_items as items
  join public.cutting_results as results
    on results.product_model_id = items.product_model_id
    and results.fabric_colorway_id = items.fabric_colorway_id
    and results.size_id = items.size_id
  cross join lateral (
    select coalesce(sum(lines.quantity), 0)::integer as passed, max(inspections.inspected_on) as last_on
    from public.sewing_card_items as parts
    join public.inspection_items as lines on lines.sewing_card_item_id = parts.id and lines.outcome = 'passed'
    join public.inspections on inspections.id = lines.inspection_id and inspections.voided_at is null
    where parts.cutting_result_id = results.id
  ) as arrived
  cross join lateral (
    select
      coalesce(sum(found.quantity) filter (where found.outcome = 'rejected'), 0)::integer as rejected,
      coalesce(sum(found.quantity) filter (where found.outcome = 'repair' and found.returned_on is null), 0)::integer
        as in_repair
    from public.finishing_defects as found
    where found.product_item_id = items.id and found.voided_at is null
  ) as defects
  cross join lateral (
    select
      coalesce(sum(lines.quantity) filter (where batches.received_at is null), 0)::integer as on_its_way,
      coalesce(sum(lines.received_quantity), 0)::integer as received
    from public.finishing_batch_items as lines
    join public.finishing_batches as batches on batches.id = lines.finishing_batch_id and batches.voided_at is null
    where lines.product_item_id = items.id
  ) as moved;

create view private.finishing_models with (security_invoker = true) as
  select
    pieces.*,
    (case
      when pieces.remaining + pieces.in_repair > 0 then 'at_finishing'
      when pieces.on_its_way > 0 then 'on_its_way'
      else 'finished'
    end)::public.finishing_stage as stage
  from (
    select
      items.brand_id,
      items.product_model_id,
      sum(items.cut)::integer as cut,
      sum(items.arrived)::integer as arrived,
      max(items.last_arrived_on) as last_arrived_on,
      sum(items.rejected)::integer as rejected,
      sum(items.in_repair)::integer as in_repair,
      sum(items.on_its_way)::integer as on_its_way,
      sum(items.received)::integer as received,
      sum(items.remaining)::integer as remaining
    from private.finishing_items as items
    group by items.brand_id, items.product_model_id
  ) as pieces;

create view private.finishing_work with (security_invoker = true) as
  select
    logs.*,
    logs.quantity * logs.rate as amount,
    (case
      when logs.voided_at is not null then 'voided'
      when slips.paid_on is not null then 'paid'
      when slips.id is not null then 'on_slip'
      else 'unpaid'
    end)::public.finishing_work_status as status,
    slips.document_number as slip_number
  from public.finishing_work_logs as logs
  left join public.wage_payments as slips on slips.id = logs.wage_payment_id;

create view private.deduction_sources with (security_invoker = true) as
  select
    proposals.id as deduction_proposal_id,
    coalesce(inspections.sewing_card_id, defects.sewing_card_id) as sewing_card_id,
    coalesce(inspections.inspected_on, defects.found_on) as found_on,
    coalesce(
      (
        select string_agg(distinct reasons.name, ', ')
        from public.inspection_items as lines
        join public.reject_reasons as reasons on reasons.id = lines.reject_reason_id
        where lines.inspection_id = inspections.id and lines.outcome = 'rejected' and reasons.is_sewing_fault
      ),
      (select reasons.name from public.reject_reasons as reasons where reasons.id = defects.reject_reason_id)
    ) as reasons
  from public.deduction_proposals as proposals
  left join public.inspections on inspections.id = proposals.inspection_id
  left join public.finishing_defects as defects on defects.id = proposals.finishing_defect_id;

create function private.finishing_rate_on(
  finishing_task_id uuid,
  product_model_id uuid,
  day date
) returns table (amount bigint, scope public.finishing_rate_scope)
language sql stable set search_path = ''
as $$
  select nearest.amount, nearest.scope
  from (values ('model'::public.finishing_rate_scope, 1), ('base', 2)) as scopes (scope, place)
  cross join lateral (
    select rates.amount, scopes.scope
    from public.finishing_rates as rates
    where rates.finishing_task_id = finishing_rate_on.finishing_task_id
      and rates.product_model_id is not distinct from
        case scopes.scope when 'model' then finishing_rate_on.product_model_id end
      and (scopes.scope = 'base' or finishing_rate_on.product_model_id is not null)
    order by
      rates.effective_from > finishing_rate_on.day,
      abs(finishing_rate_on.day - rates.effective_from)
    limit 1
  ) as nearest
  where nearest.amount is not null
  order by scopes.place
  limit 1
$$;

create function private.refresh_finishing_wages(brand_id uuid, finishing_task_id uuid default null) returns void
language sql set search_path = ''
as $$
  update public.finishing_work_logs as logs set rate = current_rate.amount
  from public.finishing_work_logs as kept
  cross join lateral private.finishing_rate_on(
    kept.finishing_task_id, kept.product_model_id, kept.worked_on
  ) as current_rate
  where logs.id = kept.id
    and logs.brand_id = refresh_finishing_wages.brand_id
    and (
      refresh_finishing_wages.finishing_task_id is null
      or logs.finishing_task_id = refresh_finishing_wages.finishing_task_id
    )
    and logs.voided_at is null
    and logs.wage_payment_id is null
    and logs.rate <> current_rate.amount
$$;

create function private.follow_finishing_rate() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.refresh_finishing_wages(
    coalesce(new.brand_id, old.brand_id), coalesce(new.finishing_task_id, old.finishing_task_id)
  );
  return null;
end
$$;

create trigger follow_finishing_rate after insert or update or delete on public.finishing_rates
for each row execute function private.follow_finishing_rate();

create function private.lock_finishing_model(product_model_id uuid) returns public.product_models
language plpgsql set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models
  where product_models.id = lock_finishing_model.product_model_id
  for no key update;
  perform private.require_brand(model.brand_id, '{finishing}');
  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  return model;
end
$$;

create function private.lock_models_of_items(item_ids uuid[]) returns void
language plpgsql set search_path = ''
as $$
begin
  perform from public.product_models as models
  where models.id in (
    select items.product_model_id from public.product_items as items
    where items.id = any (lock_models_of_items.item_ids)
  )
  order by models.id
  for no key update;
end
$$;

create function private.is_finishing_short(product_model_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from private.finishing_items as items
    where items.product_model_id = is_finishing_short.product_model_id and items.remaining < 0
  )
$$;

create function private.is_finishing_overworked(product_model_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.finishing_work_logs as logs
    where logs.product_model_id = is_finishing_overworked.product_model_id and logs.voided_at is null
    group by logs.finishing_task_id
    having sum(logs.quantity) > (
      select coalesce(sum(models.arrived), 0) from private.finishing_models as models
      where models.product_model_id = is_finishing_overworked.product_model_id
    )
  )
$$;

create function private.keep_finished_inspection() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  card_model_id uuid;
begin
  select models.id into card_model_id
  from public.sewing_cards as cards
  join public.product_models as models on models.id = cards.product_model_id
  where cards.id = new.sewing_card_id
  for no key update of models;

  if private.is_finishing_short(card_model_id) or private.is_finishing_overworked(card_model_id) then
    raise exception 'These pieces were already worked on in finishing' using errcode = 'IN006';
  end if;
  return null;
end
$$;

create trigger keep_finished_inspection after update of voided_at on public.inspections
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.keep_finished_inspection();

create function private.keep_paid_finishing_work() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  raise exception 'This work is already on a wage slip' using errcode = 'FN007';
end
$$;

create trigger keep_paid_finishing_work before update of rate, voided_at on public.finishing_work_logs
for each row when (
  old.wage_payment_id is not null and new.wage_payment_id is not null
  and (old.rate, old.voided_at) is distinct from (new.rate, new.voided_at)
)
execute function private.keep_paid_finishing_work();

create function private.keep_awaiting_location() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.finishing_batches as batches
    where batches.location_id = new.id and batches.received_at is null and batches.voided_at is null
  ) then
    raise exception 'Goods are on their way to this location' using errcode = 'ST006';
  end if;
  return new;
end
$$;

create trigger keep_awaiting_location before update of kind, archived_at on public.locations
for each row when (
  (old.archived_at is null and new.archived_at is not null)
  or (old.kind <> 'fabric_warehouse' and new.kind = 'fabric_warehouse')
) execute function private.keep_awaiting_location();

create function public.save_finishing_task(
  finishing_task_id uuid,
  brand_id uuid,
  name text,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.finishing_tasks (id, brand_id, name, sort_order)
  values (
    save_finishing_task.finishing_task_id,
    save_finishing_task.brand_id,
    trim(save_finishing_task.name),
    (
      select coalesce(max(others.sort_order), 0) + 1
      from public.finishing_tasks as others
      where others.brand_id = save_finishing_task.brand_id
    )
  )
  on conflict (id) do update set name = excluded.name;

  perform private.finish_draft(save_finishing_task.draft_id, save_finishing_task.editing_key);
end
$$;

create function public.set_finishing_task_archived(finishing_task_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.finishing_tasks as current_task
  set archived_at = case when archived then coalesce(current_task.archived_at, now()) end
  where current_task.id = set_finishing_task_archived.finishing_task_id;
  perform private.require_change(found);
end
$$;

create function public.order_finishing_tasks(brand_id uuid, finishing_task_ids uuid[]) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.finishing_tasks as current_task set sort_order = wanted.place
  from unnest(order_finishing_tasks.finishing_task_ids) with ordinality as wanted (id, place)
  where current_task.id = wanted.id and current_task.brand_id = order_finishing_tasks.brand_id;
  perform private.require_change(found);
end
$$;

create function public.list_finishing_tasks(
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  sort public.size_sort default 'place',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  archived_at timestamptz,
  amount bigint
)
language sql stable set search_path = ''
as $$
  with sorted as (
    select
      tasks.*,
      case when sort = 'name' then lower(tasks.name) else '' end as text_key,
      case when sort = 'place' then tasks.sort_order else 0 end as number_key
    from public.finishing_tasks as tasks
    where tasks.brand_id = list_finishing_tasks.brand_id
  )
  select
    sorted.id,
    sorted.name,
    sorted.archived_at,
    (
      select rates.amount from public.finishing_rates as rates
      where rates.finishing_task_id = sorted.id and rates.product_model_id is null
        and rates.effective_from <= (now() at time zone 'Asia/Jakarta')::date
      order by rates.effective_from desc
      limit 1
    )
  from sorted
  where sorted.name ilike private.search_pattern(list_finishing_tasks.search)
    and private.has_status(sorted.archived_at, only_statuses)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create function public.save_finishing_rates(
  brand_id uuid,
  effective_from date,
  rates jsonb,
  product_model_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.require_brand(save_finishing_rates.brand_id, '{}');
  if save_finishing_rates.effective_from < (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A wage cannot change in the past' using errcode = 'WG001';
  end if;
  if save_finishing_rates.product_model_id is not null then
    perform private.lock_kept_model(save_finishing_rates.brand_id, save_finishing_rates.product_model_id);
  end if;

  insert into public.finishing_rates as saved (
    brand_id, finishing_task_id, product_model_id, amount, effective_from
  )
  select
    save_finishing_rates.brand_id,
    typed.finishing_task_id,
    save_finishing_rates.product_model_id,
    typed.amount,
    save_finishing_rates.effective_from
  from jsonb_to_recordset(save_finishing_rates.rates) as typed (finishing_task_id uuid, amount bigint)
  left join lateral (
    select kept.amount from public.finishing_rates as kept
    where kept.finishing_task_id = typed.finishing_task_id
      and kept.product_model_id is not distinct from save_finishing_rates.product_model_id
      and kept.effective_from <= save_finishing_rates.effective_from
    order by kept.effective_from desc
    limit 1
  ) as in_force on true
  where typed.amount is distinct from in_force.amount
    and (typed.amount is not null or save_finishing_rates.product_model_id is not null)
  on conflict on constraint finishing_rates_day_key do update set amount = excluded.amount
  where saved.amount is distinct from excluded.amount;

  perform private.finish_draft(save_finishing_rates.draft_id, save_finishing_rates.editing_key);
end
$$;

create function public.cancel_finishing_rate(finishing_rate_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  rate public.finishing_rates;
begin
  select * into rate from public.finishing_rates
  where finishing_rates.id = cancel_finishing_rate.finishing_rate_id for update;
  perform private.require_brand(rate.brand_id, '{}');
  if rate.effective_from <= (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'This wage is already in use' using errcode = 'WG002';
  end if;
  delete from public.finishing_rates as cancelled where cancelled.id = rate.id;
end
$$;

create function public.list_finishing_rates(
  brand_id uuid,
  search text default '',
  only_task_ids uuid[] default '{}',
  only_scopes public.finishing_rate_scope[] default '{}',
  only_model_id uuid default null,
  sort public.amount_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  finishing_task_id uuid,
  task_name text,
  product_model_id uuid,
  model_code text,
  amount bigint,
  effective_from date,
  is_upcoming boolean
)
language sql stable set search_path = ''
as $$
  with shown as (
    select distinct on (rates.finishing_task_id, rates.product_model_id, rates.effective_from > days.today, later.place)
      rates.*,
      rates.effective_from > days.today as is_upcoming,
      tasks.name as task_name,
      tasks.sort_order,
      models.code as model_code
    from (select (now() at time zone 'Asia/Jakarta')::date as today) as days
    cross join public.finishing_rates as rates
    cross join lateral (
      select case when rates.effective_from > days.today then rates.effective_from end as place
    ) as later
    join public.finishing_tasks as tasks on tasks.id = rates.finishing_task_id
    left join public.product_models as models on models.id = rates.product_model_id
    where rates.brand_id = list_finishing_rates.brand_id
      and tasks.archived_at is null
      and models.voided_at is null
    order by
      rates.finishing_task_id, rates.product_model_id, rates.effective_from > days.today, later.place,
      rates.effective_from desc
  ), sorted as (
    select
      shown.*,
      case when sort = 'amount' then -coalesce(shown.amount, 0) else 0 end as number_key,
      case sort
        when 'newest' then -extract(epoch from shown.effective_from)
        when 'oldest' then extract(epoch from shown.effective_from)
        else 0
      end as day_key,
      coalesce(shown.model_code, '') as model_key,
      shown.is_upcoming::integer * extract(epoch from shown.effective_from) as time_key
    from shown
    where shown.amount is not null or shown.is_upcoming
  )
  select
    sorted.id, sorted.finishing_task_id, sorted.task_name, sorted.product_model_id, sorted.model_code,
    sorted.amount, sorted.effective_from, sorted.is_upcoming
  from sorted
  where concat_ws(' ', sorted.task_name, sorted.model_code) ilike private.search_pattern(list_finishing_rates.search)
    and (cardinality(only_task_ids) = 0 or sorted.finishing_task_id = any (only_task_ids))
    and (
      cardinality(only_scopes) = 0
      or (case when sorted.product_model_id is null then 'base' else 'model' end)::public.finishing_rate_scope
        = any (only_scopes)
    )
    and (only_model_id is null or sorted.product_model_id = only_model_id)
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.model_key, sorted.sort_order, sorted.time_key, sorted.id) > (
        select
          last_seen.number_key, last_seen.day_key, last_seen.model_key, last_seen.sort_order, last_seen.time_key,
          last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.model_key, sorted.sort_order, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create function public.record_finishing_work(
  product_model_id uuid,
  worked_on date,
  lines jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models := private.lock_finishing_model(record_finishing_work.product_model_id);
begin
  if record_finishing_work.worked_on is null
    or record_finishing_work.worked_on not between model.cut_on and (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Finishing happens between the cut and today' using errcode = 'FN005';
  end if;
  if coalesce(jsonb_array_length(record_finishing_work.lines), 0) = 0 or exists (
    select from jsonb_to_recordset(record_finishing_work.lines) as entered (quantity integer)
    where coalesce(entered.quantity, 0) < 1
  ) then
    raise exception 'Every line needs a quantity' using errcode = 'ST005';
  end if;
  if exists (
    select from jsonb_to_recordset(record_finishing_work.lines) as entered (finishing_task_id uuid, worker_id uuid)
    left join public.workers
      on workers.id = entered.worker_id and workers.brand_id = model.brand_id
      and workers.does_finishing and workers.archived_at is null
    left join public.finishing_tasks as tasks
      on tasks.id = entered.finishing_task_id and tasks.brand_id = model.brand_id and tasks.archived_at is null
    where workers.id is null or tasks.id is null
  ) then
    raise exception 'This person or this task is not in finishing' using errcode = 'FN004';
  end if;
  if exists (
    select from jsonb_to_recordset(record_finishing_work.lines) as entered (finishing_task_id uuid)
    where not exists (
      select from private.finishing_rate_on(entered.finishing_task_id, model.id, record_finishing_work.worked_on)
    )
  ) then
    raise exception 'This task has no rate yet' using errcode = 'FN003';
  end if;

  insert into public.finishing_work_logs (
    brand_id, product_model_id, finishing_task_id, worker_id, quantity, rate, worked_on, note
  )
  select
    model.brand_id, model.id, entered.finishing_task_id, entered.worker_id, sum(entered.quantity),
    (select rate.amount from private.finishing_rate_on(
      entered.finishing_task_id, model.id, record_finishing_work.worked_on
    ) as rate),
    record_finishing_work.worked_on, private.clean_text(record_finishing_work.note)
  from jsonb_to_recordset(record_finishing_work.lines)
    as entered (finishing_task_id uuid, worker_id uuid, quantity integer)
  group by entered.finishing_task_id, entered.worker_id;

  if private.is_finishing_overworked(model.id) then
    raise exception 'More pieces than finishing received' using errcode = 'FN001';
  end if;
  perform private.finish_draft(record_finishing_work.draft_id, record_finishing_work.editing_key);
end
$$;

create function public.void_finishing_work(finishing_work_log_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  log public.finishing_work_logs;
  given_reason text;
begin
  select * into log from public.finishing_work_logs as logs
  where logs.id = void_finishing_work.finishing_work_log_id for update;
  perform private.require_brand(log.brand_id, '{finishing}');
  if log.voided_at is not null then
    raise exception 'This work was already voided' using errcode = 'FN008';
  end if;
  if log.wage_payment_id is not null then
    raise exception 'This work is already on a wage slip' using errcode = 'FN007';
  end if;
  given_reason := private.require_reason(void_finishing_work.reason);
  update public.finishing_work_logs as logs set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where logs.id = log.id;
end
$$;

create function private.check_defects_of_card(sewing_card_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  if exists (
    select from public.finishing_defects as defects
    join public.product_items as items on items.id = defects.product_item_id
    left join public.cutting_results as results
      on results.product_model_id = items.product_model_id
      and results.fabric_colorway_id = items.fabric_colorway_id
      and results.size_id = items.size_id
    left join private.inspected_items as checked
      on checked.cutting_result_id = results.id and checked.sewing_card_id = defects.sewing_card_id
    where defects.sewing_card_id = check_defects_of_card.sewing_card_id
      and defects.voided_at is null
      and defects.returned_on is null
    group by defects.product_item_id, checked.passed
    having sum(defects.quantity) > coalesce(checked.passed, 0)
  ) then
    raise exception 'This card holds fewer pieces of this color' using errcode = 'FN006';
  end if;
end
$$;

create function public.record_finishing_defects(
  product_model_id uuid,
  found_on date,
  lines jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models := private.lock_finishing_model(record_finishing_defects.product_model_id);
  line record;
  defect public.finishing_defects;
begin
  if record_finishing_defects.found_on is null
    or record_finishing_defects.found_on not between model.cut_on and (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'Finishing happens between the cut and today' using errcode = 'FN005';
  end if;
  if coalesce(jsonb_array_length(record_finishing_defects.lines), 0) = 0 or exists (
    select from jsonb_to_recordset(record_finishing_defects.lines) as entered (quantity integer)
    where coalesce(entered.quantity, 0) < 1
  ) then
    raise exception 'Every line needs a quantity' using errcode = 'ST005';
  end if;

  for line in
    select entered.*, cards.worker_id, cards.wage_rate, items.id as kept_item_id
    from jsonb_to_recordset(record_finishing_defects.lines) as entered (
      product_item_id uuid, sewing_card_id uuid, outcome public.inspection_outcome, reject_reason_id uuid,
      quantity integer
    )
    left join public.product_items as items on items.id = entered.product_item_id and items.product_model_id = model.id
    left join public.sewing_cards as cards on cards.id = entered.sewing_card_id
  loop
    if line.kept_item_id is null then
      raise exception 'This model has no such color and size' using errcode = 'ST003';
    end if;
    insert into public.finishing_defects (
      brand_id, product_item_id, sewing_card_id, outcome, reject_reason_id, quantity, found_on, note
    )
    values (
      model.brand_id, line.product_item_id, line.sewing_card_id, line.outcome, line.reject_reason_id, line.quantity,
      record_finishing_defects.found_on, private.clean_text(record_finishing_defects.note)
    )
    returning * into defect;
    if defect.sewing_card_id is not null then
      perform private.check_defects_of_card(defect.sewing_card_id);
    end if;
    if defect.outcome = 'rejected' and line.worker_id is not null and (
      select reasons.is_sewing_fault from public.reject_reasons as reasons where reasons.id = defect.reject_reason_id
    ) then
      insert into public.deduction_proposals (brand_id, finishing_defect_id, worker_id, quantity, amount)
      values (model.brand_id, defect.id, line.worker_id, defect.quantity, defect.quantity * line.wage_rate);
    end if;
  end loop;

  if private.is_finishing_short(model.id) then
    raise exception 'There are not enough pieces in finishing' using errcode = 'FN002';
  end if;
  perform private.finish_draft(record_finishing_defects.draft_id, record_finishing_defects.editing_key);
end
$$;

create function private.lock_finishing_defect(finishing_defect_id uuid) returns public.finishing_defects
language plpgsql set search_path = ''
as $$
declare
  defect public.finishing_defects;
begin
  perform private.lock_models_of_items(array(
    select defects.product_item_id from public.finishing_defects as defects
    where defects.id = lock_finishing_defect.finishing_defect_id
  ));
  select * into defect from public.finishing_defects as defects
  where defects.id = lock_finishing_defect.finishing_defect_id for update;
  perform private.require_brand(defect.brand_id, '{finishing}');
  if defect.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'FN008';
  end if;
  return defect;
end
$$;

create function public.return_finishing_repair(finishing_defect_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  defect public.finishing_defects := private.lock_finishing_defect(return_finishing_repair.finishing_defect_id);
begin
  if defect.outcome <> 'repair' or defect.returned_on is not null then
    raise exception 'These pieces are not with the sewer' using errcode = 'FN009';
  end if;
  update public.finishing_defects as defects set
    returned_on = (now() at time zone 'Asia/Jakarta')::date, returned_by = private.current_staff_id()
  where defects.id = defect.id;
end
$$;

create function public.void_finishing_defect(finishing_defect_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  defect public.finishing_defects := private.lock_finishing_defect(void_finishing_defect.finishing_defect_id);
  given_reason text := private.require_reason(void_finishing_defect.reason);
begin
  update public.deduction_proposals as proposals set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where proposals.finishing_defect_id = defect.id;
  update public.finishing_defects as defects set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where defects.id = defect.id;
end
$$;

create function public.hand_over_finished_goods(
  finishing_batch_id uuid,
  brand_id uuid,
  location_id uuid,
  pieces jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  item_ids uuid[];
begin
  perform private.require_brand(hand_over_finished_goods.brand_id, '{finishing}');
  perform private.require_stock_location(hand_over_finished_goods.brand_id, hand_over_finished_goods.location_id);
  if coalesce(jsonb_array_length(hand_over_finished_goods.pieces), 0) = 0 or exists (
    select from jsonb_to_recordset(hand_over_finished_goods.pieces) as piece (quantity integer)
    where coalesce(piece.quantity, 0) < 1
  ) then
    raise exception 'Every line needs a quantity' using errcode = 'ST005';
  end if;
  item_ids := array(
    select piece.product_item_id
    from jsonb_to_recordset(hand_over_finished_goods.pieces) as piece (product_item_id uuid)
  );
  perform private.lock_models_of_items(item_ids);

  insert into public.finishing_batches (id, brand_id, location_id, document_number, note)
  values (
    hand_over_finished_goods.finishing_batch_id,
    hand_over_finished_goods.brand_id,
    hand_over_finished_goods.location_id,
    private.next_document_number(hand_over_finished_goods.brand_id, 'finishing_batch'),
    private.clean_text(hand_over_finished_goods.note)
  );
  insert into public.finishing_batch_items (brand_id, finishing_batch_id, product_item_id, quantity)
  select hand_over_finished_goods.brand_id, hand_over_finished_goods.finishing_batch_id, piece.product_item_id, piece.quantity
  from jsonb_to_recordset(hand_over_finished_goods.pieces) as piece (product_item_id uuid, quantity integer);

  if exists (
    select from unnest(item_ids) as wanted (id)
    left join private.finishing_items as items on items.product_item_id = wanted.id
    where coalesce(items.remaining, -1) < 0
  ) then
    raise exception 'There are not enough pieces in finishing' using errcode = 'FN002';
  end if;
  perform private.finish_draft(hand_over_finished_goods.draft_id, hand_over_finished_goods.editing_key);
end
$$;

create function private.lock_finishing_batch(finishing_batch_id uuid) returns public.finishing_batches
language plpgsql set search_path = ''
as $$
declare
  batch public.finishing_batches;
begin
  perform private.lock_models_of_items(array(
    select lines.product_item_id from public.finishing_batch_items as lines
    where lines.finishing_batch_id = lock_finishing_batch.finishing_batch_id
  ));
  select * into batch from public.finishing_batches as batches
  where batches.id = lock_finishing_batch.finishing_batch_id for update;
  perform private.require_brand(batch.brand_id, '{finishing,distribution,cashier}');
  if batch.voided_at is not null then
    raise exception 'This was already voided' using errcode = 'FN008';
  end if;
  return batch;
end
$$;

create function public.receive_finishing_batch(
  finishing_batch_id uuid,
  received jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  batch public.finishing_batches := private.lock_finishing_batch(receive_finishing_batch.finishing_batch_id);
  goods record;
begin
  if batch.received_at is not null then
    raise exception 'These goods were already received' using errcode = 'FN010';
  end if;
  if not private.receives_at(batch.brand_id, batch.location_id) then
    raise exception 'Someone else receives goods here' using errcode = '42501';
  end if;

  update public.finishing_batch_items as lines set received_quantity = counted.quantity
  from jsonb_to_recordset(receive_finishing_batch.received) as counted (product_item_id uuid, quantity integer)
  where lines.finishing_batch_id = batch.id and lines.product_item_id = counted.product_item_id;
  if exists (
    select from public.finishing_batch_items as lines
    where lines.finishing_batch_id = batch.id and lines.received_quantity is null
  ) then
    raise exception 'Every line has to be counted' using errcode = 'DN003';
  end if;

  for goods in
    select
      items.product_model_id,
      jsonb_agg(jsonb_build_object(
        'colorway_id', items.fabric_colorway_id, 'size_id', items.size_id, 'quantity', lines.received_quantity
      )) as pieces
    from public.finishing_batch_items as lines
    join public.product_items as items on items.id = lines.product_item_id
    where lines.finishing_batch_id = batch.id and lines.received_quantity > 0
    group by items.product_model_id
    order by items.product_model_id
  loop
    perform private.receive_finished_goods(
      batch.brand_id, batch.location_id, goods.product_model_id, goods.pieces, batch.id, batch.document_number
    );
  end loop;

  update public.finishing_batches as batches set received_at = now(), received_by = private.current_staff_id()
  where batches.id = batch.id;
  perform private.finish_draft(receive_finishing_batch.draft_id, receive_finishing_batch.editing_key);
end
$$;

create function private.may_void_finishing_batch(batch public.finishing_batches) returns boolean
language sql stable set search_path = ''
as $$
  select batch.voided_at is null and case
    when batch.received_at is null then batch.brand_id in (select private.brand_ids_with_role('{finishing}')) and (
      private.own_void_until(batch.created_by, batch.created_at) is not null
      or private.holds_permission(batch.brand_id, 'void_transaction')
    )
    else private.receives_at(batch.brand_id, batch.location_id) and (
      private.own_void_until(batch.received_by, batch.received_at) is not null
      or private.holds_permission(batch.brand_id, 'void_transaction')
    )
  end
$$;

create function public.void_finishing_batch(finishing_batch_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  batch public.finishing_batches := private.lock_finishing_batch(void_finishing_batch.finishing_batch_id);
  given_reason text;
begin
  if batch.received_at is null then
    perform private.require_brand(batch.brand_id, '{finishing}');
    given_reason := private.require_void(
      batch.brand_id, batch.created_by, batch.created_at, void_finishing_batch.reason
    );
  else
    if not private.receives_at(batch.brand_id, batch.location_id) then
      raise exception 'Someone else receives goods here' using errcode = '42501';
    end if;
    given_reason := private.require_void(
      batch.brand_id, batch.received_by, batch.received_at, void_finishing_batch.reason
    );
    perform private.reverse_stock_movements('production', batch.id);
  end if;
  update public.finishing_batches as batches set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where batches.id = batch.id;
end
$$;

create function public.list_finishing_models(
  brand_id uuid,
  search text default '',
  only_stages public.finishing_stage[] default '{}',
  arrived_from date default null,
  arrived_until date default null,
  sort public.quantity_sort default 'oldest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  photo_path text,
  main_fabric_name text,
  stage public.finishing_stage,
  last_arrived_on date,
  arrived integer,
  remaining integer,
  in_repair integer,
  rejected integer,
  on_its_way integer,
  received integer,
  tasks jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_finishing_models.search);
begin
  perform private.require_brand(list_finishing_models.brand_id, '{finishing,sewing,distribution,finance}');

  return query
  with sorted as (
    select
      pieces.*,
      models.code,
      models.photo_path,
      models.main_fabric_id,
      case when sort = 'quantity' then -pieces.remaining else 0 end as number_key,
      case sort when 'code' then 0 when 'quantity' then 0 when 'oldest' then 1 else -1 end
        * extract(epoch from pieces.last_arrived_on) as day_key
    from private.finishing_models as pieces
    join public.product_models as models on models.id = pieces.product_model_id
    where pieces.brand_id = list_finishing_models.brand_id and pieces.arrived > 0
  )
  select
    sorted.product_model_id,
    sorted.code,
    private.period_label(sorted.product_model_id),
    sorted.photo_path,
    (select concat_ws(' ', fabrics.vendor_code, fabrics.name) from public.fabrics where fabrics.id = sorted.main_fabric_id),
    sorted.stage,
    sorted.last_arrived_on,
    sorted.arrived,
    sorted.remaining,
    sorted.in_repair,
    sorted.rejected,
    sorted.on_its_way,
    sorted.received,
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', tasks.id, 'name', tasks.name, 'done', done.quantity)
        order by tasks.sort_order, tasks.name
      ), '[]')
      from (
        select logs.finishing_task_id, sum(logs.quantity) as quantity
        from public.finishing_work_logs as logs
        where logs.product_model_id = sorted.product_model_id and logs.voided_at is null
        group by logs.finishing_task_id
      ) as done
      join public.finishing_tasks as tasks on tasks.id = done.finishing_task_id
    )
  from sorted
  where (
      sorted.code ilike pattern
      or exists (
        select from private.product_item_names as items
        where items.product_model_id = sorted.product_model_id and items.plain_color_name ilike pattern
      )
    )
    and case
      when cardinality(only_stages) = 0 then sorted.stage <> 'finished'
      else sorted.stage = any (only_stages)
    end
    and (arrived_from is null or sorted.last_arrived_on >= arrived_from)
    and (arrived_until is null or sorted.last_arrived_on <= arrived_until)
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.code, sorted.product_model_id) > (
        select last_seen.number_key, last_seen.day_key, last_seen.code, last_seen.product_model_id
        from sorted as last_seen where last_seen.product_model_id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.code, sorted.product_model_id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_finishing_model(product_model_id uuid) returns table (
  id uuid,
  brand_id uuid,
  code text,
  period_name text,
  photo_path text,
  cut_on date,
  cut integer,
  arrived integer,
  remaining integer,
  in_repair integer,
  rejected integer,
  on_its_way integer,
  received integer,
  items jsonb,
  tasks jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models where product_models.id = get_finishing_model.product_model_id;
  if model.id is null then
    return;
  end if;
  perform private.require_brand(model.brand_id, '{finishing,sewing,distribution,finance}');

  return query
  select
    model.id, model.brand_id, model.code,
    (select periods.name from public.fiscal_periods as periods where periods.id = model.fiscal_period_id),
    model.photo_path, model.cut_on,
    pieces.cut, pieces.arrived, pieces.remaining, pieces.in_repair, pieces.rejected, pieces.on_its_way, pieces.received,
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', names.id, 'color_name', names.color_name, 'size_id', names.size_id, 'size_name', names.size_name,
          'cut', items.cut, 'arrived', items.arrived, 'remaining', items.remaining, 'in_repair', items.in_repair,
          'rejected', items.rejected, 'on_its_way', items.on_its_way, 'received', items.received
        )
        order by names.color_order, names.size_order, names.size_name
      )
      from private.finishing_items as items
      join private.product_item_names as names on names.id = items.product_item_id
      where items.product_model_id = model.id
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', tasks.id, 'name', tasks.name, 'done', done.quantity,
          'rate', case
            when model.brand_id in (select private.brand_ids_with_role('{finishing,sewing,finance}')) then rate.amount
          end
        )
        order by tasks.sort_order, tasks.name
      ), '[]')
      from public.finishing_tasks as tasks
      cross join lateral (
        select coalesce(sum(logs.quantity), 0) as quantity
        from public.finishing_work_logs as logs
        where logs.finishing_task_id = tasks.id and logs.product_model_id = model.id and logs.voided_at is null
      ) as done
      left join lateral private.finishing_rate_on(
        tasks.id, model.id, (now() at time zone 'Asia/Jakarta')::date
      ) as rate on true
      where tasks.brand_id = model.brand_id and (tasks.archived_at is null or done.quantity > 0)
    )
  from private.finishing_models as pieces
  where pieces.product_model_id = model.id;
end
$$;

create function public.list_finishing_cards(product_model_id uuid) returns table (
  sewing_card_id uuid,
  number text,
  maker_code text,
  maker_name text,
  product_item_id uuid,
  quantity integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(
    (select models.brand_id from public.product_models as models where models.id = list_finishing_cards.product_model_id),
    '{finishing}'
  );

  return query
  select cards.id, cards.number, cards.maker_code, cards.maker_name, items.id, checked.passed - coalesce((
    select sum(defects.quantity)::integer from public.finishing_defects as defects
    where defects.sewing_card_id = cards.id and defects.product_item_id = items.id
      and defects.voided_at is null and defects.returned_on is null
  ), 0)
  from private.sewing_card_details as cards
  join private.inspected_items as checked on checked.sewing_card_id = cards.id and checked.passed > 0
  join public.cutting_results as results on results.id = checked.cutting_result_id
  join public.product_items as items
    on items.product_model_id = results.product_model_id
    and items.fabric_colorway_id = results.fabric_colorway_id
    and items.size_id = results.size_id
  where cards.product_model_id = list_finishing_cards.product_model_id and cards.voided_at is null
  order by cards.number, items.id;
end
$$;

create function public.list_finishing_workers(
  brand_id uuid,
  search text default '',
  only_unpaid boolean default null,
  sort public.amount_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  name text,
  can_work boolean,
  unpaid_pieces integer,
  unpaid_wage bigint,
  last_worked_on date
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_finishing_workers.brand_id, '{finishing,sewing,finance}');

  return query
  with sorted as (
    select
      workers.id,
      workers.code,
      workers.name,
      workers.does_finishing and workers.archived_at is null as can_work,
      unpaid.pieces,
      unpaid.wage,
      worked.last_on,
      case when sort = 'amount' then -unpaid.wage else 0 end as number_key,
      case sort when 'newest' then -1 when 'oldest' then 1 else 0 end
        * extract(epoch from coalesce(worked.last_on, date '2000-01-01')) as day_key,
      lower(workers.name) as text_key
    from public.workers
    cross join lateral (
      select coalesce(sum(work.quantity), 0)::integer as pieces, coalesce(sum(work.amount), 0)::bigint as wage
      from private.finishing_work as work
      where work.worker_id = workers.id and work.status = 'unpaid'
    ) as unpaid
    cross join lateral (
      select max(work.worked_on) as last_on from public.finishing_work_logs as work
      where work.worker_id = workers.id and work.voided_at is null
    ) as worked
    where workers.brand_id = list_finishing_workers.brand_id
      and (workers.does_finishing and workers.archived_at is null or unpaid.pieces > 0)
  )
  select sorted.id, sorted.code, sorted.name, sorted.can_work, sorted.pieces, sorted.wage, sorted.last_on
  from sorted
  where concat_ws(' ', sorted.code, sorted.name) ilike private.search_pattern(list_finishing_workers.search)
    and (only_unpaid is null or only_unpaid = (sorted.pieces > 0))
    and (
      after_id is null
      or (sorted.number_key, sorted.day_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.day_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.day_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_finishing_work(
  brand_id uuid,
  search text default '',
  only_task_ids uuid[] default '{}',
  only_worker_ids uuid[] default '{}',
  only_statuses public.finishing_work_status[] default '{}',
  only_model_id uuid default null,
  worked_from date default null,
  worked_until date default null,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  task_name text,
  worker_id uuid,
  worker_code text,
  worker_name text,
  quantity integer,
  rate bigint,
  amount bigint,
  worked_on date,
  status public.finishing_work_status,
  slip_number text,
  note text,
  recorded_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_finishing_work.search);
begin
  perform private.require_brand(list_finishing_work.brand_id, '{finishing,sewing,finance}');

  return query
  with sorted as (
    select
      work.*,
      models.code as model_code,
      tasks.name as task_name,
      workers.code as worker_code,
      workers.name as worker_name,
      case when sort = 'code' then models.code else '' end as text_key,
      case when sort = 'quantity' then -work.quantity else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from work.worked_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from work.created_at) as time_key
    from private.finishing_work as work
    join public.product_models as models on models.id = work.product_model_id
    join public.finishing_tasks as tasks on tasks.id = work.finishing_task_id
    join public.workers on workers.id = work.worker_id
    where work.brand_id = list_finishing_work.brand_id
      and (only_model_id is null or work.product_model_id = only_model_id)
      and (cardinality(only_task_ids) = 0 or work.finishing_task_id = any (only_task_ids))
      and (cardinality(only_worker_ids) = 0 or work.worker_id = any (only_worker_ids))
      and (worked_from is null or work.worked_on >= worked_from)
      and (worked_until is null or work.worked_on <= worked_until)
  )
  select
    sorted.id, sorted.product_model_id, sorted.model_code, sorted.task_name, sorted.worker_id, sorted.worker_code,
    sorted.worker_name, sorted.quantity, sorted.rate, sorted.amount, sorted.worked_on, sorted.status,
    sorted.slip_number, sorted.note, private.staff_name(sorted.created_by), sorted.void_reason
  from sorted
  where concat_ws(' ', sorted.model_code, sorted.task_name, sorted.worker_code, sorted.worker_name) ilike pattern
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_finishing_defects(
  brand_id uuid,
  search text default '',
  only_statuses public.finishing_defect_status[] default '{}',
  only_reason_ids uuid[] default '{}',
  only_model_id uuid default null,
  found_from date default null,
  found_until date default null,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  product_model_id uuid,
  model_code text,
  color_name text,
  size_name text,
  reason_name text,
  is_sewing_fault boolean,
  quantity integer,
  found_on date,
  returned_on date,
  status public.finishing_defect_status,
  card_number text,
  maker_name text,
  note text,
  recorded_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_finishing_defects.search);
begin
  perform private.require_brand(list_finishing_defects.brand_id, '{finishing,sewing,finance}');

  return query
  with sorted as (
    select
      defects.*,
      names.product_model_id,
      names.color_name,
      names.size_name,
      models.code as model_code,
      reasons.name as reason_name,
      reasons.is_sewing_fault,
      cards.number as card_number,
      cards.maker_name,
      (case
        when defects.voided_at is not null then 'voided'
        when defects.outcome = 'rejected' then 'rejected'
        when defects.returned_on is null then 'in_repair'
        else 'returned'
      end)::public.finishing_defect_status as status,
      case when sort = 'code' then models.code else '' end as text_key,
      case when sort = 'quantity' then -defects.quantity else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from defects.found_on) as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from defects.created_at) as time_key
    from public.finishing_defects as defects
    join private.product_item_names as names on names.id = defects.product_item_id
    join public.product_models as models on models.id = names.product_model_id
    join public.reject_reasons as reasons on reasons.id = defects.reject_reason_id
    left join private.sewing_card_details as cards on cards.id = defects.sewing_card_id
    where defects.brand_id = list_finishing_defects.brand_id
      and (only_model_id is null or names.product_model_id = only_model_id)
      and (cardinality(only_reason_ids) = 0 or defects.reject_reason_id = any (only_reason_ids))
      and (found_from is null or defects.found_on >= found_from)
      and (found_until is null or defects.found_on <= found_until)
  )
  select
    sorted.id, sorted.product_model_id, sorted.model_code, sorted.color_name, sorted.size_name, sorted.reason_name,
    sorted.is_sewing_fault, sorted.quantity, sorted.found_on, sorted.returned_on, sorted.status, sorted.card_number,
    sorted.maker_name, sorted.note, private.staff_name(sorted.created_by), sorted.void_reason
  from sorted
  where concat_ws(' ', sorted.model_code, sorted.reason_name, sorted.card_number, sorted.maker_name) ilike pattern
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.finishing_batch_status(batch public.finishing_batches) returns public.finishing_batch_status
language sql immutable set search_path = ''
as $$
  select (case
    when batch.voided_at is not null then 'voided'
    when batch.received_at is not null then 'received'
    else 'sent'
  end)::public.finishing_batch_status
$$;

create function public.list_finishing_batches(
  brand_id uuid,
  search text default '',
  only_statuses public.finishing_batch_status[] default '{}',
  only_location_ids uuid[] default '{}',
  only_model_id uuid default null,
  sent_from date default null,
  sent_until date default null,
  sort public.quantity_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  location_name text,
  model_codes text,
  quantity integer,
  received_quantity integer,
  status public.finishing_batch_status,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_finishing_batches.search);
begin
  perform private.require_brand(list_finishing_batches.brand_id, '{finishing,distribution,cashier,finance}');

  return query
  with sorted as (
    select
      batches.*,
      locations.name as location_name,
      goods.model_codes,
      goods.quantity,
      goods.received_quantity,
      private.finishing_batch_status(batches) as status,
      case when sort = 'code' then goods.model_codes else '' end as text_key,
      case when sort = 'quantity' then -goods.quantity else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from batches.created_at) as time_key
    from public.finishing_batches as batches
    join public.locations on locations.id = batches.location_id
    cross join lateral (
      select
        string_agg(distinct models.code, ', ') as model_codes,
        sum(lines.quantity)::integer as quantity,
        sum(lines.received_quantity)::integer as received_quantity,
        bool_or(models.id = only_model_id) as has_model
      from public.finishing_batch_items as lines
      join public.product_items as items on items.id = lines.product_item_id
      join public.product_models as models on models.id = items.product_model_id
      where lines.finishing_batch_id = batches.id
    ) as goods
    where batches.brand_id = list_finishing_batches.brand_id
      and (only_model_id is null or goods.has_model)
      and (cardinality(only_location_ids) = 0 or batches.location_id = any (only_location_ids))
      and (sent_from is null or batches.created_at >= sent_from::timestamp at time zone 'Asia/Jakarta')
      and (sent_until is null or batches.created_at < (sent_until + 1)::timestamp at time zone 'Asia/Jakarta')
  )
  select
    sorted.id, sorted.document_number, sorted.location_name, sorted.model_codes, sorted.quantity,
    sorted.received_quantity, sorted.status, sorted.created_at, private.staff_name(sorted.created_by)
  from sorted
  where concat_ws(' ', sorted.document_number, sorted.model_codes) ilike pattern
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.time_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.time_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_finishing_batch(finishing_batch_id uuid) returns table (
  id uuid,
  brand_id uuid,
  document_number text,
  location_name text,
  status public.finishing_batch_status,
  note text,
  created_at timestamptz,
  created_by_name text,
  received_at timestamptz,
  received_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_receive boolean,
  can_void boolean,
  own_void_until timestamptz,
  items jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  batch public.finishing_batches;
begin
  select * into batch from public.finishing_batches as batches where batches.id = get_finishing_batch.finishing_batch_id;
  if batch.id is null then
    return;
  end if;
  perform private.require_brand(batch.brand_id, '{finishing,distribution,cashier,finance}');

  return query
  select
    batch.id, batch.brand_id, batch.document_number,
    (select locations.name from public.locations where locations.id = batch.location_id),
    private.finishing_batch_status(batch), batch.note,
    batch.created_at, private.staff_name(batch.created_by),
    batch.received_at, private.staff_name(batch.received_by),
    batch.voided_at, private.staff_name(batch.voided_by), batch.void_reason,
    batch.received_at is null and batch.voided_at is null and private.receives_at(batch.brand_id, batch.location_id),
    private.may_void_finishing_batch(batch),
    case when private.may_void_finishing_batch(batch) then
      case when batch.received_at is null
        then private.own_void_until(batch.created_by, batch.created_at)
        else private.own_void_until(batch.received_by, batch.received_at)
      end
    end,
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', names.id, 'model_id', names.product_model_id, 'model_code', models.code,
          'color_name', names.color_name, 'size_id', names.size_id, 'size_name', names.size_name,
          'quantity', lines.quantity, 'received', lines.received_quantity
        )
        order by models.code, models.id, names.color_order, names.size_order, names.size_name
      )
      from public.finishing_batch_items as lines
      join private.product_item_names as names on names.id = lines.product_item_id
      join public.product_models as models on models.id = names.product_model_id
      where lines.finishing_batch_id = batch.id
    );
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_finishing_task, public.set_finishing_task_archived, public.order_finishing_tasks,
  public.list_finishing_tasks, public.save_finishing_rates, public.cancel_finishing_rate,
  public.list_finishing_rates, public.record_finishing_work, public.void_finishing_work,
  public.record_finishing_defects, public.return_finishing_repair, public.void_finishing_defect,
  public.hand_over_finished_goods, public.receive_finishing_batch, public.void_finishing_batch,
  public.list_finishing_models, public.get_finishing_model, public.list_finishing_cards,
  public.list_finishing_workers, public.list_finishing_work, public.list_finishing_defects,
  public.list_finishing_batches, public.get_finishing_batch
to authenticated;
