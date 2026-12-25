create type public.difference_settlement as enum ('back_at_sender', 'accepted');

create table public.delivery_notes (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  from_location_id uuid not null,
  to_location_id uuid not null,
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
  foreign key (from_location_id, brand_id) references public.locations (id, brand_id),
  foreign key (to_location_id, brand_id) references public.locations (id, brand_id),
  check (from_location_id <> to_location_id),
  check (num_nonnulls(voided_at, void_reason) in (0, 2)),
  check (received_at is null or voided_at is null)
);

create index delivery_notes_brand_id_created_at_idx on public.delivery_notes (brand_id, created_at desc);
create index delivery_notes_from_location_id_idx on public.delivery_notes (from_location_id, brand_id);
create index delivery_notes_to_location_id_idx on public.delivery_notes (to_location_id, brand_id);
create index delivery_notes_created_by_idx on public.delivery_notes (created_by);
create index delivery_notes_received_by_idx on public.delivery_notes (received_by);
create index delivery_notes_voided_by_idx on public.delivery_notes (voided_by);

create table public.delivery_note_items (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  delivery_note_id uuid not null,
  product_item_id uuid not null,
  sent_quantity integer not null check (sent_quantity > 0),
  received_quantity integer check (received_quantity >= 0),
  reason public.stock_difference_reason,
  reason_note text check (length(reason_note) <= 200),
  settlement public.difference_settlement,
  settled_at timestamptz,
  settled_by uuid references public.staff (id),
  unique (delivery_note_id, product_item_id),
  foreign key (delivery_note_id, brand_id) references public.delivery_notes (id, brand_id),
  foreign key (product_item_id, brand_id) references public.product_items (id, brand_id),
  check (num_nonnulls(settlement, settled_at) in (0, 2))
);

create index delivery_note_items_brand_id_idx on public.delivery_note_items (brand_id);
create index delivery_note_items_delivery_note_id_idx on public.delivery_note_items (delivery_note_id, brand_id);
create index delivery_note_items_product_item_id_idx on public.delivery_note_items (product_item_id, brand_id);
create index delivery_note_items_settled_by_idx on public.delivery_note_items (settled_by);
create index delivery_note_items_open_difference_idx on public.delivery_note_items (brand_id)
where received_quantity <> sent_quantity and settlement is null;

alter table public.delivery_notes enable row level security;
alter table public.delivery_note_items enable row level security;
grant select on public.delivery_notes, public.delivery_note_items to authenticated;

create policy "stock staff read delivery notes of their brands" on public.delivery_notes
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));
create policy "stock staff read delivered items of their brands" on public.delivery_note_items
for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,cashier,finishing,finance}')));

create trigger write_audit_log after insert or update or delete on public.delivery_notes
for each row execute function private.write_audit_log();
create trigger write_audit_log after insert or update or delete on public.delivery_note_items
for each row execute function private.write_audit_log('delivery_note_id');

insert into private.draft_forms (form_name, roles) values
  ('delivery_note', '{distribution,cashier}'),
  ('receive_delivery', '{distribution,cashier}');

create or replace function private.keep_stocked_location() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from private.stock_balances as balances
    where balances.location_id = new.id and balances.quantity <> 0
  ) or exists (
    select from public.delivery_notes as notes
    where new.id in (notes.from_location_id, notes.to_location_id)
      and notes.received_at is null
      and notes.voided_at is null
  ) then
    raise exception 'This location still holds stock' using errcode = 'ST006';
  end if;
  return new;
end
$$;

create function private.awaits_deliveries(brand_id uuid, location_id uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select from public.staff_brand_roles as roles
    join public.locations on locations.id = awaits_deliveries.location_id and locations.brand_id = roles.brand_id
    where roles.staff_id = (select private.current_staff_id())
      and roles.brand_id = awaits_deliveries.brand_id
      and case locations.kind
        when 'finished_goods_warehouse' then roles.role = 'distribution'
        when 'store' then roles.role = 'cashier' and exists (
          select from public.staff_locations as places
          where places.staff_id = roles.staff_id and places.location_id = locations.id
        )
        else false
      end
  )
$$;

create function private.receives_at(brand_id uuid, location_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select receives_at.brand_id in (select private.managed_brand_ids())
    or private.awaits_deliveries(receives_at.brand_id, receives_at.location_id)
$$;

create function private.lock_delivery_in_transit(delivery_note_id uuid) returns public.delivery_notes
language plpgsql set search_path = ''
as $$
declare
  delivery public.delivery_notes;
begin
  select * into delivery from public.delivery_notes
  where delivery_notes.id = lock_delivery_in_transit.delivery_note_id
  for no key update;

  perform private.require_brand(delivery.brand_id, '{distribution,cashier}');
  if delivery.received_at is not null or delivery.voided_at is not null then
    raise exception 'These goods are not on their way any more' using errcode = 'DN002';
  end if;
  return delivery;
end
$$;

create function public.send_goods(
  delivery_note_id uuid,
  brand_id uuid,
  from_location_id uuid,
  to_location_id uuid,
  pieces jsonb,
  note text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  new_number text;
begin
  perform private.require_brand(send_goods.brand_id, '{distribution,cashier}');
  perform private.require_stock_location(send_goods.brand_id, send_goods.from_location_id);
  perform private.require_stock_location(send_goods.brand_id, send_goods.to_location_id);
  perform private.require_location_keeper(send_goods.brand_id, send_goods.from_location_id);
  if send_goods.from_location_id = send_goods.to_location_id then
    raise exception 'Goods need another location to go to' using errcode = 'DN001';
  end if;
  if jsonb_array_length(send_goods.pieces) = 0 or exists (
    select from jsonb_to_recordset(send_goods.pieces) as piece (quantity integer)
    where piece.quantity is null or piece.quantity <= 0
  ) then
    raise exception 'Every line needs a quantity' using errcode = 'ST005';
  end if;

  new_number := private.next_document_number(send_goods.brand_id, 'delivery_note');
  insert into public.delivery_notes (id, brand_id, from_location_id, to_location_id, document_number, note)
  values (
    send_goods.delivery_note_id,
    send_goods.brand_id,
    send_goods.from_location_id,
    send_goods.to_location_id,
    new_number,
    private.clean_text(send_goods.note)
  );
  insert into public.delivery_note_items (brand_id, delivery_note_id, product_item_id, sent_quantity)
  select send_goods.brand_id, send_goods.delivery_note_id, piece.product_item_id, piece.quantity
  from jsonb_to_recordset(send_goods.pieces) as piece (product_item_id uuid, quantity integer);

  perform private.add_stock_movements(
    send_goods.brand_id,
    'delivery_note',
    send_goods.delivery_note_id,
    new_number,
    (
      select jsonb_agg(jsonb_build_object(
        'product_item_id', items.product_item_id,
        'location_id', send_goods.from_location_id,
        'quantity', -items.sent_quantity
      ))
      from public.delivery_note_items as items
      where items.delivery_note_id = send_goods.delivery_note_id
    )
  );
  perform private.finish_draft(send_goods.draft_id, send_goods.editing_key);
end
$$;

create function public.receive_goods(
  delivery_note_id uuid,
  received jsonb,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  delivery public.delivery_notes := private.lock_delivery_in_transit(receive_goods.delivery_note_id);
begin
  if not private.receives_at(delivery.brand_id, delivery.to_location_id) then
    raise exception 'Someone else receives goods here' using errcode = '42501';
  end if;

  update public.delivery_note_items as items set
    received_quantity = line.quantity,
    reason = case when line.quantity <> items.sent_quantity then line.reason end,
    reason_note = case when line.quantity <> items.sent_quantity then private.clean_text(line.note) end
  from jsonb_to_recordset(receive_goods.received)
    as line (product_item_id uuid, quantity integer, reason public.stock_difference_reason, note text)
  where items.delivery_note_id = delivery.id and items.product_item_id = line.product_item_id;

  if exists (
    select from public.delivery_note_items as items
    where items.delivery_note_id = delivery.id and items.received_quantity is null
  ) then
    raise exception 'Every line has to be counted' using errcode = 'DN003';
  end if;
  if exists (
    select from public.delivery_note_items as items
    where items.delivery_note_id = delivery.id
      and items.received_quantity <> items.sent_quantity
      and (items.reason is null or (items.reason = 'other' and items.reason_note is null))
  ) then
    raise exception 'Every difference needs a reason' using errcode = 'SC003';
  end if;

  perform private.add_stock_movements(
    delivery.brand_id,
    'delivery_note',
    delivery.id,
    delivery.document_number,
    (
      select jsonb_agg(jsonb_build_object(
        'product_item_id', items.product_item_id,
        'location_id', delivery.to_location_id,
        'quantity', items.received_quantity
      ))
      from public.delivery_note_items as items
      where items.delivery_note_id = delivery.id
    )
  );
  update public.delivery_notes as current_note set
    received_at = now(),
    received_by = private.current_staff_id()
  where current_note.id = delivery.id;
  perform private.finish_draft(receive_goods.draft_id, receive_goods.editing_key);
end
$$;

create function public.settle_delivery_difference(
  delivery_note_id uuid,
  product_item_id uuid,
  settlement public.difference_settlement
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  delivery public.delivery_notes;
  item public.delivery_note_items;
begin
  select * into delivery from public.delivery_notes
  where delivery_notes.id = settle_delivery_difference.delivery_note_id
  for no key update;
  perform private.require_brand(delivery.brand_id, '{}');

  select * into item from public.delivery_note_items as items
  where items.delivery_note_id = delivery.id
    and items.product_item_id = settle_delivery_difference.product_item_id;
  if item.id is null
    or item.settlement is not null
    or item.received_quantity is not distinct from item.sent_quantity
    or item.received_quantity is null
  then
    raise exception 'There is no open difference here' using errcode = 'DN004';
  end if;

  if settle_delivery_difference.settlement = 'back_at_sender' then
    perform private.require_stock_location(delivery.brand_id, delivery.from_location_id);
    perform private.add_stock_movements(
      delivery.brand_id,
      'delivery_note',
      delivery.id,
      delivery.document_number,
      jsonb_build_array(jsonb_build_object(
        'product_item_id', item.product_item_id,
        'location_id', delivery.from_location_id,
        'quantity', item.sent_quantity - item.received_quantity
      ))
    );
  end if;
  update public.delivery_note_items as current_item set
    settlement = settle_delivery_difference.settlement,
    settled_at = now(),
    settled_by = private.current_staff_id()
  where current_item.id = item.id;
end
$$;

create function public.void_delivery(delivery_note_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  delivery public.delivery_notes := private.lock_delivery_in_transit(void_delivery.delivery_note_id);
  given_reason text;
begin
  perform private.require_location_keeper(delivery.brand_id, delivery.from_location_id);
  given_reason := private.require_void(
    delivery.brand_id, delivery.created_by, delivery.created_at, void_delivery.reason
  );
  perform private.reverse_stock_movements('delivery_note', delivery.id);
  update public.delivery_notes as current_note set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_note.id = delivery.id;
end
$$;

create type public.delivery_status as enum ('sent', 'difference', 'received', 'voided');

create function private.delivery_status(delivery public.delivery_notes) returns public.delivery_status
language sql stable set search_path = ''
as $$
  select (case
    when delivery.voided_at is not null then 'voided'
    when delivery.received_at is null then 'sent'
    when exists (
      select from public.delivery_note_items as items
      where items.delivery_note_id = delivery.id
        and items.received_quantity <> items.sent_quantity
        and items.settlement is null
    ) then 'difference'
    else 'received'
  end)::public.delivery_status
$$;

create function public.list_delivery_notes(
  brand_id uuid,
  search text default '',
  only_from_ids uuid[] default '{}',
  only_to_ids uuid[] default '{}',
  only_statuses public.delivery_status[] default '{}',
  sent_from date default null,
  sent_until date default null,
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  from_name text,
  to_name text,
  status public.delivery_status,
  quantity integer,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_delivery_notes.search);
begin
  perform private.require_brand(list_delivery_notes.brand_id, '{distribution,cashier,finishing,finance}');

  return query
  with shown as (
    select notes.*, private.delivery_status(notes) as status
    from public.delivery_notes as notes
    where notes.brand_id = list_delivery_notes.brand_id
      and (cardinality(only_from_ids) = 0 or notes.from_location_id = any (only_from_ids))
      and (cardinality(only_to_ids) = 0 or notes.to_location_id = any (only_to_ids))
      and (sent_from is null or notes.created_at >= sent_from::timestamp at time zone 'Asia/Jakarta')
      and (sent_until is null or notes.created_at < (sent_until + 1)::timestamp at time zone 'Asia/Jakarta')
      and (
        notes.document_number ilike pattern
        or exists (
          select from public.delivery_note_items as lines
          join public.product_items as items on items.id = lines.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.delivery_note_id = notes.id and models.code ilike pattern
        )
      )
  )
  select
    shown.id,
    shown.document_number,
    (select locations.name from public.locations where locations.id = shown.from_location_id),
    (select locations.name from public.locations where locations.id = shown.to_location_id),
    shown.status,
    (
      select sum(items.sent_quantity)::integer from public.delivery_note_items as items
      where items.delivery_note_id = shown.id
    ),
    shown.created_at,
    private.staff_name(shown.created_by)
  from shown
  where case
      when cardinality(only_statuses) = 0 then shown.status <> 'voided'
      else shown.status = any (only_statuses)
    end
    and (
      after_id is null
      or (shown.created_at, shown.id) < (
        select last_seen.created_at, last_seen.id from public.delivery_notes as last_seen where last_seen.id = after_id
      )
    )
  order by shown.created_at desc, shown.id desc
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.delivered_models(delivery_note_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(model.value order by model.code, model.id), '[]')
  from (
    select
      models.id,
      models.code,
      jsonb_build_object(
        'id', models.id,
        'code', models.code,
        'period_label', private.period_label(models.id),
        'period_name', (select periods.name from public.fiscal_periods as periods where periods.id = models.fiscal_period_id),
        'sent', sum(lines.sent_quantity),
        'items', jsonb_agg(
          jsonb_build_object(
            'id', items.id,
            'color_name', items.color_name,
            'size_id', items.size_id,
            'size_name', items.size_name,
            'sent', lines.sent_quantity,
            'received', lines.received_quantity,
            'reason', lines.reason,
            'reason_note', lines.reason_note,
            'settlement', lines.settlement,
            'settled_by_name', private.staff_name(lines.settled_by)
          )
          order by items.color_order, items.size_order, items.size_name
        )
      ) as value
    from public.delivery_note_items as lines
    join private.product_item_names as items on items.id = lines.product_item_id
    join public.product_models as models on models.id = items.product_model_id
    where lines.delivery_note_id = delivered_models.delivery_note_id
    group by models.id
  ) as model
$$;

create function public.get_delivery_note(delivery_note_id uuid) returns table (
  id uuid,
  document_number text,
  from_name text,
  to_name text,
  to_address text,
  status public.delivery_status,
  quantity integer,
  note text,
  created_at timestamptz,
  created_by_name text,
  received_at timestamptz,
  received_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_receive boolean,
  can_settle boolean,
  can_void boolean,
  own_void_until timestamptz,
  models jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  delivery public.delivery_notes;
  current_status public.delivery_status;
  own_until timestamptz;
begin
  select * into delivery from public.delivery_notes where delivery_notes.id = get_delivery_note.delivery_note_id;
  if delivery.id is null then
    return;
  end if;
  perform private.require_brand(delivery.brand_id, '{distribution,cashier,finishing,finance}');
  current_status := private.delivery_status(delivery);
  own_until := private.own_void_until(delivery.created_by, delivery.created_at);

  return query select
    delivery.id,
    delivery.document_number,
    origin.name,
    destination.name,
    destination.address,
    current_status,
    (
      select sum(items.sent_quantity)::integer from public.delivery_note_items as items
      where items.delivery_note_id = delivery.id
    ),
    delivery.note,
    delivery.created_at,
    private.staff_name(delivery.created_by),
    delivery.received_at,
    private.staff_name(delivery.received_by),
    delivery.voided_at,
    private.staff_name(delivery.voided_by),
    delivery.void_reason,
    current_status = 'sent' and private.receives_at(delivery.brand_id, delivery.to_location_id),
    current_status = 'difference' and delivery.brand_id in (select private.managed_brand_ids()),
    current_status = 'sent'
      and private.keeps_location(delivery.brand_id, delivery.from_location_id)
      and (own_until is not null or private.holds_permission(delivery.brand_id, 'void_transaction')),
    case when current_status = 'sent' then own_until end,
    private.delivered_models(delivery.id)
  from public.locations as origin
  cross join public.locations as destination
  where origin.id = delivery.from_location_id and destination.id = delivery.to_location_id;
end
$$;

create function public.count_goods_in_transit(product_model_id uuid) returns integer
language sql stable set search_path = ''
as $$
  select coalesce(sum(lines.sent_quantity), 0)::integer
  from public.delivery_note_items as lines
  join public.delivery_notes as notes on notes.id = lines.delivery_note_id
  join public.product_items as items on items.id = lines.product_item_id
  where items.product_model_id = count_goods_in_transit.product_model_id
    and notes.received_at is null
    and notes.voided_at is null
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
  select 'incoming_delivery'::public.waiting_kind, count(*)::integer
  from public.delivery_notes as notes
  where notes.brand_id = my_waiting_work.brand_id
    and notes.received_at is null
    and notes.voided_at is null
    and private.awaits_deliveries(notes.brand_id, notes.to_location_id)
  having count(*) > 0
  union all
  select 'delivery_difference'::public.waiting_kind, count(distinct lines.delivery_note_id)::integer
  from public.delivery_note_items as lines
  where lines.brand_id = my_waiting_work.brand_id
    and lines.received_quantity <> lines.sent_quantity
    and lines.settlement is null
    and my_waiting_work.brand_id in (select private.managed_brand_ids())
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
grant execute on function private.awaits_deliveries(uuid, uuid) to authenticated;
grant execute on function
  public.send_goods(uuid, uuid, uuid, uuid, jsonb, text, uuid, uuid),
  public.receive_goods(uuid, jsonb, uuid, uuid),
  public.settle_delivery_difference(uuid, uuid, public.difference_settlement),
  public.void_delivery(uuid, text),
  public.list_delivery_notes(
    uuid, text, uuid[], uuid[], public.delivery_status[], date, date, uuid, integer
  ),
  public.get_delivery_note(uuid),
  public.count_goods_in_transit(uuid)
to authenticated;
