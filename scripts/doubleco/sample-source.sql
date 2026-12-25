create type public.wage_category as enum ('S', 'M', 'L');
create table public.tailors (
  id uuid primary key default gen_random_uuid(), code text, name text, phone text, status text default 'active', notes text,
  is_sample_maker boolean default false, created_at timestamptz default now(), inactive_since timestamptz, archived_at timestamptz
);
create table public.tailor_payment_accounts (
  id uuid primary key default gen_random_uuid(), tailor_id uuid, account_type text, provider text, account_number text,
  account_holder text, is_active boolean default true, created_at timestamptz default now(), deactivated_at timestamptz
);
create table public.cmt_vendors (
  id uuid primary key default gen_random_uuid(), code text, name text, is_active boolean default true,
  rate_s bigint, rate_m bigint, rate_l bigint, created_at timestamptz default now()
);
create table public.wage_rates (
  id uuid primary key default gen_random_uuid(), wage_category public.wage_category, amount bigint, effective_from date,
  created_at timestamptz default now()
);
create table public.payroll_periods (id uuid primary key default gen_random_uuid(), pay_on date, status text, locked_at timestamptz);
create table public.payroll_lines (
  id uuid primary key default gen_random_uuid(), payroll_period_id uuid, tailor_id uuid, gross_wage bigint default 0,
  advance_repayment bigint default 0, deduction_total bigint default 0, addition_total bigint default 0,
  new_advance_total bigint default 0, account_provider text, account_number text, account_holder text,
  paid_at timestamptz, created_at timestamptz default now()
);
create table public.payroll_additions (
  id uuid primary key default gen_random_uuid(), payroll_line_id uuid, kind text, amount bigint, notes text, quantity integer,
  sample_rate bigint, created_at timestamptz default now()
);
create table public.cash_advance_entries (
  id uuid primary key default gen_random_uuid(), tailor_id uuid, entry_type text, amount bigint, entry_on date, notes text,
  payroll_line_id uuid, given_on date, import_batch_id uuid, created_at timestamptz default now()
);
create table public.sewing_cards (id uuid primary key default gen_random_uuid(), status text, cmt_vendor_id uuid);
create table public.deduction_proposals (id uuid primary key default gen_random_uuid(), decision text, payroll_line_id uuid);

create table public.sample_run (id uuid default gen_random_uuid());
insert into public.sample_run default values;
create function public.sample_id(name text) returns uuid language sql stable as $$
  select md5(name || sample_run.id)::uuid from public.sample_run
$$;

insert into public.tailors (id, code, name, phone, status, notes, is_sample_maker, inactive_since) values
  (public.sample_id('dodi'), '901', 'Dodi Contoh', '0812 0000 0001', 'active', 'Contoh "kutip", koma', false, null),
  (public.sample_id('sinta'), 'T-9', ' Sinta Contoh ', 'tidak ada', 'active', null, true, null),
  (public.sample_id('gone'), '901', 'Pernah Contoh', null, 'left', null, false, '2026-11-01');
insert into public.tailor_payment_accounts (tailor_id, account_type, provider, account_number, account_holder, is_active, deactivated_at) values
  (public.sample_id('dodi'), 'bank', 'Bank Contoh', '0001112223', 'Dodi Contoh', true, null),
  (public.sample_id('dodi'), 'ewallet', 'Dompet Contoh', '081200000001', 'Dodi Contoh', false, '2026-11-01');
insert into public.cmt_vendors (id, code, name, rate_s, rate_m, rate_l) values
  (public.sample_id('cmt'), 'cmt 9', 'Tempat Jahit Contoh', 1000, 0, 3000);
insert into public.wage_rates (wage_category, amount, effective_from) values
  ('S', 1100, '2025-01-01'), ('M', 2100, '2025-01-01'), ('L', 3100, '2025-01-01');
insert into public.payroll_periods (id, pay_on, status, locked_at) values
  (public.sample_id('first'), '2026-12-05', 'locked', '2026-12-05 09:00+07'),
  (public.sample_id('second'), '2026-12-12', 'locked', '2026-12-12 09:00+07'),
  (public.sample_id('open'), '2026-12-19', 'open', null);
insert into public.payroll_lines (
  id, payroll_period_id, tailor_id, gross_wage, advance_repayment, deduction_total, addition_total, new_advance_total,
  account_provider, account_number, account_holder, paid_at
) values
  (public.sample_id('dodi-1'), public.sample_id('first'), public.sample_id('dodi'), 100000, 20000, 5000, 15000, 30000, 'Bank Contoh', '0001112223', 'Dodi Contoh', '2026-12-05 10:00+07'),
  (public.sample_id('dodi-2'), public.sample_id('second'), public.sample_id('dodi'), 80000, 20000, 0, 0, 0, 'Bank Contoh', '0001112223', 'Dodi Contoh', null),
  (public.sample_id('dodi-3'), public.sample_id('open'), public.sample_id('dodi'), 50000, 0, 0, 0, 0, null, null, null, null);
insert into public.payroll_additions (payroll_line_id, kind, amount, notes, quantity, sample_rate) values
  (public.sample_id('dodi-1'), 'bonus', 5000, 'Contoh rapi', null, null),
  (public.sample_id('dodi-1'), 'other', 10000, null, 2, 5000);
insert into public.cash_advance_entries (tailor_id, entry_type, amount, entry_on, notes, payroll_line_id, given_on) values
  (public.sample_id('dodi'), 'opening_balance', 200000, '2026-11-28', 'Sisa contoh', null, null),
  (public.sample_id('dodi'), 'advance', 30000, '2026-12-04', null, public.sample_id('dodi-1'), null),
  (public.sample_id('dodi'), 'repayment', 20000, '2026-12-05', 'Cicilan gajian', public.sample_id('dodi-1'), null),
  (public.sample_id('dodi'), 'repayment', 20000, '2026-12-12', 'Cicilan gajian', public.sample_id('dodi-2'), null),
  (public.sample_id('dodi'), 'advance', 40000, '2026-12-14', 'Langsung contoh', null, '2026-12-14'),
  (public.sample_id('dodi'), 'advance', 7000, '2026-12-15', 'Menunggu contoh', public.sample_id('dodi-3'), null),
  (public.sample_id('gone'), 'opening_balance', 9000, '2026-10-01', null, null, null),
  (public.sample_id('gone'), 'write_off', 9000, '2026-11-01', null, null, null);
insert into public.sewing_cards (status) values ('submitted'), ('taken'), ('taken'), ('paid');
insert into public.deduction_proposals (decision) values ('pending'), ('waive');
