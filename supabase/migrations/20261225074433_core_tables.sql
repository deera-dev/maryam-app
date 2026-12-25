alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from anon, authenticated;
alter default privileges revoke execute on functions from public;

create type public.staff_status as enum ('pending', 'active', 'closed');

create type public.staff_role as enum (
  'admin',
  'fabric_warehouse',
  'cutting',
  'sewing',
  'finishing',
  'cashier',
  'distribution',
  'finance'
);

create type public.staff_permission as enum (
  'view_cost',
  'edit_price',
  'void_transaction',
  'view_salary'
);

create type public.location_kind as enum ('fabric_warehouse', 'finished_goods_warehouse', 'store');

create table public.companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id),
  user_id uuid unique references auth.users (id),
  username text not null unique check (username ~ '^[a-z0-9._]{3,30}$'),
  full_name text check (length(trim(full_name)) between 1 and 100),
  phone text check (phone ~ '^[0-9+][0-9 -]{5,19}$'),
  birth_date date check (birth_date >= '1900-01-01'),
  avatar_path text,
  status public.staff_status not null default 'pending',
  created_at timestamptz not null default now(),
  unique (id, company_id)
);

create index staff_company_id_status_idx on public.staff (company_id, status);

create table public.company_owners (
  company_id uuid not null references public.companies (id),
  staff_id uuid not null,
  created_at timestamptz not null default now(),
  primary key (company_id, staff_id),
  foreign key (staff_id, company_id) references public.staff (id, company_id)
);

create index company_owners_staff_id_idx on public.company_owners (staff_id, company_id);

create table public.brands (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.companies (id),
  name text not null check (length(trim(name)) between 1 and 100),
  subdomain text not null unique check (subdomain ~ '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?$'),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id),
  archived_at timestamptz,
  unique (id, company_id)
);

create index brands_company_id_idx on public.brands (company_id);
create index brands_created_by_idx on public.brands (created_by);

create table public.staff_brand_roles (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  staff_id uuid not null,
  brand_id uuid not null,
  role public.staff_role not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id),
  unique (staff_id, brand_id, role),
  foreign key (staff_id, company_id) references public.staff (id, company_id),
  foreign key (brand_id, company_id) references public.brands (id, company_id)
);

create index staff_brand_roles_brand_id_role_idx on public.staff_brand_roles (brand_id, role);
create index staff_brand_roles_created_by_idx on public.staff_brand_roles (created_by);

create table public.staff_permissions (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  staff_id uuid not null,
  brand_id uuid not null,
  permission public.staff_permission not null,
  granted_at timestamptz not null default now(),
  granted_by uuid references public.staff (id),
  unique (staff_id, brand_id, permission),
  foreign key (staff_id, company_id) references public.staff (id, company_id),
  foreign key (brand_id, company_id) references public.brands (id, company_id)
);

create index staff_permissions_brand_id_permission_idx on public.staff_permissions (brand_id, permission);
create index staff_permissions_granted_by_idx on public.staff_permissions (granted_by);

create table public.brand_settings (
  brand_id uuid primary key references public.brands (id),
  logo_path text,
  primary_color text check (primary_color ~ '^#[0-9a-f]{6}$'),
  address text,
  whatsapp_number text check (whatsapp_number ~ '^[0-9]{8,15}$'),
  document_footer text,
  enabled_features text[] not null default '{}',
  daily_notification_time time,
  session_timeout_minutes integer check (session_timeout_minutes between 5 and 43200),
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id)
);

create index brand_settings_created_by_idx on public.brand_settings (created_by);

create table public.locations (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 100),
  kind public.location_kind not null,
  address text,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id),
  archived_at timestamptz
);

create unique index locations_brand_id_name_key on public.locations (brand_id, lower(name))
where archived_at is null;
create index locations_brand_id_kind_idx on public.locations (brand_id, kind);
create index locations_created_by_idx on public.locations (created_by);

create table public.sizes (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references public.brands (id),
  name text not null check (length(trim(name)) between 1 and 50),
  sort_order integer not null,
  created_at timestamptz not null default now(),
  created_by uuid references public.staff (id),
  archived_at timestamptz
);

create unique index sizes_brand_id_name_key on public.sizes (brand_id, lower(name))
where archived_at is null;
create index sizes_brand_id_sort_order_idx on public.sizes (brand_id, sort_order);
create index sizes_created_by_idx on public.sizes (created_by);

alter table public.companies enable row level security;
alter table public.staff enable row level security;
alter table public.company_owners enable row level security;
alter table public.brands enable row level security;
alter table public.staff_brand_roles enable row level security;
alter table public.staff_permissions enable row level security;
alter table public.brand_settings enable row level security;
alter table public.locations enable row level security;
alter table public.sizes enable row level security;
