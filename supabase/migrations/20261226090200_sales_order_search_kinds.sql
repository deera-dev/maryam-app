alter type public.waiting_kind add value 'unsent_order';
alter type public.search_kind add value 'sales_order' after 'supplier';
alter type public.search_kind add value 'reseller' after 'sales_order';
