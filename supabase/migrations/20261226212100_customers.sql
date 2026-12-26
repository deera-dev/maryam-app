create type public.customer_channel as enum ('reseller', 'online', 'store');
create type public.customer_purchase_kind as enum ('order', 'sale', 'order_return', 'sale_return');
create type public.customer_sort as enum ('last_bought', 'name', 'total', 'unpaid', 'newest');
create type public.customer_purchase_sort as enum ('newest', 'oldest', 'total');

create function private.phone_key(phone text) returns text
language sql immutable set search_path = ''
as $$
  with typed as (
    select regexp_replace(regexp_replace(phone_key.phone, '[^0-9+]', '', 'g'), '^00', '+') as value
  )
  select nullif(
    case
      when typed.value like '+62%' then ltrim(substr(typed.value, 4), '0')
      when typed.value ~ '^62[0-9]{8,}$' then ltrim(substr(typed.value, 3), '0')
      when typed.value like '+%' then typed.value
      else ltrim(typed.value, '0')
    end,
    ''
  )
  from typed
$$;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 100),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  address text check (length(address) <= 500),
  merged_into_id uuid check (merged_into_id <> id),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id) default private.current_staff_id(),
  archived_at timestamptz,
  unique (id, brand_id),
  foreign key (merged_into_id, brand_id) references public.customers (id, brand_id)
);

create unique index customers_brand_id_phone_key on public.customers (brand_id, private.phone_key(phone))
where private.phone_key(phone) is not null;
create index customers_brand_id_name_idx on public.customers (brand_id, lower(name));
create index customers_merged_into_id_idx on public.customers (merged_into_id, brand_id);
create index customers_person_idx on public.customers ((coalesce(merged_into_id, id)));
create index customers_created_by_idx on public.customers (created_by);

alter table public.customers enable row level security;
grant select on public.customers to authenticated;
create policy "order staff read customers of their brands" on public.customers for select to authenticated
using (brand_id in (select private.brand_ids_with_role('{distribution,finance}')));
create trigger write_audit_log after insert or update or delete on public.customers
for each row execute function private.write_audit_log('merged_into_id');

insert into private.draft_forms (form_name, roles) values ('customer', '{distribution}');
insert into private.history_parents (child_table, parent_table) values ('customers', 'customers');

alter table public.resellers add column customer_id uuid;
alter table public.sales_orders add column customer_id uuid;
alter table public.sales add column customer_id uuid;
alter table public.resellers
  add foreign key (customer_id, brand_id) references public.customers (id, brand_id);
alter table public.sales_orders
  add foreign key (customer_id, brand_id) references public.customers (id, brand_id);
alter table public.sales
  add foreign key (customer_id, brand_id) references public.customers (id, brand_id);
create index resellers_customer_id_idx on public.resellers (customer_id, brand_id);
create index sales_orders_customer_id_idx on public.sales_orders (customer_id, brand_id);
create index sales_customer_id_idx on public.sales (customer_id, brand_id);

create view private.customer_people as
  select
    customers.id,
    customers.brand_id,
    customers.name,
    coalesce(customers.phone, (
      select merged.phone from public.customers as merged
      where merged.merged_into_id = customers.id and merged.phone is not null
      order by merged.created_at, merged.id limit 1
    )) as phone,
    coalesce(customers.address, (
      select merged.address from public.customers as merged
      where merged.merged_into_id = customers.id and merged.address is not null
      order by merged.created_at, merged.id limit 1
    )) as address,
    customers.created_at,
    customers.archived_at,
    array(
      select resellers.region from public.resellers
      join public.customers as entries on entries.id = resellers.customer_id
      where coalesce(entries.merged_into_id, entries.id) = customers.id
      order by lower(resellers.region), resellers.id
    ) as regions
  from public.customers
  where customers.merged_into_id is null;

create view private.customer_purchases as
  select
    orders.id,
    orders.brand_id,
    coalesce(entries.merged_into_id, entries.id) as customer_id,
    'order'::public.customer_purchase_kind as kind,
    (case orders.kind when 'regional' then 'reseller' else 'online' end)::public.customer_channel as channel,
    orders.document_number,
    orders.location_id,
    orders.ordered_on as happened_on,
    orders.created_at,
    totals.quantity as pieces,
    totals.total_price + totals.returned_price as amount,
    case
      when orders.sent_at is null then 0
      else totals.total_price + totals.returned_price - orders.shipping_fee
    end as bought,
    totals.total_price - totals.paid as unpaid,
    private.sales_order_status(orders) as order_status,
    orders.voided_at
  from public.sales_orders as orders
  join public.customers as entries on entries.id = orders.customer_id
  join private.sales_order_totals as totals on totals.id = orders.id
  union all
  select
    sales.id, sales.brand_id, coalesce(entries.merged_into_id, entries.id), 'sale', 'store',
    sales.document_number, sales.location_id, (sales.created_at at time zone 'Asia/Jakarta')::date, sales.created_at,
    (select sum(lines.quantity)::integer from public.sale_items as lines where lines.sale_id = sales.id),
    sales.total, sales.total, 0, null, sales.voided_at
  from public.sales
  join public.customers as entries on entries.id = sales.customer_id
  union all
  select
    returned.id, returned.brand_id, coalesce(entries.merged_into_id, entries.id), 'sale_return', 'store',
    returned.document_number, returned.location_id,
    (returned.created_at at time zone 'Asia/Jakarta')::date, returned.created_at,
    (
      select -sum(lines.quantity)::integer from public.sales_return_items as lines
      where lines.sales_return_id = returned.id
    ),
    -returned.total, -returned.total, 0, null, returned.voided_at
  from public.sales_returns as returned
  join public.sales on sales.id = returned.sale_id
  join public.customers as entries on entries.id = sales.customer_id
  union all
  select
    returned.id, returned.brand_id, coalesce(entries.merged_into_id, entries.id), 'order_return',
    (case orders.kind when 'regional' then 'reseller' else 'online' end)::public.customer_channel,
    returned.document_number, returned.location_id,
    (returned.created_at at time zone 'Asia/Jakarta')::date, returned.created_at,
    (
      select -sum(lines.quantity)::integer from public.order_return_items as lines
      where lines.order_return_id = returned.id
    ),
    -returned.total, -returned.total, 0, null, returned.voided_at
  from public.order_returns as returned
  join public.sales_orders as orders on orders.id = returned.sales_order_id
  join public.customers as entries on entries.id = orders.customer_id;

create function private.customer_with_phone(brand_id uuid, phone text) returns uuid
language sql stable set search_path = ''
as $$
  select coalesce(customers.merged_into_id, customers.id) from public.customers
  where customers.brand_id = customer_with_phone.brand_id
    and private.phone_key(customers.phone) = private.phone_key(customer_with_phone.phone)
$$;

create function private.is_reseller(customer_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.resellers
    join public.customers as entries on entries.id = resellers.customer_id
    where coalesce(entries.merged_into_id, entries.id) = is_reseller.customer_id
  )
$$;

create function private.change_customer(customer_id uuid, name text, phone text, address text) returns void
language plpgsql set search_path = ''
as $$
begin
  update public.customers as merged set phone = null
  where merged.merged_into_id = change_customer.customer_id
    and private.phone_key(merged.phone) = private.phone_key(change_customer.phone);
  update public.customers as changed set
    name = trim(change_customer.name),
    phone = private.clean_text(change_customer.phone),
    address = private.clean_text(change_customer.address)
  where changed.id = change_customer.customer_id;
end
$$;

create function private.recognise_customer(
  brand_id uuid,
  customer_id uuid,
  name text,
  phone text,
  address text,
  keeps_details boolean
) returns uuid
language plpgsql set search_path = ''
as $$
declare
  given_name text := private.clean_text(recognise_customer.name);
  given_phone text := private.clean_text(recognise_customer.phone);
  given_address text := private.clean_text(recognise_customer.address);
  numbered public.customers;
  picked public.customers;
  known public.customers;
  person_id uuid;
begin
  if recognise_customer.customer_id is not null then
    select * into picked from public.customers
    where customers.id = recognise_customer.customer_id and customers.brand_id = recognise_customer.brand_id;
    if picked.id is null then
      raise exception 'This customer belongs to another brand' using errcode = '42501';
    end if;
  end if;
  select * into numbered from public.customers
  where customers.brand_id = recognise_customer.brand_id
    and private.phone_key(customers.phone) = private.phone_key(given_phone);
  known := case when numbered.id is null then picked else numbered end;

  if known.id is null and private.phone_key(given_phone) is null then
    if given_name is null or given_address is null then
      return null;
    end if;
    select * into known from public.customers
    where customers.brand_id = recognise_customer.brand_id
      and lower(customers.name) = lower(given_name)
      and lower(regexp_replace(customers.address, '\s+', ' ', 'g')) = lower(regexp_replace(given_address, '\s+', ' ', 'g'))
    order by customers.created_at, customers.id
    limit 1;
  end if;
  if known.id is null then
    if given_name is null then
      raise exception 'A new customer needs a name' using errcode = 'CU001';
    end if;
    insert into public.customers (brand_id, name, phone, address)
    values (recognise_customer.brand_id, given_name, given_phone, given_address)
    on conflict do nothing
    returning * into known;
    return coalesce(known.id, (
      select customers.id from public.customers
      where customers.brand_id = recognise_customer.brand_id
        and private.phone_key(customers.phone) = private.phone_key(given_phone)
    ));
  end if;

  person_id := coalesce(known.merged_into_id, known.id);
  if not recognise_customer.keeps_details and not private.is_reseller(person_id) then
    update public.customers as person set
      phone = case when numbered.id is null then coalesce(given_phone, person.phone) else person.phone end,
      address = case
        when coalesce(picked.merged_into_id, picked.id) = person_id then coalesce(given_address, person.address)
        else coalesce(person.address, given_address)
      end
    where person.id = person_id;
  end if;
  update public.customers as person set archived_at = null
  where person.id = person_id and person.archived_at is not null;
  return known.id;
end
$$;

create function private.keep_reseller_as_customer() returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  person_id uuid;
begin
  if tg_op = 'INSERT' then
    select resellers.customer_id into new.customer_id from public.resellers where resellers.id = new.id;
    if new.customer_id is not null then
      return new;
    end if;
    person_id := private.customer_with_phone(new.brand_id, new.phone);
    if person_id is null then
      insert into public.customers (brand_id, name, phone, address)
      values (new.brand_id, trim(new.name), new.phone, new.address)
      returning id into person_id;
    end if;
    new.customer_id := person_id;
    perform private.change_customer(
      person_id, new.name, new.phone,
      coalesce(new.address, (select people.address from private.customer_people as people where people.id = person_id))
    );
    update public.customers set archived_at = null where customers.id = person_id and customers.archived_at is not null;
  else
    select coalesce(customers.merged_into_id, customers.id) into person_id
    from public.customers where customers.id = new.customer_id;
    if (new.name, new.phone, new.address) is distinct from (old.name, old.phone, old.address) then
      perform private.change_customer(person_id, new.name, new.phone, new.address);
    end if;
    if (new.archived_at is null) <> (old.archived_at is null) then
      update public.customers as person set archived_at = new.archived_at
      where person.id = person_id and not exists (
        select from public.resellers as others
        join public.customers as entries on entries.id = others.customer_id
        where coalesce(entries.merged_into_id, entries.id) = person_id
          and others.id <> new.id and others.archived_at is null
      );
    end if;
  end if;
  return new;
end
$$;

create trigger keep_reseller_as_customer before insert or update of name, phone, address, archived_at on public.resellers
for each row execute function private.keep_reseller_as_customer();

do $$
declare
  earlier record;
begin
  for earlier in
    select * from public.resellers where resellers.customer_id is null order by resellers.created_at, resellers.id
  loop
    insert into public.customers (brand_id, name, created_at, created_by)
    select earlier.brand_id, earlier.name, earlier.created_at, earlier.created_by
    where private.customer_with_phone(earlier.brand_id, earlier.phone) is null
    returning id into earlier.customer_id;
    earlier.customer_id := coalesce(
      earlier.customer_id, private.customer_with_phone(earlier.brand_id, earlier.phone)
    );
    update public.resellers set customer_id = earlier.customer_id where resellers.id = earlier.id;
    perform private.change_customer(
      earlier.customer_id, earlier.name, earlier.phone,
      coalesce(earlier.address, (select customers.address from public.customers where customers.id = earlier.customer_id))
    );
  end loop;

  update public.customers set archived_at = (
    select max(resellers.archived_at) from public.resellers where resellers.customer_id = customers.id
  )
  where not exists (
    select from public.resellers where resellers.customer_id = customers.id and resellers.archived_at is null
  );

  update public.sales_orders as orders set customer_id = resellers.customer_id
  from public.resellers where resellers.id = orders.reseller_id;

  for earlier in
    select * from public.sales_orders as orders
    where orders.kind = 'online' order by orders.created_at, orders.id
  loop
    update public.sales_orders as orders
    set customer_id = private.recognise_customer(
      earlier.brand_id, null, earlier.customer_name, earlier.phone, earlier.address, false
    )
    where orders.id = earlier.id;
  end loop;
end
$$;

alter table public.resellers alter column customer_id set not null;

create function public.list_customers(
  brand_id uuid,
  search text default '',
  only_channels public.customer_channel[] default '{}',
  only_regions text[] default '{}',
  only_statuses public.master_status[] default '{}',
  only_unpaid boolean default false,
  sort public.customer_sort default 'last_bought',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  name text,
  phone text,
  address text,
  regions text[],
  channels public.customer_channel[],
  purchases integer,
  total bigint,
  unpaid bigint,
  last_bought_on date,
  archived_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_customers.search);
  typed_key text := private.phone_key(list_customers.search);
begin
  perform private.require_brand(list_customers.brand_id, '{distribution,finance}');

  return query
  with bought as (
    select
      purchases.customer_id,
      count(*) filter (where purchases.kind in ('order', 'sale'))::integer as purchases,
      sum(purchases.bought)::bigint as total,
      sum(purchases.unpaid)::bigint as unpaid,
      max(purchases.happened_on) filter (where purchases.kind in ('order', 'sale')) as last_bought_on,
      array_agg(distinct purchases.channel) as channels
    from private.customer_purchases as purchases
    where purchases.brand_id = list_customers.brand_id and purchases.voided_at is null
    group by purchases.customer_id
  ), described as (
    select
      people.*,
      array(
        select unnest(coalesce(bought.channels, '{}')) as channel
        union
        select 'reseller'::public.customer_channel where cardinality(people.regions) > 0
        order by channel
      ) as channels,
      coalesce(bought.purchases, 0) as purchases,
      coalesce(bought.total, 0) as total,
      coalesce(bought.unpaid, 0) as unpaid,
      bought.last_bought_on
    from private.customer_people as people
    left join bought on bought.customer_id = people.id
    where people.brand_id = list_customers.brand_id
  ), sorted as (
    select
      described.*,
      case sort
        when 'last_bought' then date '2020-01-01' - coalesce(described.last_bought_on, date '2000-01-01')
        when 'total' then -described.total
        when 'unpaid' then -described.unpaid
        when 'newest' then -extract(epoch from described.created_at)
        else 0
      end as number_key,
      lower(described.name) as text_key
    from described
    where (
        described.name ilike pattern
        or described.phone ilike pattern
        or described.address ilike pattern
        or exists (select from unnest(described.regions) as region where region ilike pattern)
        or exists (
          select from public.customers as entries
          where coalesce(entries.merged_into_id, entries.id) = described.id
            and (
              entries.name ilike pattern
              or (length(typed_key) >= 3 and position(typed_key in private.phone_key(entries.phone)) > 0)
            )
        )
      )
      and (cardinality(only_channels) = 0 or described.channels && only_channels)
      and (
        cardinality(only_regions) = 0
        or exists (
          select from unnest(described.regions) as region
          join unnest(only_regions) as wanted on lower(wanted) = lower(region)
        )
      )
      and private.has_status(described.archived_at, only_statuses)
      and (not only_unpaid or described.unpaid > 0)
  )
  select
    sorted.id, sorted.name, sorted.phone, sorted.address, sorted.regions, sorted.channels, sorted.purchases,
    sorted.total, sorted.unpaid, sorted.last_bought_on, sorted.archived_at
  from sorted
  where after_id is null
    or (sorted.number_key, sorted.text_key, sorted.id) > (
      select last_seen.number_key, last_seen.text_key, last_seen.id from sorted as last_seen where last_seen.id = after_id
    )
  order by sorted.number_key, sorted.text_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.find_customers(brand_id uuid, typed text) returns table (
  id uuid,
  name text,
  phone text,
  phone_ending text,
  address text,
  regions text[]
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(find_customers.typed);
  typed_key text := private.phone_key(find_customers.typed);
  is_number boolean := trim(find_customers.typed) ~ '^[0-9+][0-9 -]*$';
  sees_contacts boolean := find_customers.brand_id in (select private.brand_ids_with_role('{distribution}'));
begin
  perform private.require_brand(find_customers.brand_id, '{distribution,cashier}');
  if length(trim(coalesce(find_customers.typed, ''))) < 2 then
    return;
  end if;

  return query
  select
    people.id,
    people.name,
    case when sees_contacts then people.phone end,
    right(regexp_replace(people.phone, '[^0-9]', '', 'g'), 3),
    case when sees_contacts then people.address end,
    people.regions
  from private.customer_people as people
  where people.brand_id = find_customers.brand_id
    and (people.archived_at is null or is_number)
    and exists (
      select from public.customers as entries
      where coalesce(entries.merged_into_id, entries.id) = people.id
        and case
          when not is_number then entries.name ilike pattern
          when sees_contacts and length(typed_key) >= 4 then position(typed_key in private.phone_key(entries.phone)) > 0
          else private.phone_key(entries.phone) = typed_key
        end
    )
  order by
    exists (
      select from public.customers as entries
      where coalesce(entries.merged_into_id, entries.id) = people.id and private.phone_key(entries.phone) = typed_key
    ) desc,
    lower(people.name) like lower(substr(pattern, 2)) desc,
    lower(people.name),
    people.id
  limit 5;
end
$$;

create function public.get_customer(customer_id uuid) returns table (
  id uuid,
  name text,
  phone text,
  address text,
  purchases integer,
  total bigint,
  unpaid bigint,
  returned bigint,
  first_bought_on date,
  last_bought_on date,
  created_at timestamptz,
  created_by_name text,
  archived_at timestamptz,
  resellers jsonb,
  merged_entries jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  person_id uuid;
  person_brand_id uuid;
begin
  select coalesce(customers.merged_into_id, customers.id), customers.brand_id into person_id, person_brand_id
  from public.customers where customers.id = get_customer.customer_id;
  if person_id is null then
    return;
  end if;
  perform private.require_brand(person_brand_id, '{distribution,finance}');

  return query
  select
    people.id,
    people.name,
    people.phone,
    people.address,
    bought.purchases,
    bought.total,
    bought.unpaid,
    bought.returned,
    bought.first_bought_on,
    bought.last_bought_on,
    people.created_at,
    (select private.staff_name(customers.created_by) from public.customers where customers.id = people.id),
    people.archived_at,
    (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', resellers.id, 'name', resellers.name, 'region', resellers.region)
        order by lower(resellers.region), resellers.id
      ), '[]')
      from public.resellers
      join public.customers as entries on entries.id = resellers.customer_id
      where coalesce(entries.merged_into_id, entries.id) = people.id
    ),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', merged.id, 'name', merged.name, 'phone', merged.phone, 'address', merged.address,
          'purchases', (
            select count(*) from (
              select from public.sales_orders as orders where orders.customer_id = merged.id and orders.voided_at is null
              union all
              select from public.sales where sales.customer_id = merged.id and sales.voided_at is null
            ) as own
          )
        )
        order by lower(merged.name), merged.id
      ), '[]')
      from public.customers as merged
      where merged.merged_into_id = people.id
    )
  from private.customer_people as people
  cross join lateral (
    select
      (count(*) filter (where purchases.kind in ('order', 'sale')))::integer as purchases,
      coalesce(sum(purchases.bought), 0)::bigint as total,
      coalesce(sum(purchases.unpaid), 0)::bigint as unpaid,
      coalesce(-sum(purchases.amount) filter (where purchases.kind in ('order_return', 'sale_return')), 0)::bigint as returned,
      min(purchases.happened_on) filter (where purchases.kind in ('order', 'sale')) as first_bought_on,
      max(purchases.happened_on) filter (where purchases.kind in ('order', 'sale')) as last_bought_on
    from private.customer_purchases as purchases
    where purchases.customer_id = people.id and purchases.voided_at is null
  ) as bought
  where people.id = person_id;
end
$$;

create function public.list_customer_purchases(
  customer_id uuid,
  search text default '',
  only_kinds public.customer_purchase_kind[] default '{}',
  only_unpaid boolean default false,
  only_statuses public.transaction_status[] default '{}',
  bought_from date default null,
  bought_until date default null,
  sort public.customer_purchase_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  kind public.customer_purchase_kind,
  document_number text,
  location_name text,
  happened_on date,
  pieces integer,
  amount bigint,
  unpaid bigint,
  order_status public.sales_order_status,
  voided_at timestamptz
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_customer_purchases.search);
  person_id uuid;
  person_brand_id uuid;
begin
  select coalesce(customers.merged_into_id, customers.id), customers.brand_id into person_id, person_brand_id
  from public.customers where customers.id = list_customer_purchases.customer_id;
  perform private.require_brand(person_brand_id, '{distribution,finance}');

  return query
  with sorted as (
    select
      purchases.*,
      locations.name as location_name,
      case when sort = 'total' then -purchases.amount else 0 end as number_key,
      case when sort = 'oldest' then 1 else -1 end * (purchases.happened_on - date '2020-01-01') as day_key,
      case when sort = 'oldest' then 1 else -1 end * extract(epoch from purchases.created_at) as time_key
    from private.customer_purchases as purchases
    join public.locations on locations.id = purchases.location_id
    where purchases.customer_id = person_id
      and (cardinality(only_kinds) = 0 or purchases.kind = any (only_kinds))
      and (not only_unpaid or purchases.unpaid > 0 and purchases.voided_at is null)
      and case
        when cardinality(only_statuses) = 0 then purchases.voided_at is null
        else (case when purchases.voided_at is null then 'recorded' else 'voided' end)::public.transaction_status
          = any (only_statuses)
      end
      and (bought_from is null or purchases.happened_on >= bought_from)
      and (bought_until is null or purchases.happened_on <= bought_until)
      and (
        purchases.document_number ilike pattern
        or locations.name ilike pattern
        or exists (
          select from public.product_models as models
          join public.product_items as items on items.product_model_id = models.id
          where models.code ilike pattern
            and (
              exists (
                select from public.sales_order_items as lines
                where lines.sales_order_id = purchases.id and lines.product_item_id = items.id
              )
              or exists (
                select from public.sale_items as lines
                where lines.product_item_id = items.id and lines.sale_id = purchases.id
              )
              or exists (
                select from public.sales_return_items as back
                join public.sale_items as lines on lines.id = back.sale_item_id
                where back.sales_return_id = purchases.id and lines.product_item_id = items.id
              )
              or exists (
                select from public.order_return_items as back
                join public.sales_order_items as lines on lines.id = back.sales_order_item_id
                where back.order_return_id = purchases.id and lines.product_item_id = items.id
              )
            )
        )
      )
  )
  select
    sorted.id, sorted.kind, sorted.document_number, sorted.location_name, sorted.happened_on, sorted.pieces,
    sorted.amount, case when sorted.voided_at is null then sorted.unpaid else 0 end, sorted.order_status, sorted.voided_at
  from sorted
  where after_id is null
    or (sorted.number_key, sorted.day_key, sorted.time_key, sorted.id) > (
      select last_seen.number_key, last_seen.day_key, last_seen.time_key, last_seen.id
      from sorted as last_seen where last_seen.id = after_id
    )
  order by sorted.number_key, sorted.day_key, sorted.time_key, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.lock_person(customer_id uuid) returns public.customers
language plpgsql set search_path = ''
as $$
declare
  person public.customers;
begin
  select * into person from public.customers where customers.id = lock_person.customer_id for no key update;
  perform private.require_brand(person.brand_id, '{distribution}');
  if person.merged_into_id is not null then
    raise exception 'This entry was merged into another one' using errcode = 'CU003';
  end if;
  return person;
end
$$;

create function public.save_customer(
  customer_id uuid,
  brand_id uuid,
  name text,
  phone text default null,
  address text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  person public.customers;
begin
  perform private.require_brand(save_customer.brand_id, '{distribution}');
  if exists (select from public.customers where customers.id = save_customer.customer_id) then
    person := private.lock_person(save_customer.customer_id);
    if person.brand_id <> save_customer.brand_id then
      raise exception 'This customer belongs to another brand' using errcode = '42501';
    end if;
    if private.is_reseller(person.id) then
      raise exception 'A reseller is changed in the list of resellers' using errcode = 'CU002';
    end if;
    perform private.change_customer(
      person.id, save_customer.name, save_customer.phone, save_customer.address
    );
  else
    insert into public.customers (id, brand_id, name, phone, address)
    values (
      save_customer.customer_id,
      save_customer.brand_id,
      trim(save_customer.name),
      private.clean_text(save_customer.phone),
      private.clean_text(save_customer.address)
    );
  end if;
  perform private.finish_draft(save_customer.draft_id, save_customer.editing_key);
end
$$;

create function public.set_customer_archived(customer_id uuid, archived boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  perform private.lock_person(set_customer_archived.customer_id);
  update public.customers as person
  set archived_at = case when archived then coalesce(person.archived_at, now()) end
  where person.id = set_customer_archived.customer_id;
end
$$;

create function public.merge_customers(kept_id uuid, merged_id uuid) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  kept public.customers;
  merged public.customers;
begin
  if merge_customers.kept_id is not distinct from merge_customers.merged_id then
    raise exception 'Pick someone else' using errcode = 'CU004';
  end if;
  perform from public.customers
  where customers.id in (merge_customers.kept_id, merge_customers.merged_id)
  order by customers.id
  for no key update;
  kept := private.lock_person(merge_customers.kept_id);
  merged := private.lock_person(merge_customers.merged_id);
  if kept.brand_id <> merged.brand_id then
    raise exception 'These customers belong to different brands' using errcode = '42501';
  end if;
  if private.is_reseller(merged.id) and not private.is_reseller(kept.id) then
    kept := merged;
    merged.id := merge_customers.kept_id;
  end if;
  update public.customers set merged_into_id = kept.id
  where customers.id = merged.id or customers.merged_into_id = merged.id;
  update public.customers set archived_at = null
  where customers.id = kept.id and customers.archived_at is not null;
  return kept.id;
end
$$;

create function public.separate_customer(customer_id uuid) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  entry public.customers;
begin
  select * into entry from public.customers where customers.id = separate_customer.customer_id for no key update;
  perform private.require_brand(entry.brand_id, '{distribution}');
  if entry.merged_into_id is null then
    raise exception 'This entry stands on its own already' using errcode = 'CU003';
  end if;
  update public.customers set merged_into_id = null where customers.id = entry.id;
end
$$;

drop function public.save_sales_order(
  uuid, uuid, public.sales_order_kind, uuid, date, jsonb, bigint, uuid, text, text, text,
  bigint, bigint, text, uuid, uuid, uuid
);

create function public.save_sales_order(
  sales_order_id uuid,
  brand_id uuid,
  kind public.sales_order_kind,
  location_id uuid,
  ordered_on date,
  lines jsonb,
  total_price bigint,
  reseller_id uuid default null,
  customer_name text default null,
  phone text default null,
  address text default null,
  discount bigint default 0,
  shipping_fee bigint default 0,
  note text default null,
  paid_into uuid default null,
  customer_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  ordered public.sales_orders;
  reseller public.resellers;
  totals private.sales_order_totals;
begin
  perform private.require_brand(save_sales_order.brand_id, '{distribution}');
  if exists (select from public.sales_orders where sales_orders.id = save_sales_order.sales_order_id) then
    ordered := private.lock_sales_order(save_sales_order.sales_order_id, '{distribution}', '{new}');
    if ordered.brand_id <> save_sales_order.brand_id then
      raise exception 'This order belongs to another brand' using errcode = '42501';
    end if;
  end if;
  perform private.require_stock_location(save_sales_order.brand_id, save_sales_order.location_id);
  perform private.require_past(save_sales_order.ordered_on);

  if save_sales_order.kind = 'regional' then
    select * into reseller from public.resellers
    where resellers.id = save_sales_order.reseller_id and resellers.brand_id = save_sales_order.brand_id;
    if reseller.id is null then
      raise exception 'This reseller belongs to another brand' using errcode = '42501';
    end if;
  else
    reseller.name := private.clean_text(save_sales_order.customer_name);
    reseller.phone := private.clean_text(save_sales_order.phone);
    reseller.address := private.clean_text(save_sales_order.address);
    reseller.customer_id := private.recognise_customer(
      save_sales_order.brand_id, save_sales_order.customer_id, reseller.name, reseller.phone, reseller.address, false
    );
  end if;

  insert into public.sales_orders as current_order (
    id, brand_id, kind, document_number, reseller_id, customer_id, customer_name, region, phone, address,
    location_id, ordered_on, discount, shipping_fee, note
  ) values (
    save_sales_order.sales_order_id,
    save_sales_order.brand_id,
    save_sales_order.kind,
    coalesce(ordered.document_number, private.next_document_number(save_sales_order.brand_id, 'sales_order')),
    reseller.id,
    reseller.customer_id,
    reseller.name,
    reseller.region,
    reseller.phone,
    reseller.address,
    save_sales_order.location_id,
    save_sales_order.ordered_on,
    coalesce(save_sales_order.discount, 0),
    coalesce(save_sales_order.shipping_fee, 0),
    private.clean_text(save_sales_order.note)
  )
  on conflict (id) do update set
    kind = excluded.kind,
    reseller_id = excluded.reseller_id,
    customer_id = excluded.customer_id,
    customer_name = excluded.customer_name,
    region = excluded.region,
    phone = excluded.phone,
    address = excluded.address,
    location_id = excluded.location_id,
    ordered_on = excluded.ordered_on,
    discount = excluded.discount,
    shipping_fee = excluded.shipping_fee,
    note = excluded.note
  returning * into ordered;

  delete from public.sales_order_items as items
  where items.sales_order_id = ordered.id
    and not exists (
      select from jsonb_to_recordset(save_sales_order.lines) as line (product_item_id uuid, unit public.sale_unit)
      where line.product_item_id = items.product_item_id and line.unit = items.unit
    );
  insert into public.sales_order_items as current_item (
    brand_id, sales_order_id, product_item_id, unit, quantity, price
  )
  select ordered.brand_id, ordered.id, sold.product_item_id, sold.unit, sold.quantity, sold.price
  from private.sold_lines(ordered.brand_id, save_sales_order.lines) as sold
  on conflict on constraint sales_order_items_sales_order_id_product_item_id_unit_key
  do update set quantity = excluded.quantity, price = excluded.price;

  select * into totals from private.sales_order_totals as current_totals where current_totals.id = ordered.id;
  if totals.total_price < 0 then
    raise exception 'The discount is more than the goods' using errcode = 'OR004';
  end if;
  if totals.total_price <> save_sales_order.total_price then
    raise exception 'A price changed in the meantime' using errcode = 'OR005';
  end if;
  if totals.paid > totals.total_price then
    raise exception 'More was paid than this order costs' using errcode = 'OR007';
  end if;
  if save_sales_order.paid_into is not null and totals.total_price > totals.paid then
    perform private.add_order_payment(
      gen_random_uuid(),
      ordered,
      save_sales_order.paid_into,
      totals.total_price - totals.paid,
      (now() at time zone 'Asia/Jakarta')::date
    );
  end if;
  perform private.finish_draft(save_sales_order.draft_id, save_sales_order.editing_key);
end
$$;

drop function public.record_sale(
  uuid, uuid, uuid, jsonb, public.payment_method, bigint, bigint, text, uuid, uuid
);

create function public.record_sale(
  sale_id uuid,
  brand_id uuid,
  location_id uuid,
  lines jsonb,
  payment_method public.payment_method,
  discount bigint default 0,
  cash_received bigint default null,
  customer_name text default null,
  customer_id uuid default null,
  customer_phone text default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  account_id uuid;
  new_number text;
  goods_worth bigint;
  to_pay bigint;
  buyer_id uuid;
begin
  perform private.require_brand(record_sale.brand_id, '{cashier}');
  perform private.require_stock_location(record_sale.brand_id, record_sale.location_id);
  perform private.require_seller(record_sale.brand_id, record_sale.location_id);
  if not exists (
    select from public.locations where locations.id = record_sale.location_id and locations.kind = 'store'
  ) then
    raise exception 'Only a store sells over the counter' using errcode = 'ST007';
  end if;

  select sum(sold.quantity * sold.price) into goods_worth
  from private.read_sold_lines(record_sale.brand_id, record_sale.lines) as sold;
  to_pay := goods_worth - coalesce(record_sale.discount, 0);
  if coalesce(record_sale.discount, 0) < 0 or to_pay <= 0 then
    raise exception 'The discount has to stay below the price' using errcode = 'SA006';
  end if;
  if record_sale.payment_method = 'cash' and coalesce(record_sale.cash_received, to_pay) < to_pay then
    raise exception 'The cash does not cover the price' using errcode = 'SA007';
  end if;

  account_id := private.require_payment_account(
    record_sale.brand_id, record_sale.location_id, record_sale.payment_method
  );
  buyer_id := private.recognise_customer(
    record_sale.brand_id, record_sale.customer_id, record_sale.customer_name, record_sale.customer_phone, null, true
  );
  new_number := private.next_document_number(record_sale.brand_id, 'receipt');
  insert into public.sales (
    id, brand_id, location_id, document_number, customer_id, customer_name, payment_method, cash_account_id,
    subtotal, discount, cash_received
  ) values (
    record_sale.sale_id,
    record_sale.brand_id,
    record_sale.location_id,
    new_number,
    buyer_id,
    coalesce(
      private.clean_text(record_sale.customer_name),
      (select customers.name from public.customers where customers.id = buyer_id)
    ),
    record_sale.payment_method,
    account_id,
    goods_worth,
    coalesce(record_sale.discount, 0),
    case when record_sale.payment_method = 'cash' then coalesce(record_sale.cash_received, to_pay) end
  );
  insert into public.sale_items (
    brand_id, sale_id, line_number, unit, product_item_id, quantity, price, listed_price
  )
  select
    record_sale.brand_id, record_sale.sale_id, sold.line_number, sold.unit, sold.product_item_id,
    sold.quantity, sold.price, sold.listed_price
  from private.read_sold_lines(record_sale.brand_id, record_sale.lines) as sold;

  perform private.add_stock_movements(
    record_sale.brand_id,
    'sale',
    record_sale.sale_id,
    new_number,
    (
      select jsonb_agg(jsonb_build_object(
        'product_item_id', items.product_item_id,
        'location_id', record_sale.location_id,
        'quantity', -items.quantity
      ))
      from public.sale_items as items
      where items.sale_id = record_sale.sale_id
    )
  );
  perform private.move_cash(
    record_sale.brand_id, account_id, to_pay, (now() at time zone 'Asia/Jakarta')::date,
    new_number, 'sale', record_sale.sale_id
  );
  perform private.finish_draft(record_sale.draft_id, record_sale.editing_key);
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.list_customers(
    uuid, text, public.customer_channel[], text[], public.master_status[], boolean, public.customer_sort, uuid, integer
  ),
  public.find_customers(uuid, text),
  public.get_customer(uuid),
  public.list_customer_purchases(
    uuid, text, public.customer_purchase_kind[], boolean, public.transaction_status[], date, date,
    public.customer_purchase_sort, uuid, integer
  ),
  public.save_customer(uuid, uuid, text, text, text, uuid, uuid),
  public.set_customer_archived(uuid, boolean),
  public.merge_customers(uuid, uuid),
  public.separate_customer(uuid),
  public.save_sales_order(
    uuid, uuid, public.sales_order_kind, uuid, date, jsonb, bigint, uuid, text, text, text,
    bigint, bigint, text, uuid, uuid, uuid, uuid
  ),
  public.record_sale(
    uuid, uuid, uuid, jsonb, public.payment_method, bigint, bigint, text, uuid, text, uuid, uuid
  )
to authenticated;
