#!/usr/bin/env bash
source "$(dirname "$0")/../backup/tools.sh"

here=$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)
server='postgresql://postgres:[YOUR-PASSWORD]@127.0.0.1:54322'
export DOUBLECO_DATABASE_PASSWORD=postgres MARYAM_DATABASE_PASSWORD=postgres
export DOUBLECO_DATABASE_URL=$server/doubleco_sample MARYAM_DATABASE_URL=$server/postgres
brand=contoh-pindahan-$RANDOM
log=$(mktemp)
trap 'rm -f "$log"; on_server postgres -c "drop database if exists doubleco_sample with (force)"' EXIT

on_server() { docker exec -i supabase_db_maryam-app psql -U postgres -d "$1" -XqAt -v ON_ERROR_STOP=1 "${@:2}"; }
expect() {
  local found
  found=$(on_server postgres -c "$2")
  [ "$found" = "$3" ] || { printf '%s\nwanted: %s\nfound:  %s\n' "$1" "$3" "$found" >&2; exit 1; }
}
run() { "$here/run.sh" "$1" "$brand" 2>&1 | tee "$log"; }

on_server postgres -c "drop database if exists doubleco_sample with (force)" 2> /dev/null
on_server postgres -c "create database doubleco_sample"
on_server doubleco_sample < "$here/sample-source.sql"
on_server postgres <<SQL
insert into public.brands (company_id, name, subdomain)
select company_id, 'Contoh Pindahan', '$brand' from public.brands where subdomain = 'contoh-satu'
on conflict do nothing;
SQL

ours="brand_id = (select id from public.brands where subdomain = '$brand')"
run try
expect "A trial keeps nothing" "select count(*) from public.workers where $ours" 0

expect "A trial tells what would move" "select string_agg(note, ' ') from private.doubleco_notes where subject in ('Workers', 'Wage slips')" \
  "3 in Doubleco, 3 new here 2 in Doubleco, 2 new here"

on_server postgres -c "insert into public.workers (brand_id, code, name) select id, 'T-9', 'Orang lain' from public.brands where subdomain = '$brand'"
if run move; then echo "A code that is already taken went through." >&2; exit 1; fi
expect "A taken code stops everything" "select count(*) from public.workers where $ours" 1
expect "The problem is kept for the owner" "select concat_ws('|', subject, note) from private.doubleco_notes" "worker T-9|another worker in Maryam already has this code"
on_server postgres -c "update public.workers set archived_at = now() where code = 'T-9' and $ours"

run move
run move
expect "A second move adds nothing" "select count(*) from private.doubleco_notes where note like '%, 0 new here'" 7
expect "Workers" "select string_agg(concat_ws('|', code, name, phone, makes_samples, archived_at is null), ' ' order by code, archived_at nulls first) from public.workers where name like '%Contoh' and $ours" \
  "901|Dodi Contoh|0812 0000 0001|f|t 901|Pernah Contoh|f|f T-9|Sinta Contoh|t|t"
expect "Accounts" "select string_agg(concat_ws('|', kind, account_number, replaced_at is null), ' ' order by account_number) from public.worker_payment_accounts where $ours" \
  "bank|0001112223|t e_wallet|081200000001|f"
expect "Rates" "select string_agg(concat_ws('|', level, amount, sewing_workshop_id is null), ' ' order by sewing_workshop_id nulls first, level) from public.wage_rates where $ours" \
  "easy|1100|t medium|2100|t hard|3100|t easy|1000|f hard|3000|f"
expect "Slips" "select string_agg(concat_ws('|', pays_on, transfer_amount, balance_after, paid_on), ' ' order by pays_on) from public.wage_payments where $ours" \
  "2026-12-05|120000|210000|2026-12-05 2026-12-12|60000|190000"
expect "Additions and deductions" "select string_agg(concat_ws('|', direction, amount, reason), ' ' order by reason) from public.pay_adjustments where $ours" \
  "deduction|5000|Barang rusak addition|5000|Bonus Contoh rapi addition|10000|Sampel 2 × Rp 5.000"
expect "Cash advances" "select string_agg(concat_ws('|', kind, amount, wage_payment_id is not null), ' ' order by occurred_on, kind) from public.cash_advance_movements where amount <> 9000 and $ours" \
  "opening|200000|f advance|30000|t repayment|20000|t repayment|20000|t opening|40000|f advance|7000|f"
expect "What waits for the next wage" "select string_agg(concat_ws('|', kind, amount), ' ') from private.pay_items where wage_payment_id is null and $ours" "advance|7000"

if grep -E "[0-9]{2}|Contoh|T-9" "$log"; then echo "The log shows data." >&2; exit 1; fi
echo "The move works, can be repeated, and shows no data."
