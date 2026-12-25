create type public.inspection_outcome as enum ('passed', 'repair', 'rejected');
create type public.deduction_decision as enum ('pending', 'deduct', 'waive');

create table public.reject_reasons (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 60),
  is_sewing_fault boolean not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id)
);

create unique index reject_reasons_name_key on public.reject_reasons (brand_id, lower(name))
where archived_at is null;
create index reject_reasons_created_by_idx on public.reject_reasons (created_by);

insert into public.reject_reasons (brand_id, name, is_sewing_fault)
select brands.id, reason.name, reason.is_sewing_fault
from public.brands
cross join (values
  ('Jahitan miring', true), ('Kancing lepas', true), ('Noda kain', false), ('Salah potong', false)
) as reason (name, is_sewing_fault);

alter table public.sewing_card_items add constraint sewing_card_items_id_brand_id_key unique (id, brand_id);

create table public.inspections (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sewing_card_id uuid not null,
  round integer not null check (round > 0),
  inspected_on date not null,
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (sewing_card_id, brand_id) references public.sewing_cards (id, brand_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create unique index inspections_round_key on public.inspections (sewing_card_id, round) where voided_at is null;
create index inspections_brand_id_inspected_on_idx on public.inspections (brand_id, inspected_on desc);
create index inspections_sewing_card_id_idx on public.inspections (sewing_card_id, brand_id);
create index inspections_created_by_idx on public.inspections (created_by);
create index inspections_voided_by_idx on public.inspections (voided_by);

create table public.inspection_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  inspection_id uuid not null,
  sewing_card_item_id uuid not null,
  outcome public.inspection_outcome not null,
  reject_reason_id uuid,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  constraint inspection_items_line_key
    unique nulls not distinct (inspection_id, sewing_card_item_id, outcome, reject_reason_id),
  foreign key (inspection_id, brand_id) references public.inspections (id, brand_id),
  foreign key (sewing_card_item_id, brand_id) references public.sewing_card_items (id, brand_id),
  foreign key (reject_reason_id, brand_id) references public.reject_reasons (id, brand_id),
  check ((outcome = 'passed') = (reject_reason_id is null))
);

create index inspection_items_brand_id_idx on public.inspection_items (brand_id);
create index inspection_items_inspection_id_idx on public.inspection_items (inspection_id, brand_id);
create index inspection_items_sewing_card_item_id_idx on public.inspection_items (sewing_card_item_id, brand_id);
create index inspection_items_reject_reason_id_idx on public.inspection_items (reject_reason_id, brand_id);
create index inspection_items_created_by_idx on public.inspection_items (created_by);

create table public.deduction_proposals (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  inspection_id uuid not null unique,
  worker_id uuid not null,
  quantity integer not null check (quantity > 0),
  amount bigint not null check (amount > 0),
  decision public.deduction_decision not null default 'pending',
  decided_at timestamptz,
  decided_by uuid references public.staff (id),
  note text check (length(note) <= 500),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  foreign key (inspection_id, brand_id) references public.inspections (id, brand_id),
  foreign key (worker_id, brand_id) references public.workers (id, brand_id),
  check ((decision = 'pending') = (decided_at is null)),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index deduction_proposals_brand_id_decision_idx on public.deduction_proposals (brand_id, decision);
create index deduction_proposals_inspection_id_idx on public.deduction_proposals (inspection_id, brand_id);
create index deduction_proposals_worker_id_idx on public.deduction_proposals (worker_id, brand_id);
create index deduction_proposals_decided_by_idx on public.deduction_proposals (decided_by);
create index deduction_proposals_created_by_idx on public.deduction_proposals (created_by);
create index deduction_proposals_voided_by_idx on public.deduction_proposals (voided_by);

alter table public.reject_reasons enable row level security;
alter table public.inspections enable row level security;
alter table public.inspection_items enable row level security;
alter table public.deduction_proposals enable row level security;

grant select,
  insert (id, brand_id, name, is_sewing_fault),
  update (name, is_sewing_fault, archived_at)
on public.reject_reasons to authenticated;
grant select on public.inspections, public.inspection_items, public.deduction_proposals to authenticated;

create policy "staff read reject reasons of their brands" on public.reject_reasons for select to authenticated
using (brand_id in (select private.accessible_brand_ids()));
create policy "managers add reject reasons to their brands" on public.reject_reasons for insert to authenticated
with check (brand_id in (select private.managed_brand_ids()));
create policy "managers edit reject reasons of their brands" on public.reject_reasons for update to authenticated
using (brand_id in (select private.managed_brand_ids()))
with check (brand_id in (select private.managed_brand_ids()));
create policy "sewing staff read inspections of their brands" on public.inspections for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "sewing staff read inspection items of their brands" on public.inspection_items for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "sewing staff read deductions of their brands" on public.deduction_proposals for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.reject_reasons
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.inspections
for each row execute function private.write_audit_log('sewing_card_id');
create trigger write_audit_log after insert or update or delete on public.inspection_items
for each row execute function private.write_audit_log('inspection_id');
create trigger write_audit_log after insert or update or delete on public.deduction_proposals
for each row execute function private.write_audit_log('worker_id');

insert into private.draft_forms (form_name) values ('reject_reason');

create or replace view private.record_names as
  select id, coalesce(full_name, username) as name from public.staff
  union all
  select id, name from public.brands
  union all
  select id, name from public.locations
  union all
  select id, name from public.sizes
  union all
  select id, name from public.suppliers
  union all
  select id, name from public.cash_accounts
  union all
  select id, name from public.fabric_types
  union all
  select id, name from public.colors
  union all
  select id, name from public.supply_types
  union all
  select id, concat_ws(' ', vendor_code, name) from public.fabrics
  union all
  select colorways.id, concat_ws(' ', colorways.code, colors.name)
  from public.fabric_colorways as colorways
  join public.colors on colors.id = colorways.color_id
  union all
  select id, name from public.supplies
  union all
  select id, name from public.cutters
  union all
  select id, name from public.fiscal_periods
  union all
  select id, code from public.product_models
  union all
  select id, code from public.fabric_lots
  union all
  select id, name from public.workers
  union all
  select id, name from public.sewing_workshops
  union all
  select items.id, concat_ws(' ', models.code, items.color_name, items.size_name)
  from private.product_item_names as items
  join public.product_models as models on models.id = items.product_model_id
  union all
  select id, name from public.reject_reasons;

create function public.save_reject_reason(
  reject_reason_id uuid,
  brand_id uuid,
  name text,
  is_sewing_fault boolean,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql set search_path = ''
as $$
begin
  insert into public.reject_reasons (id, brand_id, name, is_sewing_fault)
  values (
    save_reject_reason.reject_reason_id,
    save_reject_reason.brand_id,
    trim(save_reject_reason.name),
    save_reject_reason.is_sewing_fault
  )
  on conflict (id) do update set name = excluded.name, is_sewing_fault = excluded.is_sewing_fault;

  perform private.finish_draft(save_reject_reason.draft_id, save_reject_reason.editing_key);
end
$$;

create function public.set_reject_reason_archived(reject_reason_id uuid, archived boolean) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.reject_reasons as current_reason
  set archived_at = case when archived then coalesce(current_reason.archived_at, now()) end
  where current_reason.id = set_reject_reason_archived.reject_reason_id;
  perform private.require_change(found);
end
$$;

create function public.list_reject_reasons(
  brand_id uuid,
  search text default '',
  only_statuses public.master_status[] default '{}',
  sort public.name_sort default 'name',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  is_sewing_fault boolean,
  archived_at timestamptz
)
language sql stable security invoker set search_path = ''
as $$
  with sorted as (
    select
      reasons.*,
      case when sort = 'newest' then -extract(epoch from reasons.created_at) else 0 end as number_key,
      lower(reasons.name) as text_key
    from public.reject_reasons as reasons
    where reasons.brand_id = list_reject_reasons.brand_id
  )
  select sorted.id, sorted.name, sorted.is_sewing_fault, sorted.archived_at
  from sorted
  where sorted.name ilike private.search_pattern(list_reject_reasons.search)
    and private.has_status(sorted.archived_at, only_statuses)
    and (
      after_id is null
      or (sorted.number_key, sorted.text_key, sorted.id) > (
        select last_seen.number_key, last_seen.text_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100)
$$;

create view private.inspected_items with (security_invoker = true) as
  select
    items.id as sewing_card_item_id,
    items.brand_id,
    items.sewing_card_id,
    items.cutting_result_id,
    items.quantity,
    coalesce(sum(checked.quantity) filter (where checked.outcome = 'passed'), 0)::integer as passed,
    coalesce(sum(checked.quantity) filter (where checked.outcome = 'rejected'), 0)::integer as rejected,
    items.quantity
      - coalesce(sum(checked.quantity) filter (where checked.outcome in ('passed', 'rejected')), 0)::integer as remaining
  from public.sewing_card_items as items
  left join (
    public.inspection_items as checked
    join public.inspections on inspections.id = checked.inspection_id and inspections.voided_at is null
  ) on checked.sewing_card_item_id = items.id
  group by items.id;

create function private.is_inspected(sewing_card_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.inspections
    where inspections.sewing_card_id = is_inspected.sewing_card_id and inspections.voided_at is null
  )
$$;

create function private.keep_inspected_card() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if private.is_inspected(new.id) then
    raise exception 'This card was already inspected' using errcode = 'KJ013';
  end if;
  return new;
end
$$;

create trigger keep_inspected_card before update of worker_id, sewing_workshop_id, handed_in_on, voided_at
on public.sewing_cards
for each row when (
  (old.worker_id, old.sewing_workshop_id, old.handed_in_on, old.voided_at)
  is distinct from (new.worker_id, new.sewing_workshop_id, new.handed_in_on, new.voided_at)
)
execute function private.keep_inspected_card();

create function public.record_inspection(
  sewing_card_id uuid,
  inspected_on date,
  items jsonb,
  note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(record_inspection.sewing_card_id);
  added public.inspections;
  faults integer;
begin
  if card.handed_in_on is null then
    raise exception 'This card was not handed in yet' using errcode = 'KJ012';
  end if;
  if record_inspection.inspected_on is null
    or record_inspection.inspected_on < greatest(card.handed_in_on, (
      select max(earlier.inspected_on) from public.inspections as earlier
      where earlier.sewing_card_id = card.id and earlier.voided_at is null
    ))
    or record_inspection.inspected_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A card is inspected between the hand-in and today' using errcode = 'IN001';
  end if;
  if coalesce(jsonb_array_length(record_inspection.items), 0) = 0 then
    raise exception 'An inspection needs pieces' using errcode = 'IN002';
  end if;

  insert into public.inspections (brand_id, sewing_card_id, round, inspected_on, note)
  values (
    card.brand_id,
    card.id,
    (select count(*) + 1 from public.inspections as earlier
      where earlier.sewing_card_id = card.id and earlier.voided_at is null),
    record_inspection.inspected_on,
    private.clean_text(record_inspection.note)
  )
  returning * into added;

  if exists (
    select from jsonb_to_recordset(record_inspection.items) as entered (sewing_card_item_id uuid, quantity integer)
    left join private.inspected_items as checked
      on checked.sewing_card_item_id = entered.sewing_card_item_id and checked.sewing_card_id = card.id
    group by entered.sewing_card_item_id, checked.remaining
    having checked.remaining is null or sum(entered.quantity) > checked.remaining
  ) then
    raise exception 'More pieces than this card has left to inspect' using errcode = 'IN003';
  end if;

  insert into public.inspection_items (
    brand_id, inspection_id, sewing_card_item_id, outcome, reject_reason_id, quantity
  )
  select
    card.brand_id, added.id, entered.sewing_card_item_id, entered.outcome, entered.reject_reason_id, sum(entered.quantity)
  from jsonb_to_recordset(record_inspection.items) as entered (
    sewing_card_item_id uuid, outcome public.inspection_outcome, reject_reason_id uuid, quantity integer
  )
  group by entered.sewing_card_item_id, entered.outcome, entered.reject_reason_id;

  select sum(rejected.quantity)::integer into faults
  from public.inspection_items as rejected
  join public.reject_reasons as reasons on reasons.id = rejected.reject_reason_id
  where rejected.inspection_id = added.id and rejected.outcome = 'rejected' and reasons.is_sewing_fault;

  if faults > 0 and card.worker_id is not null then
    insert into public.deduction_proposals (brand_id, inspection_id, worker_id, quantity, amount)
    values (card.brand_id, added.id, card.worker_id, faults, faults * card.wage_rate);
  end if;
end
$$;

create function public.void_inspection(inspection_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  inspection public.inspections;
  given_reason text;
begin
  select * into inspection from public.inspections where inspections.id = void_inspection.inspection_id;
  perform private.lock_sewing_card(inspection.sewing_card_id);
  select * into inspection from public.inspections where inspections.id = void_inspection.inspection_id for update;

  if inspection.voided_at is not null then
    raise exception 'This inspection was already voided' using errcode = 'IN004';
  end if;
  if exists (
    select from public.inspections as later
    where later.sewing_card_id = inspection.sewing_card_id
      and later.round > inspection.round
      and later.voided_at is null
  ) then
    raise exception 'Void the latest inspection first' using errcode = 'IN005';
  end if;
  given_reason := private.require_reason(void_inspection.reason);

  update public.deduction_proposals as proposals set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where proposals.inspection_id = inspection.id;
  update public.inspections as current_inspection set
    voided_at = now(), voided_by = private.current_staff_id(), void_reason = given_reason
  where current_inspection.id = inspection.id;
end
$$;

create function public.decide_deduction(
  deduction_proposal_id uuid,
  decision public.deduction_decision,
  note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  proposal public.deduction_proposals;
begin
  select * into proposal from public.deduction_proposals
  where deduction_proposals.id = decide_deduction.deduction_proposal_id
  for update;

  if proposal.brand_id is null or proposal.brand_id not in (select private.owned_brand_ids()) then
    raise exception 'Only an owner decides on a deduction' using errcode = '42501';
  end if;
  if proposal.voided_at is not null then
    raise exception 'This inspection was already voided' using errcode = 'IN004';
  end if;

  update public.deduction_proposals as current_proposal set
    decision = decide_deduction.decision,
    decided_at = case when decide_deduction.decision <> 'pending' then now() end,
    decided_by = case when decide_deduction.decision <> 'pending' then private.current_staff_id() end,
    note = private.clean_text(decide_deduction.note)
  where current_proposal.id = proposal.id;
end
$$;

create function public.get_card_inspection(sewing_card_id uuid) returns table (
  items jsonb,
  rounds jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.require_brand(
    (select cards.brand_id from public.sewing_cards as cards where cards.id = get_card_inspection.sewing_card_id),
    '{sewing,finance}'
  );

  return query
  select
    (
      select jsonb_agg(
        jsonb_build_object(
          'id', checked.sewing_card_item_id,
          'name', concat_ws(' · ', colorways.code, colors.name),
          'quantity', checked.quantity,
          'passed', checked.passed,
          'rejected', checked.rejected,
          'remaining', checked.remaining
        )
        order by length(colorways.code), colorways.code, colors.name
      )
      from private.inspected_items as checked
      join public.cutting_results as results on results.id = checked.cutting_result_id
      join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
      join public.colors on colors.id = colorways.color_id
      where checked.sewing_card_id = get_card_inspection.sewing_card_id
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', inspections.id,
          'round', inspections.round,
          'inspected_on', inspections.inspected_on,
          'note', inspections.note,
          'created_by_name', private.staff_name(inspections.created_by),
          'lines', (
            select jsonb_agg(
              jsonb_build_object('outcome', summed.outcome, 'reason', summed.name, 'quantity', summed.quantity)
              order by summed.outcome, summed.name
            )
            from (
              select lines.outcome, reasons.name, sum(lines.quantity) as quantity
              from public.inspection_items as lines
              left join public.reject_reasons as reasons on reasons.id = lines.reject_reason_id
              where lines.inspection_id = inspections.id
              group by lines.outcome, reasons.name
            ) as summed
          ),
          'deduction', (
            select jsonb_build_object('amount', proposals.amount, 'decision', proposals.decision)
            from public.deduction_proposals as proposals
            where proposals.inspection_id = inspections.id
          )
        )
        order by inspections.round
      ), '[]')
      from public.inspections
      where inspections.sewing_card_id = get_card_inspection.sewing_card_id and inspections.voided_at is null
    );
end
$$;

create function public.list_cards_to_inspect(
  brand_id uuid,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  number text,
  model_code text,
  size_name text,
  maker_code text,
  maker_name text,
  handed_in_on date,
  remaining integer,
  is_in_repair boolean
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_cards_to_inspect.brand_id, '{sewing}');

  return query
  select
    cards.id,
    cards.number,
    cards.model_code,
    cards.size_name,
    cards.maker_code,
    cards.maker_name,
    cards.handed_in_on,
    checked.remaining,
    private.is_inspected(cards.id)
  from private.sewing_card_details as cards
  cross join lateral (
    select sum(items.remaining)::integer as remaining
    from private.inspected_items as items
    where items.sewing_card_id = cards.id
  ) as checked
  where cards.brand_id = list_cards_to_inspect.brand_id
    and cards.voided_at is null
    and cards.handed_in_on is not null
    and checked.remaining > 0
    and (
      after_id is null
      or (cards.handed_in_on, cards.handed_in_at, cards.number, cards.id) > (
        select last_seen.handed_in_on, last_seen.handed_in_at, last_seen.number, last_seen.id
        from public.sewing_cards as last_seen where last_seen.id = after_id
      )
    )
  order by cards.handed_in_on, cards.handed_in_at, cards.number, cards.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_deductions(
  brand_id uuid,
  only_decisions public.deduction_decision[] default '{}',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  sewing_card_id uuid,
  card_number text,
  model_code text,
  size_name text,
  worker_code text,
  worker_name text,
  reasons text,
  inspected_on date,
  quantity integer,
  amount bigint,
  decision public.deduction_decision,
  decided_by_name text,
  note text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_deductions.brand_id, '{sewing,finance}');

  return query
  select
    proposals.id,
    cards.id,
    cards.number,
    cards.model_code,
    cards.size_name,
    workers.code,
    workers.name,
    (
      select string_agg(distinct reasons.name, ', ')
      from public.inspection_items as lines
      join public.reject_reasons as reasons on reasons.id = lines.reject_reason_id
      where lines.inspection_id = inspections.id and lines.outcome = 'rejected' and reasons.is_sewing_fault
    ),
    inspections.inspected_on,
    proposals.quantity,
    proposals.amount,
    proposals.decision,
    private.staff_name(proposals.decided_by),
    proposals.note
  from public.deduction_proposals as proposals
  join public.inspections on inspections.id = proposals.inspection_id
  join private.sewing_card_details as cards on cards.id = inspections.sewing_card_id
  join public.workers on workers.id = proposals.worker_id
  where proposals.brand_id = list_deductions.brand_id
    and proposals.voided_at is null
    and (cardinality(only_decisions) = 0 or proposals.decision = any (only_decisions))
    and (
      after_id is null
      or (proposals.created_at, proposals.id) < (
        select last_seen.created_at, last_seen.id
        from public.deduction_proposals as last_seen where last_seen.id = after_id
      )
    )
  order by proposals.created_at desc, proposals.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create or replace function public.my_waiting_work(brand_id uuid) returns table (
  kind public.waiting_kind,
  amount integer
)
language sql stable set search_path = ''
as $$
  select 'staff_approval'::public.waiting_kind, count(*)::integer
  from public.staff
  where staff.status = 'pending'
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
  union all
  select 'stock_count'::public.waiting_kind, count(*)::integer
  from public.stock_counts as counts
  where counts.brand_id = my_waiting_work.brand_id
    and counts.finished_at is null
    and counts.voided_at is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
  having count(*) > 0
  union all
  select 'deduction'::public.waiting_kind, count(*)::integer
  from public.deduction_proposals as proposals
  where proposals.brand_id = my_waiting_work.brand_id
    and proposals.decision = 'pending'
    and proposals.voided_at is null
    and my_waiting_work.brand_id in (select private.owned_brand_ids())
  having count(*) > 0
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.save_reject_reason(uuid, uuid, text, boolean, uuid, uuid),
  public.set_reject_reason_archived(uuid, boolean),
  public.list_reject_reasons(uuid, text, public.master_status[], public.name_sort, uuid, integer),
  public.record_inspection(uuid, date, jsonb, text),
  public.void_inspection(uuid, text),
  public.decide_deduction(uuid, public.deduction_decision, text),
  public.get_card_inspection(uuid),
  public.list_cards_to_inspect(uuid, uuid, integer),
  public.list_deductions(uuid, public.deduction_decision[], uuid, integer)
to authenticated;
