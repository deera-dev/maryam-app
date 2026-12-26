create function private.store_drawer(brand_id uuid, location_id uuid) returns uuid
language sql stable set search_path = ''
as $$
  select accounts.id from public.cash_accounts as accounts
  where accounts.brand_id = store_drawer.brand_id
    and accounts.location_id = store_drawer.location_id
    and accounts.kind = 'cash_drawer'
    and accounts.archived_at is null
  order by accounts.created_at, accounts.id
  limit 1
$$;

create function private.store_bank_account(
  brand_id uuid, location_id uuid, method public.payment_method
) returns uuid
language sql stable set search_path = ''
as $$
  with banks as (
    select accounts.id from public.cash_accounts as accounts
    where accounts.brand_id = store_bank_account.brand_id
      and accounts.kind = 'bank_account'
      and accounts.archived_at is null
  )
  select coalesce(
    (
      select banks.id from public.store_accounts as chosen
      join banks on banks.id = case store_bank_account.method
        when 'qris' then chosen.qris_account_id
        else chosen.transfer_account_id
      end
      where chosen.location_id = store_bank_account.location_id
    ),
    (select banks.id from banks where (select count(*) from banks) = 1)
  )
$$;

create function private.require_payment_account(
  brand_id uuid, location_id uuid, method public.payment_method
) returns uuid
language plpgsql stable set search_path = ''
as $$
declare
  account_id uuid;
begin
  if require_payment_account.method = 'cash' then
    account_id := private.store_drawer(require_payment_account.brand_id, require_payment_account.location_id);
    if account_id is null then
      raise exception 'This store has no cash drawer yet' using errcode = 'SA004';
    end if;
  else
    account_id := private.store_bank_account(
      require_payment_account.brand_id, require_payment_account.location_id, require_payment_account.method
    );
    if account_id is null then
      raise exception 'This store has no bank account for this payment yet' using errcode = 'SA005';
    end if;
  end if;
  return account_id;
end
$$;

create function private.require_seller(brand_id uuid, location_id uuid) returns void
language plpgsql stable set search_path = ''
as $$
begin
  if private.sells_at(require_seller.brand_id, require_seller.location_id) is not true then
    raise exception 'Someone else sells at this store' using errcode = '42501';
  end if;
end
$$;

create function private.typed_sold_lines(brand_id uuid, lines jsonb) returns table (
  line_number integer,
  unit public.sale_unit,
  product_item_id uuid,
  product_model_id uuid,
  size_id uuid,
  quantity integer,
  price bigint
)
language sql stable set search_path = ''
as $$
  select
    entry.place::integer,
    line.unit,
    items.id,
    items.product_model_id,
    items.size_id,
    piece.quantity,
    line.price
  from jsonb_array_elements(typed_sold_lines.lines) with ordinality as entry (content, place)
  cross join lateral jsonb_to_record(entry.content) as line (unit public.sale_unit, price bigint, items jsonb)
  left join lateral jsonb_to_recordset(line.items) as piece (product_item_id uuid, quantity integer) on true
  left join public.product_items as items
    on items.id = piece.product_item_id and items.brand_id = typed_sold_lines.brand_id
$$;

create function private.read_sold_lines(brand_id uuid, lines jsonb) returns table (
  line_number integer,
  unit public.sale_unit,
  product_item_id uuid,
  quantity integer,
  price bigint,
  listed_price bigint
)
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
begin
  if read_sold_lines.lines is null
    or jsonb_array_length(read_sold_lines.lines) = 0
    or exists (
      select from private.typed_sold_lines(read_sold_lines.brand_id, read_sold_lines.lines) as typed
      where typed.quantity is null or typed.quantity <= 0
    )
  then
    raise exception 'Every line needs a quantity' using errcode = 'SA001';
  end if;
  if exists (
    select from private.typed_sold_lines(read_sold_lines.brand_id, read_sold_lines.lines) as typed
    where typed.price is null or typed.price <= 0
  ) then
    raise exception 'Every line needs a price' using errcode = 'SA002';
  end if;
  if exists (
    select from private.typed_sold_lines(read_sold_lines.brand_id, read_sold_lines.lines) as typed
    where typed.product_item_id is null
  ) then
    raise exception 'These goods belong to another brand' using errcode = '42501';
  end if;
  if exists (
    select from private.typed_sold_lines(read_sold_lines.brand_id, read_sold_lines.lines) as typed
    group by typed.line_number, typed.unit
    having typed.unit is null
      or count(distinct (typed.product_model_id, typed.size_id)) > 1
      or count(distinct typed.product_item_id) < count(*)
      or (typed.unit = 'color_set' and min(typed.quantity) < max(typed.quantity))
  ) then
    raise exception 'A line is one model in one size, and a set has as many of every color' using errcode = 'SA003';
  end if;

  return query
  select
    typed.line_number, typed.unit, typed.product_item_id, typed.quantity, typed.price, prices.price
  from private.typed_sold_lines(read_sold_lines.brand_id, read_sold_lines.lines) as typed
  left join public.product_prices as prices
    on prices.product_model_id = typed.product_model_id and prices.size_id = typed.size_id;
end
$$;

create type public.sellable_sort as enum ('best_selling', 'newest', 'code');

create function private.sellable_sizes(product_model_id uuid, location_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(size.value order by size.size_order, size.size_name), '[]')
  from (
    select
      items.size_name,
      items.size_order,
      jsonb_build_object(
        'id', items.size_id,
        'name', items.size_name,
        'price', (
          select prices.price from public.product_prices as prices
          where prices.product_model_id = sellable_sizes.product_model_id and prices.size_id = items.size_id
        ),
        'quantity', sum(coalesce(balances.quantity, 0)),
        'set_count', min(coalesce(balances.quantity, 0)),
        'colors', jsonb_agg(
          jsonb_build_object(
            'id', items.id, 'name', items.color_name, 'quantity', coalesce(balances.quantity, 0)
          )
          order by items.color_order
        )
      ) as value
    from private.product_item_names as items
    left join private.stock_balances as balances
      on balances.product_item_id = items.id and balances.location_id = sellable_sizes.location_id
    where items.product_model_id = sellable_sizes.product_model_id
    group by items.size_id, items.size_name, items.size_order
  ) as size
$$;

create function public.list_sellable_models(
  brand_id uuid,
  location_id uuid,
  search text default '',
  only_size_ids uuid[] default '{}',
  only_color_ids uuid[] default '{}',
  sort public.sellable_sort default 'best_selling',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  code text,
  period_label text,
  photo_path text,
  sold_today integer,
  sizes jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_sellable_models.search);
  squeezed text := private.search_pattern(regexp_replace(list_sellable_models.search, '[^[:alnum:]]', '', 'g'));
begin
  perform private.require_brand(list_sellable_models.brand_id, '{distribution,cashier}');

  return query
  with held as (
    select
      items.product_model_id,
      bool_or(
        (cardinality(only_size_ids) = 0 or items.size_id = any (only_size_ids))
        and (cardinality(only_color_ids) = 0 or items.color_id = any (only_color_ids))
      ) as is_wanted,
      bool_or(items.plain_color_name ilike pattern) as has_color
    from private.stock_balances as balances
    join private.product_item_names as items on items.id = balances.product_item_id
    where balances.brand_id = list_sellable_models.brand_id
      and balances.location_id = list_sellable_models.location_id
      and balances.quantity > 0
    group by items.product_model_id
  ), sold as (
    select items.product_model_id, sum(lines.quantity)::integer as quantity
    from public.sales
    join public.sale_items as lines on lines.sale_id = sales.id
    join public.product_items as items on items.id = lines.product_item_id
    where sales.brand_id = list_sellable_models.brand_id
      and sales.location_id = list_sellable_models.location_id
      and sales.voided_at is null
      and sales.created_at >= (now() at time zone 'Asia/Jakarta')::date::timestamp at time zone 'Asia/Jakarta'
    group by items.product_model_id
  ), sorted as (
    select
      models.id,
      models.code,
      models.photo_path,
      coalesce(sold.quantity, 0) as sold_today,
      case when sort = 'best_selling' then -coalesce(sold.quantity, 0) else 0 end as sold_key,
      case when sort = 'code' then 0 else -extract(epoch from models.cut_on) end as time_key
    from held
    join public.product_models as models on models.id = held.product_model_id
    left join sold on sold.product_model_id = models.id
    where held.is_wanted
      and models.voided_at is null
      and (
        models.code ilike pattern
        or regexp_replace(models.code, '[^[:alnum:]]', '', 'g') ilike squeezed
        or held.has_color
      )
  )
  select
    sorted.id,
    sorted.code,
    private.period_label(sorted.id),
    sorted.photo_path,
    sorted.sold_today,
    private.sellable_sizes(sorted.id, list_sellable_models.location_id)
  from sorted
  where after_id is null
    or (sorted.sold_key, sorted.time_key, sorted.code, sorted.id) > (
      select last_seen.sold_key, last_seen.time_key, last_seen.code, last_seen.id
      from sorted as last_seen where last_seen.id = after_id
    )
  order by sorted.sold_key, sorted.time_key, sorted.code, sorted.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function public.save_store_accounts(
  location_id uuid,
  transfer_account_id uuid default null,
  qris_account_id uuid default null,
  draft_id uuid default null,
  editing_key uuid default null
) returns void
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  store public.locations;
begin
  select * into store from public.locations where locations.id = save_store_accounts.location_id;
  perform private.require_brand(store.brand_id, '{}');
  if store.kind <> 'store' then
    raise exception 'Only a store takes payments' using errcode = 'ST007';
  end if;
  if exists (
    select from unnest(array[save_store_accounts.transfer_account_id, save_store_accounts.qris_account_id])
      as chosen (id)
    left join public.cash_accounts as accounts
      on accounts.id = chosen.id and accounts.brand_id = store.brand_id and accounts.kind = 'bank_account'
    where chosen.id is not null and accounts.id is null
  ) then
    raise exception 'Transfers go to a bank account of this brand' using errcode = '42501';
  end if;

  insert into public.store_accounts (brand_id, location_id, transfer_account_id, qris_account_id)
  values (
    store.brand_id, store.id, save_store_accounts.transfer_account_id, save_store_accounts.qris_account_id
  )
  on conflict (location_id) do update
  set transfer_account_id = excluded.transfer_account_id, qris_account_id = excluded.qris_account_id;

  perform private.finish_draft(save_store_accounts.draft_id, save_store_accounts.editing_key);
end
$$;

create function public.record_sale(
  sale_id uuid,
  brand_id uuid,
  location_id uuid,
  lines jsonb,
  payment_method public.payment_method,
  discount bigint default 0,
  cash_received bigint default null,
  customer_name text default null,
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
  new_number := private.next_document_number(record_sale.brand_id, 'receipt');
  insert into public.sales (
    id, brand_id, location_id, document_number, customer_name, payment_method, cash_account_id,
    subtotal, discount, cash_received
  ) values (
    record_sale.sale_id,
    record_sale.brand_id,
    record_sale.location_id,
    new_number,
    private.clean_text(record_sale.customer_name),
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

create function private.lock_sale(sale_id uuid) returns public.sales
language plpgsql set search_path = ''
as $$
declare
  sale public.sales;
begin
  select * into sale from public.sales where sales.id = lock_sale.sale_id for no key update;
  perform private.require_brand(sale.brand_id, '{cashier}');
  perform private.require_seller(sale.brand_id, sale.location_id);
  if sale.voided_at is not null then
    raise exception 'This sale was already voided' using errcode = 'SA008';
  end if;
  return sale;
end
$$;

create function private.has_returns(sale_id uuid) returns boolean
language sql stable set search_path = ''
as $$
  select exists (
    select from public.sales_returns as returns
    where returns.sale_id = has_returns.sale_id and returns.voided_at is null
  )
$$;

create function public.void_sale(sale_id uuid, reason text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  sale public.sales := private.lock_sale(void_sale.sale_id);
  given_reason text;
begin
  if private.has_returns(sale.id) then
    raise exception 'Some of these goods were already returned' using errcode = 'SA009';
  end if;
  given_reason := private.require_void(sale.brand_id, sale.created_by, sale.created_at, void_sale.reason);
  perform private.reverse_stock_movements('sale', sale.id);
  perform private.reverse_cash('sale', sale.id);
  update public.sales as current_sale set
    voided_at = now(),
    voided_by = private.current_staff_id(),
    void_reason = given_reason
  where current_sale.id = sale.id;
end
$$;

create type public.sale_status as enum ('paid', 'returned', 'voided');
create type public.sale_sort as enum ('newest', 'oldest', 'total');

create function private.sale_status(sale public.sales) returns public.sale_status
language sql stable set search_path = ''
as $$
  select (case
    when sale.voided_at is not null then 'voided'
    when private.has_returns(sale.id) then 'returned'
    else 'paid'
  end)::public.sale_status
$$;

create function public.list_sales(
  brand_id uuid,
  search text default '',
  only_location_ids uuid[] default '{}',
  only_staff_ids uuid[] default '{}',
  only_methods public.payment_method[] default '{}',
  only_units public.sale_unit[] default '{}',
  only_statuses public.sale_status[] default '{}',
  sold_from date default null,
  sold_until date default null,
  sort public.sale_sort default 'newest',
  after_id uuid default null,
  page_size integer default 30
) returns table (
  id uuid,
  document_number text,
  location_name text,
  customer_name text,
  payment_method public.payment_method,
  status public.sale_status,
  pieces integer,
  total bigint,
  created_at timestamptz,
  created_by_name text
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  pattern text := private.search_pattern(list_sales.search);
begin
  perform private.require_brand(list_sales.brand_id, '{cashier,finance}');

  return query
  with shown as (
    select
      sales.*,
      private.sale_status(sales) as status,
      case sort when 'total' then -sales.total else 0 end as number_key,
      case sort when 'oldest' then 1 else -1 end * extract(epoch from sales.created_at) as time_key
    from public.sales
    where sales.brand_id = list_sales.brand_id
      and sales.location_id in (select private.sale_location_ids())
      and (cardinality(only_location_ids) = 0 or sales.location_id = any (only_location_ids))
      and (cardinality(only_staff_ids) = 0 or sales.created_by = any (only_staff_ids))
      and (cardinality(only_methods) = 0 or sales.payment_method = any (only_methods))
      and (cardinality(only_units) = 0 or exists (
        select from public.sale_items as lines
        where lines.sale_id = sales.id and lines.unit = any (only_units)
      ))
      and (sold_from is null or sales.created_at >= sold_from::timestamp at time zone 'Asia/Jakarta')
      and (sold_until is null or sales.created_at < (sold_until + 1)::timestamp at time zone 'Asia/Jakarta')
      and (
        sales.document_number ilike pattern
        or sales.customer_name ilike pattern
        or exists (
          select from public.sale_items as lines
          join public.product_items as items on items.id = lines.product_item_id
          join public.product_models as models on models.id = items.product_model_id
          where lines.sale_id = sales.id and models.code ilike pattern
        )
      )
  )
  select
    shown.id,
    shown.document_number,
    (select locations.name from public.locations where locations.id = shown.location_id),
    shown.customer_name,
    shown.payment_method,
    shown.status,
    (select sum(lines.quantity)::integer from public.sale_items as lines where lines.sale_id = shown.id),
    shown.total,
    shown.created_at,
    private.staff_name(shown.created_by)
  from shown
  where case
      when cardinality(only_statuses) = 0 then shown.status <> 'voided'
      else shown.status = any (only_statuses)
    end
    and (
      after_id is null
      or (shown.number_key, shown.time_key, shown.id) > (
        select last_seen.number_key, last_seen.time_key, last_seen.id
        from shown as last_seen where last_seen.id = after_id
      )
    )
  order by shown.number_key, shown.time_key, shown.id
  limit least(greatest(page_size, 1), 100);
end
$$;

create function private.returned_quantity(sale_item_id uuid) returns integer
language sql stable set search_path = ''
as $$
  select coalesce(sum(lines.quantity), 0)::integer
  from public.sales_return_items as lines
  join public.sales_returns as returns on returns.id = lines.sales_return_id
  where lines.sale_item_id = returned_quantity.sale_item_id and returns.voided_at is null
$$;

create function private.sale_lines(sale_id uuid) returns jsonb
language sql stable set search_path = ''
as $$
  select coalesce(jsonb_agg(line.value order by line.line_number), '[]')
  from (
    select
      lines.line_number,
      jsonb_build_object(
        'line_number', lines.line_number,
        'unit', lines.unit,
        'code', models.code,
        'period_label', (
          select right(periods.name, 2) from public.fiscal_periods as periods where periods.id = models.fiscal_period_id
        ),
        'size_name', names.size_name,
        'price', lines.price,
        'listed_price', lines.listed_price,
        'quantity', sum(lines.quantity),
        'set_count', case when lines.unit = 'color_set' then min(lines.quantity) end,
        'amount', sum(lines.quantity * lines.price),
        'items', jsonb_agg(
          jsonb_build_object(
            'id', lines.id,
            'color_name', names.color_name,
            'plain_color_name', names.plain_color_name,
            'quantity', lines.quantity,
            'returned', private.returned_quantity(lines.id)
          )
          order by names.color_order
        )
      ) as value
    from public.sale_items as lines
    join private.product_item_names as names on names.id = lines.product_item_id
    join public.product_models as models on models.id = names.product_model_id
    where lines.sale_id = sale_lines.sale_id
    group by lines.line_number, lines.unit, models.id, names.size_name, lines.price, lines.listed_price
  ) as line
$$;

create function public.get_sale(sale_id uuid) returns table (
  id uuid,
  document_number text,
  location_id uuid,
  location_name text,
  location_address text,
  customer_name text,
  payment_method public.payment_method,
  account_name text,
  subtotal bigint,
  discount bigint,
  total bigint,
  cash_received bigint,
  change bigint,
  status public.sale_status,
  created_at timestamptz,
  created_by_name text,
  voided_at timestamptz,
  voided_by_name text,
  void_reason text,
  can_return boolean,
  can_void boolean,
  own_void_until timestamptz,
  lines jsonb,
  returns jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  sale public.sales;
  current_status public.sale_status;
  own_until timestamptz;
  is_seller boolean;
begin
  select * into sale from public.sales
  where sales.id = get_sale.sale_id and sales.location_id in (select private.sale_location_ids());
  if sale.id is null then
    return;
  end if;
  current_status := private.sale_status(sale);
  own_until := private.own_void_until(sale.created_by, sale.created_at);
  is_seller := private.sells_at(sale.brand_id, sale.location_id);

  return query select
    sale.id,
    sale.document_number,
    store.id,
    store.name,
    store.address,
    sale.customer_name,
    sale.payment_method,
    (select accounts.name from public.cash_accounts as accounts where accounts.id = sale.cash_account_id),
    sale.subtotal,
    sale.discount,
    sale.total,
    sale.cash_received,
    sale.cash_received - sale.total,
    current_status,
    sale.created_at,
    private.staff_name(sale.created_by),
    sale.voided_at,
    private.staff_name(sale.voided_by),
    sale.void_reason,
    is_seller and current_status <> 'voided' and exists (
      select from public.sale_items as lines
      where lines.sale_id = sale.id and lines.quantity > private.returned_quantity(lines.id)
    ),
    is_seller and current_status = 'paid'
      and (own_until is not null or private.holds_permission(sale.brand_id, 'void_transaction')),
    case when current_status = 'paid' then own_until end,
    private.sale_lines(sale.id),
    (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', returned.id,
          'document_number', returned.document_number,
          'total', returned.total,
          'created_at', returned.created_at
        )
        order by returned.created_at
      ), '[]')
      from public.sales_returns as returned
      where returned.sale_id = sale.id and returned.voided_at is null
    )
  from public.locations as store
  where store.id = sale.location_id;
end
$$;

create function public.list_sale_staff(brand_id uuid) returns table (id uuid, name text)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(list_sale_staff.brand_id, '{cashier,finance}');
  return query
  select staff.id, private.staff_name(staff.id)
  from public.staff
  where staff.id in (
    select sales.created_by from public.sales
    where sales.brand_id = list_sale_staff.brand_id
      and sales.location_id in (select private.sale_location_ids())
  )
  order by 2;
end
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on function
  public.list_sellable_models(uuid, uuid, text, uuid[], uuid[], public.sellable_sort, uuid, integer),
  public.save_store_accounts(uuid, uuid, uuid, uuid, uuid),
  public.record_sale(
    uuid, uuid, uuid, jsonb, public.payment_method, bigint, bigint, text, uuid, uuid
  ),
  public.void_sale(uuid, text),
  public.list_sales(
    uuid, text, uuid[], uuid[], public.payment_method[], public.sale_unit[], public.sale_status[],
    date, date, public.sale_sort, uuid, integer
  ),
  public.get_sale(uuid),
  public.list_sale_staff(uuid)
to authenticated;
