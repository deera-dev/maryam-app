begin;

do $$
begin
  if exists (select from public.companies) then
    raise exception 'This database already has a company';
  end if;
end
$$;

with company as (
  insert into public.companies (name) values ('Maryam Premium') returning id
)
insert into public.brands (company_id, name, subdomain)
select company.id, 'Maryam Premium', 'maryam' from company;

insert into public.brand_settings (brand_id, primary_color)
select id, '#be638a' from public.brands;

insert into public.locations (brand_id, name, kind)
select brands.id, location.name, location.kind::public.location_kind
from public.brands
cross join (values
  ('Gudang bahan', 'fabric_warehouse'),
  ('Gudang barang jadi', 'finished_goods_warehouse')
) as location (name, kind);

insert into public.sizes (brand_id, name, sort_order)
select brands.id, size.name, size.sort_order
from public.brands
cross join (values ('Midi', 1), ('Midi jumbo', 2), ('Standar', 3), ('Jumbo', 4)) as size (name, sort_order);

insert into public.document_prefixes (brand_id, document_type, prefix)
select brands.id, document.type::public.document_type, document.prefix
from public.brands
cross join (values
  ('delivery_note', 'SJ'),
  ('receipt', 'ST'),
  ('payment_slip', 'NT'),
  ('purchase', 'BL'),
  ('sewing_card', 'KJ'),
  ('stock_count', 'SO'),
  ('cash_advance', 'KB'),
  ('cash_entry', 'KU'),
  ('payable_payment', 'BT'),
  ('sales_order', 'PS'),
  ('finishing_batch', 'SF'),
  ('sales_return', 'RT'),
  ('cash_closing', 'TK'),
  ('order_return', 'RP'),
  ('opening_material', 'SA'),
  ('opening_payable', 'UL')
) as document (type, prefix);

insert into public.reject_reasons (brand_id, name, is_sewing_fault)
select brands.id, reason.name, reason.is_sewing_fault
from public.brands
cross join (values
  ('Jahitan miring', true),
  ('Kancing lepas', true),
  ('Noda kain', false),
  ('Salah potong', false)
) as reason (name, is_sewing_fault);

insert into public.finishing_tasks (brand_id, name, sort_order)
select brands.id, task.name, task.place
from public.brands
cross join unnest(array['Buang benang', 'Gosok', 'Label', 'Lipat', 'Seri', 'Pasang kancing'])
  with ordinality as task (name, place);

insert into public.fabric_types (brand_id, name)
select brands.id, fabric_type.name
from public.brands
cross join unnest(array['Motif', 'Polos', 'Puring', 'Brukat', 'Lainnya']) as fabric_type (name);

insert into public.supply_types (brand_id, name)
select brands.id, supply_type.name
from public.brands
cross join unnest(array['Benang', 'Jarum', 'Kancing', 'Label', 'Plastik packing', 'Lainnya']) as supply_type (name);

commit;
