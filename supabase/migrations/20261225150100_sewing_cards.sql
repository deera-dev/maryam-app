create type public.sewing_card_status as enum ('at_sewer', 'incomplete', 'handed_in', 'voided');
create type public.sewing_card_sort as enum ('newest', 'oldest', 'model', 'last_handed_in');

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, 'sewing_card', 'KJ' from public.brands
where not exists (
  select from public.document_prefixes as taken
  where taken.brand_id = brands.id and taken.prefix = 'KJ'
);

alter table public.cutting_results add constraint cutting_results_id_brand_id_key unique (id, brand_id);

create table public.product_model_wages (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  product_model_id uuid not null unique,
  level public.wage_level not null,
  own_wage bigint check (own_wage between 1 and 10000000),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id)
);

create index product_model_wages_brand_id_idx on public.product_model_wages (brand_id);
create index product_model_wages_created_by_idx on public.product_model_wages (created_by);

create table public.sewing_cards (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  number text not null,
  product_model_id uuid not null,
  size_id uuid not null,
  taken_on date not null,
  worker_id uuid,
  sewing_workshop_id uuid,
  wage_rate bigint not null check (wage_rate > 0),
  handed_in_on date check (handed_in_on >= taken_on),
  handed_in_at timestamptz,
  handed_in_by uuid references public.staff (id),
  is_incomplete boolean not null default false,
  incomplete_note text check (length(incomplete_note) <= 500),
  completed_on date check (completed_on >= handed_in_on),
  print_count integer not null default 0 check (print_count >= 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  voided_at timestamptz,
  voided_by uuid references public.staff (id),
  void_reason text,
  unique (id, brand_id),
  unique (brand_id, number),
  foreign key (product_model_id, brand_id) references public.product_models (id, brand_id),
  foreign key (size_id, brand_id) references public.sizes (id, brand_id),
  foreign key (worker_id, brand_id) references public.workers (id, brand_id),
  foreign key (sewing_workshop_id, brand_id) references public.sewing_workshops (id, brand_id),
  check (num_nonnulls(worker_id, sewing_workshop_id) <= 1),
  check (handed_in_on is null or num_nonnulls(worker_id, sewing_workshop_id) = 1),
  check (num_nonnulls(handed_in_on, handed_in_at) in (0, 2)),
  check (handed_in_on is not null or not is_incomplete),
  check (is_incomplete or completed_on is null),
  check (num_nonnulls(voided_at, void_reason) in (0, 2))
);

create index sewing_cards_brand_id_taken_on_idx on public.sewing_cards (brand_id, taken_on desc);
create index sewing_cards_brand_id_handed_in_on_idx on public.sewing_cards (brand_id, handed_in_on);
create index sewing_cards_product_model_id_idx on public.sewing_cards (product_model_id, brand_id);
create index sewing_cards_size_id_idx on public.sewing_cards (size_id, brand_id);
create index sewing_cards_worker_id_idx on public.sewing_cards (worker_id, brand_id);
create index sewing_cards_sewing_workshop_id_idx on public.sewing_cards (sewing_workshop_id, brand_id);
create index sewing_cards_handed_in_by_idx on public.sewing_cards (handed_in_by);
create index sewing_cards_created_by_idx on public.sewing_cards (created_by);
create index sewing_cards_voided_by_idx on public.sewing_cards (voided_by);

create table public.sewing_card_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  sewing_card_id uuid not null,
  cutting_result_id uuid not null,
  quantity integer not null check (quantity > 0),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  unique (sewing_card_id, cutting_result_id),
  foreign key (sewing_card_id, brand_id) references public.sewing_cards (id, brand_id),
  foreign key (cutting_result_id, brand_id) references public.cutting_results (id, brand_id)
);

create index sewing_card_items_brand_id_idx on public.sewing_card_items (brand_id);
create index sewing_card_items_sewing_card_id_idx on public.sewing_card_items (sewing_card_id, brand_id);
create index sewing_card_items_cutting_result_id_idx on public.sewing_card_items (cutting_result_id, brand_id);
create index sewing_card_items_created_by_idx on public.sewing_card_items (created_by);

alter table public.product_model_wages enable row level security;
alter table public.sewing_cards enable row level security;
alter table public.sewing_card_items enable row level security;

grant select on public.product_model_wages, public.sewing_cards, public.sewing_card_items to authenticated;

create policy "sewing staff read model wages of their brands" on public.product_model_wages for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "sewing staff read sewing cards of their brands" on public.sewing_cards for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));
create policy "sewing staff read sewing card items of their brands" on public.sewing_card_items for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{sewing,finance}')));

create trigger write_audit_log after insert or update or delete on public.product_model_wages
for each row execute function private.write_audit_log('product_model_id');
create trigger write_audit_log after insert or update or delete on public.sewing_cards
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.sewing_card_items
for each row execute function private.write_audit_log('sewing_card_id');

insert into private.secret_columns (table_name, column_name, permission) values
  ('product_model_wages', 'own_wage', 'view_salary'),
  ('sewing_cards', 'wage_rate', 'view_salary');

insert into private.draft_forms (form_name, roles) values ('sewing_cards', '{sewing}'), ('model_wage', '{}');

create view private.sewing_card_details with (security_invoker = true) as
  select
    cards.*,
    items.quantity,
    models.code as model_code,
    sizes.name as size_name,
    coalesce(workers.code, workshops.code) as maker_code,
    coalesce(workers.name, workshops.name) as maker_name,
    (case
      when cards.voided_at is not null then 'voided'
      when cards.handed_in_on is null then 'at_sewer'
      when cards.is_incomplete and cards.completed_on is null then 'incomplete'
      else 'handed_in'
    end)::public.sewing_card_status as status
  from public.sewing_cards as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.sizes on sizes.id = cards.size_id
  left join public.workers on workers.id = cards.worker_id
  left join public.sewing_workshops as workshops on workshops.id = cards.sewing_workshop_id
  left join lateral (
    select sum(card_items.quantity)::integer as quantity
    from public.sewing_card_items as card_items
    where card_items.sewing_card_id = cards.id
  ) as items on true;

create view private.uncarded_results with (security_invoker = true) as
  select
    results.id as cutting_result_id,
    results.brand_id,
    results.product_model_id,
    results.size_id,
    results.fabric_colorway_id,
    results.quantity,
    results.quantity - coalesce((
      select sum(items.quantity)
      from public.sewing_card_items as items
      join public.sewing_cards as cards on cards.id = items.sewing_card_id
      where items.cutting_result_id = results.id and cards.voided_at is null
    ), 0)::integer as remaining
  from public.cutting_results as results;

create function private.keep_carded_cut() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.sewing_cards as cards
    where cards.product_model_id = new.id and cards.voided_at is null
  ) then
    raise exception 'This cut already has sewing cards' using errcode = 'SC001';
  end if;
  return new;
end
$$;

create trigger keep_carded_cut before update of voided_at on public.product_models
for each row when (old.voided_at is null and new.voided_at is not null)
execute function private.keep_carded_cut();

create function private.sewing_wage_on(
  product_model_id uuid,
  sewing_workshop_id uuid,
  taken_on date
) returns bigint
language sql stable set search_path = ''
as $$
  select coalesce(
    case when sewing_wage_on.sewing_workshop_id is null then wages.own_wage end,
    private.wage_rate_on(wages.brand_id, sewing_wage_on.sewing_workshop_id, wages.level, sewing_wage_on.taken_on)
  )
  from public.product_model_wages as wages
  where wages.product_model_id = sewing_wage_on.product_model_id
$$;

create function private.require_sewing_wage(
  product_model_id uuid,
  sewing_workshop_id uuid,
  taken_on date
) returns bigint
language plpgsql stable set search_path = ''
as $$
declare
  rate bigint := private.sewing_wage_on(
    require_sewing_wage.product_model_id, require_sewing_wage.sewing_workshop_id, require_sewing_wage.taken_on
  );
begin
  if rate is null then
    raise exception 'This level has no wage rate yet' using errcode = 'SC002';
  end if;
  return rate;
end
$$;

create function private.refresh_card_wages(brand_id uuid, product_model_id uuid default null) returns void
language sql set search_path = ''
as $$
  update public.sewing_cards as cards
  set wage_rate = private.sewing_wage_on(cards.product_model_id, cards.sewing_workshop_id, cards.taken_on)
  where cards.brand_id = refresh_card_wages.brand_id
    and (refresh_card_wages.product_model_id is null or cards.product_model_id = refresh_card_wages.product_model_id)
    and cards.voided_at is null
    and cards.wage_rate <> private.sewing_wage_on(cards.product_model_id, cards.sewing_workshop_id, cards.taken_on)
$$;

create function private.follow_wage_rate() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.refresh_card_wages(coalesce(new.brand_id, old.brand_id));
  return null;
end
$$;

create trigger follow_wage_rate after insert or update or delete on public.wage_rates
for each row execute function private.follow_wage_rate();

create function private.require_sewer(brand_id uuid, worker_id uuid, sewing_workshop_id uuid) returns void
language plpgsql set search_path = ''
as $$
begin
  if require_sewer.worker_id is not null and not exists (
    select from public.workers
    where workers.id = require_sewer.worker_id
      and workers.brand_id = require_sewer.brand_id
      and workers.does_sewing
      and workers.archived_at is null
  ) or require_sewer.sewing_workshop_id is not null and not exists (
    select from public.sewing_workshops as workshops
    where workshops.id = require_sewer.sewing_workshop_id
      and workshops.brand_id = require_sewer.brand_id
      and workshops.archived_at is null
  ) then
    raise exception 'This person cannot take sewing' using errcode = 'SC003';
  end if;
end
$$;

create function private.split_card_colors(
  product_model_id uuid,
  size_id uuid,
  fabric_colorway_id uuid,
  quantity integer
) returns table (
  cutting_result_id uuid,
  share integer
)
language sql stable set search_path = ''
as $$
  with available as (
    select
      results.cutting_result_id,
      results.remaining,
      split_card_colors.quantity::numeric * results.remaining / sum(results.remaining) over () as fair_share
    from private.uncarded_results as results
    where results.product_model_id = split_card_colors.product_model_id
      and results.size_id = split_card_colors.size_id
      and results.remaining > 0
      and (split_card_colors.fabric_colorway_id is null
        or results.fabric_colorway_id = split_card_colors.fabric_colorway_id)
  ), ranked as (
    select
      available.*,
      row_number() over (
        order by available.fair_share - floor(available.fair_share) desc, available.remaining desc, available.cutting_result_id
      ) as place,
      split_card_colors.quantity - sum(floor(available.fair_share)) over () as left_over
    from available
  ), shared as (
    select
      ranked.cutting_result_id,
      floor(ranked.fair_share)::integer + case when ranked.place <= ranked.left_over then 1 else 0 end as share
    from ranked
  )
  select shared.cutting_result_id, shared.share from shared where shared.share > 0
$$;

create function public.issue_sewing_cards(
  product_model_id uuid,
  taken_on date,
  wage_level public.wage_level,
  cards jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns table (
  id uuid,
  number text
)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
  entered record;
  new_card public.sewing_cards;
begin
  select * into model from public.product_models as models
  where models.id = issue_sewing_cards.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{sewing}');

  if model.voided_at is not null then
    raise exception 'This cut was already voided' using errcode = 'CT005';
  end if;
  if issue_sewing_cards.taken_on > (now() at time zone 'Asia/Jakarta')::date
    or issue_sewing_cards.taken_on < model.cut_on then
    raise exception 'Sewing starts between the cut and today' using errcode = 'SC004';
  end if;
  if coalesce(jsonb_array_length(issue_sewing_cards.cards), 0) not between 1 and 200 then
    raise exception 'Between 1 and 200 cards can be made at once' using errcode = 'SC005';
  end if;

  insert into public.product_model_wages (brand_id, product_model_id, level)
  values (model.brand_id, model.id, issue_sewing_cards.wage_level)
  on conflict do nothing;

  for entered in
    select entry.*
    from jsonb_array_elements(issue_sewing_cards.cards) with ordinality as item (value, place)
    cross join jsonb_to_record(item.value) as entry (
      size_id uuid, fabric_colorway_id uuid, quantity integer, worker_id uuid, sewing_workshop_id uuid
    )
    order by item.place
  loop
    perform private.require_sewer(model.brand_id, entered.worker_id, entered.sewing_workshop_id);
    if coalesce(entered.quantity, 0) < 1 or entered.quantity > coalesce((
      select sum(results.remaining) from private.uncarded_results as results
      where results.product_model_id = model.id
        and results.size_id = entered.size_id
        and (entered.fabric_colorway_id is null or results.fabric_colorway_id = entered.fabric_colorway_id)
    ), 0) then
      raise exception 'There are not enough cut pieces left' using errcode = 'SC006';
    end if;

    insert into public.sewing_cards (
      brand_id, number, product_model_id, size_id, taken_on, worker_id, sewing_workshop_id, wage_rate
    )
    values (
      model.brand_id,
      private.next_document_number(model.brand_id, 'sewing_card'),
      model.id,
      entered.size_id,
      issue_sewing_cards.taken_on,
      entered.worker_id,
      entered.sewing_workshop_id,
      private.require_sewing_wage(model.id, entered.sewing_workshop_id, issue_sewing_cards.taken_on)
    )
    returning * into new_card;

    insert into public.sewing_card_items (brand_id, sewing_card_id, cutting_result_id, quantity)
    select model.brand_id, new_card.id, split.cutting_result_id, split.share
    from private.split_card_colors(model.id, entered.size_id, entered.fabric_colorway_id, entered.quantity) as split;

    id := new_card.id;
    number := new_card.number;
    return next;
  end loop;

  perform private.finish_draft(issue_sewing_cards.draft_id, issue_sewing_cards.editing_key);
end
$$;

create function private.lock_sewing_card(sewing_card_id uuid) returns public.sewing_cards
language plpgsql set search_path = ''
as $$
declare
  card public.sewing_cards;
begin
  select * into card from public.sewing_cards
  where sewing_cards.id = lock_sewing_card.sewing_card_id
  for update;
  perform private.require_brand(card.brand_id, '{sewing}');
  if card.voided_at is not null then
    raise exception 'This card was already voided' using errcode = 'SC007';
  end if;
  return card;
end
$$;

create function private.require_reason(reason text) returns text
language plpgsql set search_path = ''
as $$
declare
  given_reason text := left(private.clean_text(require_reason.reason), 500);
begin
  if given_reason is null then
    raise exception 'Voiding needs a reason' using errcode = 'PC003';
  end if;
  perform set_config('app.reason', given_reason, true);
  return given_reason;
end
$$;

create function public.set_sewing_card_maker(
  sewing_card_id uuid,
  worker_id uuid,
  sewing_workshop_id uuid
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(set_sewing_card_maker.sewing_card_id);
begin
  if card.handed_in_on is not null
    and num_nonnulls(set_sewing_card_maker.worker_id, set_sewing_card_maker.sewing_workshop_id) = 0 then
    raise exception 'A card that came back needs its sewer' using errcode = 'SC008';
  end if;
  perform private.require_sewer(
    card.brand_id, set_sewing_card_maker.worker_id, set_sewing_card_maker.sewing_workshop_id
  );

  update public.sewing_cards as current_card set
    worker_id = set_sewing_card_maker.worker_id,
    sewing_workshop_id = set_sewing_card_maker.sewing_workshop_id,
    wage_rate = private.require_sewing_wage(card.product_model_id, set_sewing_card_maker.sewing_workshop_id, card.taken_on)
  where current_card.id = card.id;
end
$$;

create function public.hand_in_sewing_card(
  sewing_card_id uuid,
  worker_id uuid,
  sewing_workshop_id uuid,
  handed_in_on date,
  is_incomplete boolean default false,
  incomplete_note text default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(hand_in_sewing_card.sewing_card_id);
begin
  if card.handed_in_on is not null then
    raise exception 'This card was already handed in' using errcode = 'SC009';
  end if;
  if num_nonnulls(hand_in_sewing_card.worker_id, hand_in_sewing_card.sewing_workshop_id) <> 1 then
    raise exception 'A card that came back needs its sewer' using errcode = 'SC008';
  end if;
  if hand_in_sewing_card.handed_in_on is null
    or hand_in_sewing_card.handed_in_on < card.taken_on
    or hand_in_sewing_card.handed_in_on > (now() at time zone 'Asia/Jakarta')::date then
    raise exception 'A card comes back between the day it was taken and today' using errcode = 'SC010';
  end if;
  if card.worker_id is distinct from hand_in_sewing_card.worker_id
    or card.sewing_workshop_id is distinct from hand_in_sewing_card.sewing_workshop_id then
    perform private.require_sewer(
      card.brand_id, hand_in_sewing_card.worker_id, hand_in_sewing_card.sewing_workshop_id
    );
  end if;

  update public.sewing_cards as current_card set
    worker_id = hand_in_sewing_card.worker_id,
    sewing_workshop_id = hand_in_sewing_card.sewing_workshop_id,
    wage_rate = private.require_sewing_wage(card.product_model_id, hand_in_sewing_card.sewing_workshop_id, card.taken_on),
    handed_in_on = hand_in_sewing_card.handed_in_on,
    handed_in_at = now(),
    handed_in_by = private.current_staff_id(),
    is_incomplete = coalesce(hand_in_sewing_card.is_incomplete, false),
    incomplete_note = case
      when hand_in_sewing_card.is_incomplete then private.clean_text(hand_in_sewing_card.incomplete_note)
    end
  where current_card.id = card.id;
end
$$;

create function public.complete_sewing_card(sewing_card_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(complete_sewing_card.sewing_card_id);
begin
  if not card.is_incomplete or card.completed_on is not null then
    raise exception 'This card has nothing left to come back' using errcode = 'SC011';
  end if;
  update public.sewing_cards as current_card
  set completed_on = (now() at time zone 'Asia/Jakarta')::date
  where current_card.id = card.id;
end
$$;

create function public.undo_sewing_card_hand_in(sewing_card_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(undo_sewing_card_hand_in.sewing_card_id);
begin
  if card.handed_in_on is null then
    raise exception 'This card was not handed in yet' using errcode = 'SC012';
  end if;
  perform private.require_reason(undo_sewing_card_hand_in.reason);
  update public.sewing_cards as current_card set
    handed_in_on = null,
    handed_in_at = null,
    handed_in_by = null,
    is_incomplete = false,
    incomplete_note = null,
    completed_on = null
  where current_card.id = card.id;
end
$$;

create function public.void_sewing_card(sewing_card_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  card public.sewing_cards := private.lock_sewing_card(void_sewing_card.sewing_card_id);
  given_reason text;
begin
  if card.handed_in_on is not null then
    raise exception 'Undo the hand-in before voiding the card' using errcode = 'SC009';
  end if;
  given_reason := private.require_reason(void_sewing_card.reason);
  update public.sewing_cards as current_card set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_card.id = card.id;
end
$$;

create function public.record_sewing_card_prints(sewing_card_ids uuid[]) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.sewing_cards as cards
    where cards.id = any (record_sewing_card_prints.sewing_card_ids)
      and cards.brand_id not in (select private.brand_ids_with_role('{sewing}'))
  ) then
    raise exception 'Not allowed to print these cards' using errcode = '42501';
  end if;
  update public.sewing_cards as cards set print_count = cards.print_count + 1
  where cards.id = any (record_sewing_card_prints.sewing_card_ids);
end
$$;

create function public.save_model_wage(
  product_model_id uuid,
  level public.wage_level,
  own_wage bigint,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  model public.product_models;
begin
  select * into model from public.product_models as models
  where models.id = save_model_wage.product_model_id
  for update;
  perform private.require_brand(model.brand_id, '{}');

  insert into public.product_model_wages as wages (brand_id, product_model_id, level, own_wage)
  values (model.brand_id, model.id, save_model_wage.level, save_model_wage.own_wage)
  on conflict on constraint product_model_wages_product_model_id_key do update
  set level = excluded.level, own_wage = excluded.own_wage;

  perform private.refresh_card_wages(model.brand_id, model.id);
  perform private.finish_draft(save_model_wage.draft_id, save_model_wage.editing_key);
end
$$;

create function private.sewing_card_colors(sewing_card_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'id', colorways.id,
      'name', concat_ws(' · ', colorways.code, colors.name),
      'quantity', items.quantity
    )
    order by length(colorways.code), colorways.code, colors.name
  ), '[]')
  from public.sewing_card_items as items
  join public.cutting_results as results on results.id = items.cutting_result_id
  join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
  join public.colors on colors.id = colorways.color_id
  where items.sewing_card_id = sewing_card_colors.sewing_card_id
$$;

create function public.get_sewing_card(sewing_card_id uuid) returns table (
  id uuid,
  number text,
  product_model_id uuid,
  model_code text,
  cutter_name text,
  size_name text,
  quantity integer,
  colors jsonb,
  wage_level public.wage_level,
  wage_rate bigint,
  taken_on date,
  worker_id uuid,
  sewing_workshop_id uuid,
  maker_code text,
  maker_name text,
  status public.sewing_card_status,
  handed_in_on date,
  handed_in_at timestamptz,
  handed_in_by_name text,
  incomplete_note text,
  completed_on date,
  print_count integer,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(
    (select cards.brand_id from public.sewing_cards as cards where cards.id = get_sewing_card.sewing_card_id),
    '{sewing,finance}'
  );

  return query
  select
    cards.id,
    cards.number,
    cards.product_model_id,
    cards.model_code,
    cutters.name,
    cards.size_name,
    cards.quantity,
    private.sewing_card_colors(cards.id),
    wages.level,
    cards.wage_rate,
    cards.taken_on,
    cards.worker_id,
    cards.sewing_workshop_id,
    cards.maker_code,
    cards.maker_name,
    cards.status,
    cards.handed_in_on,
    cards.handed_in_at,
    private.staff_name(cards.handed_in_by),
    cards.incomplete_note,
    cards.completed_on,
    cards.print_count,
    cards.created_at,
    private.staff_name(cards.created_by),
    cards.voided_at,
    private.staff_name(cards.voided_by),
    cards.void_reason
  from private.sewing_card_details as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.cutters on cutters.id = models.cutter_id
  left join public.product_model_wages as wages on wages.product_model_id = cards.product_model_id
  where cards.id = get_sewing_card.sewing_card_id;
end
$$;

create function public.list_sewing_cards_to_print(
  only_product_model_id uuid default null,
  only_sewing_card_id uuid default null,
  only_unprinted boolean default false
) returns table (
  id uuid,
  number text,
  model_code text,
  period_label text,
  cutter_name text,
  size_name text,
  quantity integer,
  colors jsonb,
  wage_level public.wage_level,
  taken_on date,
  maker_code text,
  maker_name text,
  print_count integer
)
language sql stable security definer set search_path = ''
as $$
  select
    cards.id,
    cards.number,
    cards.model_code,
    right(periods.name, 2),
    cutters.name,
    cards.size_name,
    cards.quantity,
    private.sewing_card_colors(cards.id),
    wages.level,
    cards.taken_on,
    cards.maker_code,
    cards.maker_name,
    cards.print_count
  from private.sewing_card_details as cards
  join public.product_models as models on models.id = cards.product_model_id
  join public.fiscal_periods as periods on periods.id = models.fiscal_period_id
  join public.cutters on cutters.id = models.cutter_id
  left join public.product_model_wages as wages on wages.product_model_id = cards.product_model_id
  where (
      cards.id = list_sewing_cards_to_print.only_sewing_card_id
      or cards.product_model_id = list_sewing_cards_to_print.only_product_model_id and cards.handed_in_on is null
    )
    and (not list_sewing_cards_to_print.only_unprinted or cards.print_count = 0)
    and cards.voided_at is null
    and cards.brand_id in (select private.brand_ids_with_role('{sewing,finance}'))
  order by length(cards.number), cards.number
  limit 200
$$;

create function public.list_sewing_cards(
  brand_id uuid,
  search text default '',
  only_product_model_id uuid default null,
  only_worker_ids uuid[] default '{}',
  only_workshop_ids uuid[] default '{}',
  only_size_ids uuid[] default '{}',
  only_statuses public.sewing_card_status[] default '{}',
  taken_from date default null,
  taken_until date default null,
  handed_in_from date default null,
  handed_in_until date default null,
  sort public.sewing_card_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  number text,
  model_code text,
  size_name text,
  quantity integer,
  taken_on date,
  maker_code text,
  maker_name text,
  status public.sewing_card_status,
  handed_in_on date,
  days_out integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_sewing_cards.search);
begin
  perform private.require_brand(list_sewing_cards.brand_id, '{sewing,finance}');

  return query
  with sorted as (
    select
      cards.*,
      case when sort = 'model' then cards.model_code else '' end as text_key,
      case sort
        when 'last_handed_in' then -extract(epoch from coalesce(cards.handed_in_at, '-infinity'))
        when 'oldest' then extract(epoch from cards.taken_on)
        else -extract(epoch from cards.taken_on)
      end as number_key,
      case when sort = 'newest' then -1 else 1 end * extract(epoch from cards.created_at) as time_key,
      case when sort = 'newest' then -1 else 1 end * split_part(cards.number, '-', 3)::integer as place_key
    from private.sewing_card_details as cards
    where cards.brand_id = list_sewing_cards.brand_id
  )
  select
    sorted.id,
    sorted.number,
    sorted.model_code,
    sorted.size_name,
    sorted.quantity,
    sorted.taken_on,
    sorted.maker_code,
    sorted.maker_name,
    sorted.status,
    sorted.handed_in_on,
    case when sorted.status = 'at_sewer' then (now() at time zone 'Asia/Jakarta')::date - sorted.taken_on end
  from sorted
  where (
      sorted.number ilike pattern
      or sorted.model_code ilike pattern
      or sorted.maker_code ilike pattern
      or sorted.maker_name ilike pattern
    )
    and (only_product_model_id is null or sorted.product_model_id = only_product_model_id)
    and (
      cardinality(only_worker_ids) + cardinality(only_workshop_ids) = 0
      or sorted.worker_id = any (only_worker_ids)
      or sorted.sewing_workshop_id = any (only_workshop_ids)
    )
    and (cardinality(only_size_ids) = 0 or sorted.size_id = any (only_size_ids))
    and case
      when cardinality(only_statuses) = 0 then sorted.status <> 'voided'
      else sorted.status = any (only_statuses)
    end
    and (taken_from is null or sorted.taken_on >= taken_from)
    and (taken_until is null or sorted.taken_on <= taken_until)
    and (handed_in_from is null or sorted.handed_in_on >= handed_in_from)
    and (handed_in_until is null or sorted.handed_in_on <= handed_in_until)
    and (
      after_id is null
      or (sorted.text_key, sorted.number_key, sorted.time_key, sorted.place_key, sorted.id) > (
        select last_seen.text_key, last_seen.number_key, last_seen.time_key, last_seen.place_key, last_seen.id
        from sorted as last_seen where last_seen.id = after_id
      )
    )
  order by sorted.text_key, sorted.number_key, sorted.time_key, sorted.place_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.list_models_to_sew(
  brand_id uuid,
  search text default '',
  only_uncarded boolean default false,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  cut_on date,
  pieces integer,
  uncarded integer,
  at_sewers integer,
  handed_in integer
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_models_to_sew.brand_id, '{sewing,finance}');

  return query
  select
    models.id,
    models.code,
    models.cut_on,
    cut.pieces,
    cut.uncarded,
    coalesce(carded.at_sewers, 0),
    coalesce(carded.handed_in, 0)
  from public.product_models as models
  cross join lateral (
    select sum(results.quantity)::integer as pieces, sum(results.remaining)::integer as uncarded
    from private.uncarded_results as results
    where results.product_model_id = models.id
  ) as cut
  cross join lateral (
    select
      sum(cards.quantity) filter (where cards.handed_in_on is null)::integer as at_sewers,
      sum(cards.quantity) filter (where cards.handed_in_on is not null)::integer as handed_in
    from private.sewing_card_details as cards
    where cards.product_model_id = models.id and cards.voided_at is null
  ) as carded
  where models.brand_id = list_models_to_sew.brand_id
    and models.voided_at is null
    and models.archived_at is null
    and models.code ilike private.search_pattern(list_models_to_sew.search)
    and (not only_uncarded or cut.uncarded > 0)
    and (
      after_id is null
      or (models.cut_on, models.created_at, models.id) < (
        select last_seen.cut_on, last_seen.created_at, last_seen.id
        from public.product_models as last_seen where last_seen.id = after_id
      )
    )
  order by models.cut_on desc, models.created_at desc, models.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.get_model_to_sew(product_model_id uuid) returns table (
  id uuid,
  code text,
  cut_on date,
  wage_level public.wage_level,
  own_wage bigint,
  pieces integer,
  at_sewers integer,
  handed_in integer,
  sizes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  model public.product_models;
begin
  select * into model from public.product_models as models where models.id = get_model_to_sew.product_model_id;
  perform private.require_brand(model.brand_id, '{sewing,finance}');

  return query
  select
    model.id,
    model.code,
    model.cut_on,
    wages.level,
    wages.own_wage,
    (select sum(results.quantity)::integer from public.cutting_results as results where results.product_model_id = model.id),
    coalesce(carded.at_sewers, 0),
    coalesce(carded.handed_in, 0),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', cut.size_id, 'name', cut.name, 'quantity', cut.quantity, 'remaining', cut.remaining, 'colors', cut.colors
        )
        order by cut.sort_order, cut.name
      ), '[]')
      from (
        select
          results.size_id,
          sizes.name,
          sizes.sort_order,
          sum(results.quantity) as quantity,
          sum(results.remaining) as remaining,
          jsonb_agg(
            jsonb_build_object(
              'id', colorways.id,
              'name', concat_ws(' · ', colorways.code, colors.name),
              'quantity', results.quantity,
              'remaining', results.remaining
            )
            order by length(colorways.code), colorways.code, colors.name
          ) as colors
        from private.uncarded_results as results
        join public.sizes on sizes.id = results.size_id
        join public.fabric_colorways as colorways on colorways.id = results.fabric_colorway_id
        join public.colors on colors.id = colorways.color_id
        where results.product_model_id = model.id
        group by results.size_id, sizes.name, sizes.sort_order
      ) as cut
    )
  from (values (1)) as one
  left join public.product_model_wages as wages on wages.product_model_id = model.id
  cross join lateral (
    select
      sum(cards.quantity) filter (where cards.handed_in_on is null)::integer as at_sewers,
      sum(cards.quantity) filter (where cards.handed_in_on is not null)::integer as handed_in
    from private.sewing_card_details as cards
    where cards.product_model_id = model.id and cards.voided_at is null
  ) as carded
  where model.voided_at is null;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.issue_sewing_cards(uuid, date, public.wage_level, jsonb, uuid, uuid),
  public.set_sewing_card_maker(uuid, uuid, uuid),
  public.hand_in_sewing_card(uuid, uuid, uuid, date, boolean, text),
  public.complete_sewing_card(uuid),
  public.undo_sewing_card_hand_in(uuid, text),
  public.void_sewing_card(uuid, text),
  public.record_sewing_card_prints(uuid[]),
  public.save_model_wage(uuid, public.wage_level, bigint, uuid, uuid),
  public.get_sewing_card(uuid),
  public.list_sewing_cards_to_print(uuid, uuid, boolean),
  public.list_sewing_cards(
    uuid, text, uuid, uuid[], uuid[], uuid[], public.sewing_card_status[], date, date, date, date,
    public.sewing_card_sort, uuid, integer
  ),
  public.list_models_to_sew(uuid, text, boolean, uuid, integer),
  public.get_model_to_sew(uuid)
to authenticated;
