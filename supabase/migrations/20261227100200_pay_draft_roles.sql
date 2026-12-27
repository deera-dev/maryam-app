update private.draft_forms set roles = '{sewing}' where form_name = 'cash_advance';
update private.draft_forms set roles = '{sewing,finance}' where form_name = 'pay_adjustment';
update private.draft_forms set roles = roles || '{finishing}'::public.staff_role[]
where form_name in ('price_list', 'product_prices');
