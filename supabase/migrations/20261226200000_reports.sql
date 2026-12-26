create type public.report_kind as enum (
  'sales', 'profit', 'stock', 'production', 'wages', 'cash', 'materials', 'rejects'
);
create type public.report_grouping as enum (
  'day', 'month', 'place', 'model', 'document', 'stage', 'worker', 'payday', 'advance', 'category', 'account',
  'fabric', 'supply', 'reason', 'supplier'
);

create type private.report_row as (
  id text,
  name text,
  detail text,
  day date,
  tag text,
  record_kind text,
  record_id uuid,
  amounts jsonb
);

create function private.require_grouping(counted_by public.report_grouping, known public.report_grouping[]) returns void
language plpgsql immutable set search_path = ''
as $$
begin
  if require_grouping.counted_by is null or require_grouping.counted_by <> all (require_grouping.known) then
    raise exception 'This report is not counted that way' using errcode = '22023';
  end if;
end
$$;

create function private.is_day_within(day date, from_day date, until_day date) returns boolean
language sql immutable set search_path = ''
as $$
  select (is_day_within.from_day is null or is_day_within.day >= is_day_within.from_day)
    and (is_day_within.until_day is null or is_day_within.day <= is_day_within.until_day)
$$;

create function private.sale_facts(brand_id uuid, from_day date, until_day date) returns table (
  record_kind text,
  record_id uuid,
  document_number text,
  customer_name text,
  day date,
  location_id uuid,
  product_model_id uuid,
  quantity integer,
  gross bigint,
  amount bigint,
  shipping bigint
)
language sql stable set search_path = ''
as $$
  with documents as (
    select
      'sale' as record_kind, sales.id, sales.document_number, sales.customer_name,
      (sales.created_at at time zone 'Asia/Jakarta')::date as day, sales.location_id,
      sales.total as net, 0::bigint as discount, 0::bigint as shipping, 1 as direction
    from public.sales
    where sales.brand_id = sale_facts.brand_id and sales.voided_at is null
    union all
    select
      'sales_return', returned.id, returned.document_number, sales.customer_name,
      (returned.created_at at time zone 'Asia/Jakarta')::date, returned.location_id,
      returned.total, 0, 0, -1
    from public.sales_returns as returned
    join public.sales on sales.id = returned.sale_id
    where returned.brand_id = sale_facts.brand_id and returned.voided_at is null
    union all
    select
      'sales_order', orders.id, orders.document_number, orders.customer_name,
      (orders.sent_at at time zone 'Asia/Jakarta')::date, orders.location_id,
      null, orders.discount, orders.shipping_fee, 1
    from public.sales_orders as orders
    where orders.brand_id = sale_facts.brand_id and orders.voided_at is null and orders.sent_at is not null
  ), kept as (
    select * from documents
    where private.is_day_within(documents.day, sale_facts.from_day, sale_facts.until_day)
  ), lines as (
    select kept.*, sold.id as line_id, sold.product_item_id, sold.quantity, sold.quantity * sold.price as gross
    from kept
    join public.sale_items as sold on sold.sale_id = kept.id
    where kept.record_kind = 'sale'
    union all
    select kept.*, back.id, sold.product_item_id, back.quantity, back.quantity * sold.price
    from kept
    join public.sales_return_items as back on back.sales_return_id = kept.id
    join public.sale_items as sold on sold.id = back.sale_item_id
    where kept.record_kind = 'sales_return'
    union all
    select kept.*, ordered.id, ordered.product_item_id, ordered.quantity, ordered.quantity * ordered.price
    from kept
    join public.sales_order_items as ordered on ordered.sales_order_id = kept.id
    where kept.record_kind = 'sales_order'
  ), running as (
    select
      lines.*,
      sum(lines.gross) over whole as whole_gross,
      sum(lines.gross) over (partition by lines.id order by lines.line_id) as gross_so_far,
      row_number() over (partition by lines.id order by lines.line_id) as place
    from lines
    window whole as (partition by lines.id)
  ), shared as (
    select running.*, coalesce(running.net, running.whole_gross - running.discount)::numeric as whole_net
    from running
  )
  select
    shared.record_kind,
    shared.id,
    shared.document_number,
    shared.customer_name,
    shared.day,
    shared.location_id,
    items.product_model_id,
    (shared.direction * shared.quantity)::integer,
    (shared.direction * shared.gross)::bigint,
    (shared.direction * (
      round(shared.whole_net * shared.gross_so_far / shared.whole_gross)
      - round(shared.whole_net * (shared.gross_so_far - shared.gross) / shared.whole_gross)
    ))::bigint,
    case when shared.place = 1 then shared.shipping else 0 end
  from shared
  join public.product_items as items on items.id = shared.product_item_id
$$;

create function private.sales_report(
  brand_id uuid,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
begin
  perform private.require_brand(sales_report.brand_id, '{finance}');
  perform private.require_grouping(sales_report.counted_by, '{day,month,place,model,document}');

  return query
  with facts as (
    select
      sold.*,
      models.code,
      locations.name as location_name,
      case sales_report.counted_by
        when 'day' then sold.day::text
        when 'month' then to_char(sold.day, 'YYYY-MM')
        when 'place' then sold.location_id::text
        when 'model' then sold.product_model_id::text
        else sold.record_id::text
      end as group_id
    from private.sale_facts(sales_report.brand_id, sales_report.from_day, sales_report.until_day) as sold
    join public.product_models as models on models.id = sold.product_model_id
    join public.locations on locations.id = sold.location_id
    where concat_ws(' ', models.code, locations.name, sold.customer_name, sold.document_number)
        ilike private.search_pattern(sales_report.search)
      and (cardinality(place_ids) = 0 or sold.location_id = any (place_ids))
      and (of_id is null or of_id in (sold.product_model_id, sold.location_id))
  )
  select
    facts.group_id,
    case sales_report.counted_by
      when 'place' then min(facts.location_name)
      when 'model' then min(facts.code)
      when 'document' then min(facts.document_number)
    end,
    case sales_report.counted_by
      when 'model' then private.period_label(facts.group_id::uuid)
      when 'document' then concat_ws(' · ', min(facts.location_name), min(facts.customer_name))
    end,
    case sales_report.counted_by
      when 'day' then min(facts.day)
      when 'month' then date_trunc('month', min(facts.day))::date
      when 'document' then min(facts.day)
    end,
    null::text,
    case when sales_report.counted_by = 'document' then min(facts.record_kind) end,
    case when sales_report.counted_by in ('place', 'model', 'document') then facts.group_id::uuid end,
    jsonb_build_object(
      'documents', count(distinct facts.record_id),
      'quantity', sum(facts.quantity),
      'gross', sum(facts.gross),
      'discount', sum(facts.gross - facts.amount),
      'amount', sum(facts.amount),
      'shipping', case
        when sales_report.counted_by <> 'model' and of_id is null and sales_report.search = '' then sum(facts.shipping)
      end
    )
  from facts
  group by facts.group_id;
end
$$;

create function private.profit_report(
  brand_id uuid,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
declare
  is_whole boolean := counted_by <> 'model' and search = '' and cardinality(place_ids) = 0 and of_id is null;
begin
  perform private.require_brand(profit_report.brand_id, '{finance}');
  if not private.holds_permission(profit_report.brand_id, 'view_cost') then
    raise exception 'Costs are closed' using errcode = '42501';
  end if;
  perform private.require_grouping(profit_report.counted_by, '{day,month,model}');

  return query
  with costs as materialized (
    select
      costs.product_model_id, costs.unit_cost, costs.is_final,
      costs.unit_cost is not null and costs.fabric_cost > 0 as is_costed
    from private.product_model_costs as costs
    where costs.brand_id = profit_report.brand_id
  ), facts as (
    select
      sold.day, sold.product_model_id, models.code, sold.quantity, sold.amount,
      sold.quantity * costs.unit_cost as cost, costs.unit_cost, costs.is_final,
      coalesce(costs.is_costed, false) as is_costed, sold.shipping, 0::bigint as expenses
    from private.sale_facts(profit_report.brand_id, profit_report.from_day, profit_report.until_day) as sold
    join public.product_models as models on models.id = sold.product_model_id
    left join costs on costs.product_model_id = sold.product_model_id
    where models.code ilike private.search_pattern(profit_report.search)
      and (cardinality(place_ids) = 0 or sold.location_id = any (place_ids))
      and (of_id is null or of_id in (sold.product_model_id, sold.location_id))
    union all
    select
      flows.occurred_on, null, null, 0, 0, 0, 0, null, true, 0, -flows.amount
    from private.cash_flows as flows
    join public.cash_categories as categories on categories.id = flows.cash_category_id
    where is_whole
      and flows.brand_id = profit_report.brand_id
      and categories.is_business_expense
      and flows.source_type <> all (private.hidden_money_sources(profit_report.brand_id))
      and private.is_day_within(flows.occurred_on, profit_report.from_day, profit_report.until_day)
  ), grouped as (
    select
      case profit_report.counted_by
        when 'day' then facts.day::text
        when 'month' then to_char(facts.day, 'YYYY-MM')
        else facts.product_model_id::text
      end as group_id,
      min(facts.code) as code,
      min(facts.day) as first_day,
      bool_and(facts.is_final) as is_final,
      min(facts.unit_cost) as unit_cost,
      sum(facts.quantity) as quantity,
      coalesce(sum(facts.quantity) filter (where not facts.is_costed), 0) as uncosted,
      bool_and(facts.is_costed) as is_costed,
      sum(facts.amount) as amount,
      sum(facts.cost) as cost,
      sum(facts.amount) - coalesce(sum(facts.cost), 0) as gross_profit,
      sum(facts.shipping) as shipping,
      sum(facts.expenses) as expenses
    from facts
    group by 1
  )
  select
    grouped.group_id,
    case when profit_report.counted_by = 'model' then grouped.code end,
    case when profit_report.counted_by = 'model' then private.period_label(grouped.group_id::uuid) end,
    case profit_report.counted_by
      when 'day' then grouped.first_day
      when 'month' then date_trunc('month', grouped.first_day)::date
    end,
    case when profit_report.counted_by = 'model' then
      case when not grouped.is_costed then 'missing' when grouped.is_final then 'final' else 'provisional' end
    end,
    null::text,
    case when profit_report.counted_by = 'model' then grouped.group_id::uuid end,
    jsonb_build_object(
      'quantity', grouped.quantity,
      'uncosted', grouped.uncosted,
      'amount', grouped.amount,
      'unit_cost', case when profit_report.counted_by = 'model' then grouped.unit_cost end,
      'cost', grouped.cost,
      'gross_profit', grouped.gross_profit,
      'margin', case when grouped.amount > 0 then round(100 * grouped.gross_profit / grouped.amount, 1) end,
      'shipping', case when is_whole then grouped.shipping end,
      'expenses', case when is_whole then grouped.expenses end,
      'net_profit', case when is_whole then grouped.gross_profit + grouped.shipping - grouped.expenses end
    )
  from grouped;
end
$$;

create function private.stock_report(
  brand_id uuid,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
#variable_conflict use_column
declare
  shows_cost boolean := coalesce(private.holds_permission(stock_report.brand_id, 'view_cost'), false);
begin
  perform private.require_brand(stock_report.brand_id, '{finance}');
  perform private.require_grouping(stock_report.counted_by, '{place,model}');

  return query
  with moved as (
    select
      movements.product_item_id,
      movements.location_id,
      movements.quantity,
      (movements.created_at at time zone 'Asia/Jakarta')::date as day,
      (movements.quantity > 0) = (movements.reversed_movement_id is null) as comes_in
    from public.stock_movements as movements
    where movements.brand_id = stock_report.brand_id
      and (cardinality(place_ids) = 0 or movements.location_id = any (place_ids))
  ), balances as (
    select
      moved.product_item_id,
      moved.location_id,
      coalesce(sum(moved.quantity) filter (where moved.day < stock_report.from_day), 0) as opening,
      coalesce(sum(moved.quantity) filter (
        where moved.comes_in and private.is_day_within(moved.day, stock_report.from_day, null)
      ), 0) as came_in,
      coalesce(-sum(moved.quantity) filter (
        where not moved.comes_in and private.is_day_within(moved.day, stock_report.from_day, null)
      ), 0) as went_out,
      sum(moved.quantity) as closing
    from moved
    where private.is_day_within(moved.day, null, stock_report.until_day)
    group by moved.product_item_id, moved.location_id
  ), costs as materialized (
    select costs.product_model_id, costs.unit_cost
    from private.product_model_costs as costs
    where shows_cost and costs.brand_id = stock_report.brand_id
  ), valued as (
    select
      balances.*,
      models.id as product_model_id,
      models.code,
      locations.name as location_name,
      balances.closing * prices.price as price_value,
      balances.closing * costs.unit_cost as cost_value,
      case when stock_report.counted_by = 'place' then balances.location_id else models.id end as group_id
    from balances
    join public.product_items as items on items.id = balances.product_item_id
    join public.product_models as models on models.id = items.product_model_id
    join public.locations on locations.id = balances.location_id
    left join public.product_prices as prices
      on prices.product_model_id = models.id and prices.size_id = items.size_id
    left join costs on costs.product_model_id = models.id
    where concat_ws(' ', models.code, locations.name) ilike private.search_pattern(stock_report.search)
      and (of_id is null or of_id in (models.id, balances.location_id))
  )
  select
    valued.group_id::text,
    case when stock_report.counted_by = 'place' then min(valued.location_name) else min(valued.code) end,
    case when stock_report.counted_by = 'model' then private.period_label(valued.group_id) end,
    null::date,
    null::text,
    null::text,
    valued.group_id,
    jsonb_build_object(
      'opening', sum(valued.opening),
      'came_in', sum(valued.came_in),
      'went_out', sum(valued.went_out),
      'closing', sum(valued.closing),
      'price_value', coalesce(sum(valued.price_value), 0),
      'cost_value', case when shows_cost then coalesce(sum(valued.cost_value), 0) end
    )
  from valued
  group by valued.group_id
  having sum(valued.opening) <> 0 or sum(valued.closing) <> 0 or sum(valued.came_in) <> 0 or sum(valued.went_out) <> 0;
end
$$;

create function private.report_rows(
  brand_id uuid,
  report public.report_kind,
  counted_by public.report_grouping,
  search text,
  from_day date,
  until_day date,
  place_ids uuid[],
  of_id uuid
) returns setof private.report_row
language plpgsql stable set search_path = ''
as $$
begin
  case report_rows.report
    when 'sales' then
      return query select * from private.sales_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'profit' then
      return query select * from private.profit_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    when 'stock' then
      return query select * from private.stock_report(
        report_rows.brand_id, report_rows.counted_by, report_rows.search, report_rows.from_day, report_rows.until_day,
        report_rows.place_ids, report_rows.of_id
      );
    else
      raise exception 'This report does not exist yet' using errcode = '22023';
  end case;
end
$$;

create function public.get_report(
  brand_id uuid,
  report public.report_kind,
  counted_by public.report_grouping,
  search text default '',
  from_day date default null,
  until_day date default null,
  only_place_ids uuid[] default '{}',
  of_id uuid default null,
  sort text default 'newest',
  after_id text default null,
  page_size integer default 30
) returns table (
  id text,
  name text,
  detail text,
  day date,
  tag text,
  record_kind text,
  record_id uuid,
  amounts jsonb,
  totals jsonb
)
language plpgsql stable security definer set search_path = ''
as $$
#variable_conflict use_column
begin
  return query
  with counted as materialized (
    select * from private.report_rows(
      get_report.brand_id, get_report.report, get_report.counted_by, trim(coalesce(get_report.search, '')),
      get_report.from_day, get_report.until_day, coalesce(get_report.only_place_ids, '{}'), get_report.of_id
    )
  ), summed as (
    select jsonb_object_agg(sums.key, sums.amount) as totals
    from (
      select amount.key, sum(amount.value::numeric) as amount
      from counted
      cross join jsonb_each_text(counted.amounts) as amount (key, value)
      group by amount.key
    ) as sums
  ), placed as (
    select
      counted.*,
      row_number() over (order by
        case sort
          when 'newest' then -extract(epoch from counted.day)
          when 'oldest' then extract(epoch from counted.day)
          when 'name' then null
          else -(counted.amounts ->> sort)::numeric
        end,
        lower(counted.name),
        counted.id
      ) as place
    from counted
  )
  select
    placed.id, placed.name, nullif(placed.detail, ''), placed.day, placed.tag, placed.record_kind, placed.record_id,
    placed.amounts, summed.totals
  from placed
  cross join summed
  where after_id is null
    or placed.place > (select last_seen.place from placed as last_seen where last_seen.id = after_id)
  order by placed.place
  limit least(greatest(page_size, 1), 100);
end
$$;

revoke execute on all functions in schema private from public, anon;
revoke execute on function
  private.require_grouping(public.report_grouping, public.report_grouping[]),
  private.is_day_within(date, date, date),
  private.sale_facts(uuid, date, date),
  private.sales_report(uuid, public.report_grouping, text, date, date, uuid[], uuid),
  private.profit_report(uuid, public.report_grouping, text, date, date, uuid[], uuid),
  private.stock_report(uuid, public.report_grouping, text, date, date, uuid[], uuid),
  private.report_rows(uuid, public.report_kind, public.report_grouping, text, date, date, uuid[], uuid)
from authenticated;
grant execute on function public.get_report(
  uuid, public.report_kind, public.report_grouping, text, date, date, uuid[], uuid, text, text, integer
) to authenticated;
