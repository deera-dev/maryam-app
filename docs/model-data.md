# Model data

Draf awal. Kolom detail ditentukan saat modulnya dibangun, lalu file ini diperbarui di PR yang sama.

## Aturan umum

- Semua nama tabel, kolom, fungsi, dan nilai status bahasa Inggris, snake_case. Tabel jamak, kolom tunggal. Padanan istilah usaha ada di `docs/glossary.md`.
- Isi data yang dilihat staf tetap bahasa Indonesia, misal nama alasan reject. Nilai status seperti `pending` diterjemahkan ke teks layar di `src/shared/messages.ts`.
- Setiap tabel usaha: `brand_id uuid NOT NULL`, indeks `brand_id`, RLS aktif, kebijakan baca dan tulis.
- `id` uuid. **[Saran]** `gen_random_uuid()`.
- Uang `bigint` (rupiah bulat). Yard `numeric(12,2)`. Jumlah pcs `integer`. Waktu `timestamptz`.
- Master punya `archived_at` (arsip, bukan hapus).
- Transaksi punya `status` dan, kalau dibatalkan, `voided_at`, `voided_by`, `void_reason`. Pembatalan menulis baris balik di buku mutasi.
- Baris mutasi menyimpan `source_type` dan `source_id`.

## Kelompok tabel

| Kelompok | Tabel | Catatan |
|---|---|---|
| Dasar | `companies`, `brands`, `brand_settings`, `locations`, `staff`, `staff_brand_roles`, `sizes` | Peran owner di tingkat perusahaan |
| Izin | **[Saran]** `staff_permissions` (staff_id, brand_id, permission) | Izin: `view_cost`, `edit_price`, `void_transaction`, `view_salary`. Hanya owner yang boleh menulis |
| Master | **[Saran]** `reject_reasons` (name, is_sewing_fault boolean), `suppliers`, `fabrics`, `fabric_types`, `colors`, `supplies`, `cutters`, `tailors` **[Saran: digabung jadi `workers` dengan `work_type` `sewing` atau `finishing`]**, `finishing_tasks`, `finishing_rates` (finishing_task_id, product_model_id opsional, rate, effective_from), `product_models`, `product_model_fabrics`, **[Saran]** `fiscal_periods` | `fabrics`: kode vendor, jenis, singkatan 3 huruf unik per brand, satuan `yard` atau `panel`. `cutters`: inisial unik per brand |
| Bahan | `fabric_lots`, `fabric_usages` | `fabric_lots`: satu baris satu bahan masuk. `fabric_usages` selalu menyimpan lot asal |
| Alat | `supply_purchases`, `supply_usages` | `supply_usages` per kode model |
| Produksi | `cutting_batches`, `cutting_batch_sizes`, `sewing_dispatches`, `sewing_submissions`, `finishing_batches`, `finishing_work_logs` (product_model_id, finishing_task_id, worker_id, quantity, rate saat itu) | `sewing_dispatches` punya surat jalan. `sewing_submissions` dan `finishing_batches` mencatat reject dan alasan |
| Stok | `stock_movements` + view `stock_balances` | Tipe: `production_in`, `transfer`, `sale`, `sales_return`, `stock_count` |
| Toko | `sales`, `sale_items` (simpan jenis harga yang dipakai: `color_set` atau `single_piece`), `sales_returns`, `delivery_notes`, `regional_orders` | `sale_items` per barang (model + warna + ukuran), dengan tanda seri dan nomor grup seri. **[Saran]** `product_model_colors` menentukan isi seri, `product_models` punya `unit_price` (wajib) dan `color_set_price` (boleh kosong) |
| Uang | `cash_accounts`, `cash_movements`, `cash_transfers`, `cash_closings`, `payables`, `payable_payments` | `cash_accounts`: laci toko atau rekening. `cash_movements`: akun, kategori, sumber. Pindah dana = dua baris (keluar dan masuk) dalam satu transaksi |
| Orang | `wage_payments` (satu baris per orang per periode upah), `cash_advance_movements`, `salary_payments`, `salary_components`, **[Saran]** `pay_adjustments` (orang, jenis, direction `addition` atau `deduction`, amount bigint, reason, periode, status `pending`, `paid`, atau `voided`, bukti bayar upah atau gaji yang membayarnya), `pay_adjustment_types` | `cash_advance_movements` untuk penjahit dan staf |
| Modal | `product_model_costs`, view `product_model_cogs` | `product_model_costs`: puring dan bordir per kode model. Finishing dihitung dari `finishing_work_logs` |
| Jejak | `audit_log`, `document_numbers` | `audit_log`: brand_id, table_name, record_id, document_number, action (`create`, `update`, `archive`, `restore`, `void`, `permission`), before_data jsonb, after_data jsonb (hanya kolom berubah), staff_id, occurred_at, device, app_version, reason, permission_id, permission_granted_by (owner), **[Saran]** previous_hash. Diisi trigger di setiap tabel usaha. Hanya insert. `staff_permissions` menyimpan granted_by dan granted_at |
| Pendukung | **[Saran]** `form_drafts` (brand_id, form_name, record_id opsional, content jsonb, started_by, last_edited_by, editing_by, editing_at, updated_at; RLS sesuai izin fitur, kolom rahasia lewat view; dibersihkan otomatis setelah 14 hari; perubahan tercatat di `audit_log`), `error_logs`, `problem_reports`, `notifications`, `push_subscriptions` | |

## Kode model

`<inisial>-<nomor 3 digit>-<singkatan bahan utama>`, contoh `W-002-VCS`.

- Nomor urut per tukang potong.
- Bahan utama = bahan dengan pemakaian terbanyak di model itu, bisa diganti staf.
- Nomor dimulai lagi dari 001 setiap tutup buku tahunan. **[Saran]** tabel `fiscal_periods` (brand_id, name misal "2027", starts_on, ends_on, is_active) dan `product_models.fiscal_period_id`.
- Unik per brand dalam satu periode: unique (brand_id, fiscal_period_id, code).
- Tabel lain menyimpan `product_model_id`, tidak pernah teks kode.

## Buku mutasi

| Buku | Menambah | Mengurangi |
|---|---|---|
| Stok | masuk dari finishing, terima kiriman, retur, opname plus | kirim, jual, opname minus |
| Kas (per akun) | penjualan, pesanan dibayar, uang masuk lain | belanja tunai, bayar tempo, upah, gaji, retur, uang keluar lain |
| Kasbon | kasbon baru | potongan upah atau gaji, pelunasan |
| Bahan (per lot) | bahan masuk | bahan keluar di cutting |

## Contoh RPC

| RPC | Yang ditulis dalam satu transaksi |
|---|---|
| `record_sale` | sales, sale_items, stock_movements (jual), cash_movements (masuk), nomor struk |
| `pay_wages` | wage_payments (jahit dan finishing), pay_adjustments yang menunggu (ditandai `paid`), cash_advance_movements (potongan), cash_movements (keluar), nomor nota |
| `record_cutting` **[Saran]** | cutting_batches, cutting_batch_sizes, fabric_usages per lot, kode model |
| `receive_fabric` **[Saran]** | fabric_lots, cash_movements atau payables |
| `void_transaction` **[Saran]** | baris balik di semua buku mutasi terkait, audit_log |

## RLS

- Baca dan tulis hanya baris dengan `brand_id` milik staf yang login, dicek lewat `staff_brand_roles`.
- Kolom modal, HPP, upah, gaji hanya lewat view atau fungsi yang mengecek izin.
- Staf berstatus menunggu tidak bisa membaca apa pun.
- Fungsi `security definer` wajib `set search_path` dan cek peran.
