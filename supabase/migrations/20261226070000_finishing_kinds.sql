alter type public.document_type add value 'finishing_batch';
alter type public.pay_item_kind add value 'finishing' after 'card';
alter type public.waiting_kind add value 'finishing_goods';
alter type public.waiting_kind add value 'finishing_work';
alter type public.search_kind add value 'finishing_batch' after 'delivery_note';
alter type public.search_kind add value 'finishing_task' after 'reject_reason';
