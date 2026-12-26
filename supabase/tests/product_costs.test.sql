begin;
\ir fixtures/two_brands.psql
\ir fixtures/fabric_stock.psql
\ir fixtures/finishing.psql
select plan(21);

create function tests.costs() returns text language sql
as $$
  select concat_ws(' ', status, fabric_cost, sewing_cost, lining_cost, embroidery_cost, finishing_cost, '=', total_cost, 'each', unit_cost, 'lost', reject_loss)
  from public.get_product_costs(tests.id('model', 'one'))
$$;
create function tests.extra(basis text, lining bigint, embroidery bigint) returns void language sql
as $$ select public.save_product_costs(tests.id('model', 'one'), basis::public.cost_basis, lining, embroidery, ' By hand ') $$;
create function tests.example(pieces integer, rejected integer, total bigint) returns table (unit_cost bigint, reject_loss bigint)
language plpgsql security definer as $$
begin
  update public.cutting_results set quantity = pieces / 2 where product_model_id = tests.id('model', 'one');
  update public.sewing_cards set wage_rate = 1 where product_model_id = tests.id('model', 'one');
  update public.sewing_card_items set quantity = pieces / 4 where brand_id = tests.id('brand', 'a');
  update public.finishing_batch_items set quantity = pieces, received_quantity = case product_item_id
    when tests.item('black') then pieces / 2 else pieces / 2 - rejected end;
  update public.finishing_defects set quantity = rejected / 2;
  update public.product_model_costs set basis = 'total', embroidery_cost = 0, lining_cost = 0;
  update public.product_model_costs set lining_cost = total - (
    select costs.total_cost from private.product_model_costs as costs where costs.product_model_id = tests.id('model', 'one')
  );
  return query select costs.unit_cost, costs.reject_loss from private.product_model_costs as costs
  where costs.product_model_id = tests.id('model', 'one');
end
$$;
create function tests.found_names(search text) returns text[] language sql
as $$
  select array(select concat_ws(' ', found.kind, found.title) from public.search_everything(tests.id('brand', 'a'), search) as found)
$$;
grant execute on all functions in schema tests to authenticated;

select tests.sign_in_as('owner');
select is(
  tests.costs(), 'provisional 240000 40000 0 0 0 = 280000 each 14000 lost', 'sewing wages of every card join the fabric'
);
select tests.extra('per_piece', 1000, 500);
select is(
  tests.costs(), 'provisional 240000 40000 20000 10000 0 = 310000 each 15500 lost', 'lining and embroidery follow the cut pieces'
);
select tests.extra('total', 30000, 0);
select is(
  tests.costs(), 'provisional 240000 40000 30000 0 0 = 310000 each 15500 lost', 'or are one sum for the model'
);
select results_eq(
  $$ select typed ->> 'basis', typed ->> 'note' from public.get_product_costs(tests.id('model', 'one')) $$,
  $$ values ('total', 'By hand') $$, 'what was typed can be edited'
);
select throws_ok($$ select tests.extra('total', -1, 0) $$, '23514', null, 'a cost is never below zero');

select tests.sign_in_as('sewing');
select tests.inspect(2, 4, 3, 0);
select tests.sign_in_as('finisher');
select tests.work(tests.did('ironing', 'rina', 19));
select tests.found('rejected', 'white', 1, 'stain');
select tests.hand_over('one', 10, 8);
select tests.sign_in_as('keeper');
select tests.receive('one', 10, 8);
select tests.sign_in_as('owner');
select is(
  tests.costs(), 'provisional 240000 40000 30000 0 9500 = 319500 each 15975 lost', 'one piece is still to be inspected'
);
select tests.sign_in_as('sewing');
select tests.inspect(2, 0, 1, 0);
select tests.sign_in_as('finisher');
select tests.found('rejected', 'white', 1, 'crooked', 2);
select tests.sign_in_as('owner');
select is(
  tests.costs(), 'final 240000 40000 30000 0 9500 = 319500 each 17750 lost 1775', 'the cost is final once every piece passed or failed'
);
select results_eq(
  $$ select passed, rejected, reject_reasons -> 0 ->> 'name', finishing_tasks -> 0 ->> 'amount'
     from public.get_product_costs(tests.id('model', 'one')) $$,
  $$ values (18, 2, 'Crooked seam', '9500') $$, 'with its rejects and finishing tasks'
);
select results_eq(
  $$ select code, status::text, unit_cost, reject_loss, extra_cost from public.list_product_costs(tests.id('brand', 'a'), only_with_loss => true) $$,
  $$ values ('W-001-WLF', 'final', 17750::bigint, 1775::bigint, 30000::bigint) $$, 'the list shows the same'
);
select is_empty(
  $$ select id from public.list_product_costs(tests.id('brand', 'a'), only_statuses => '{provisional}') $$, 'and filters on it'
);
select results_eq(
  $$ select total_cost, unit_cost from public.get_product_model_cost(tests.id('model', 'one')) $$,
  $$ values (319500::bigint, 17750::bigint) $$, 'the short answer agrees'
);
select is(tests.found_names('SF-'), array['finishing_batch Warehouse'], 'a batch is found by its number');
select is(tests.found_names('ironing'), array['finishing_task Ironing'], 'a task by its name');

select tests.sign_in_as('admin_a');
select is_empty($$ select * from public.get_product_costs(tests.id('model', 'one')) $$, 'costs stay hidden without the permission');
select throws_ok($$ select * from public.list_product_costs(tests.id('brand', 'a')) $$, '42501', null, 'so does the list');
select throws_ok($$ select tests.extra('total', 1, 1) $$, '42501', null, 'and nobody types what they cannot see');
select throws_ok($$ select lining_cost from public.product_model_costs $$, '42501', null, 'the column is closed');
select tests.sign_in_as('admin_b');
select is_empty($$ select id from public.product_model_costs $$, 'another brand sees nothing');

reset role;
select ok(
  exists (select from public.audit_log where table_name = 'product_model_costs' and parent_id = tests.id('model', 'one')), 'costs keep their history'
);
alter table public.finishing_batch_items disable trigger user;
select results_eq(
  $$ select * from tests.example(100, 4, 15000000) $$, $$ values (156250::bigint, 6250::bigint) $$, 'the example of the agreement comes out right'
);
select results_eq(
  $$ select unit_cost from tests.example(220, 2, 36624000) $$, $$ values (168000::bigint) $$, 'so does the 168.000 a piece'
);

select * from finish();
rollback;
