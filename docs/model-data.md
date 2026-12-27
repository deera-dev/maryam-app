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
| Dasar (sudah dibuat) | `companies`, `company_owners`, `company_developers`, `brands`, `brand_settings`, `locations`, `staff`, `staff_brand_roles`, `sizes` | Owner di tingkat perusahaan, lihat bagian Tabel dasar |
| Izin (sudah dibuat) | `staff_permissions` (staff_id, brand_id, permission, granted_by, granted_at) | Izin: `view_cost`, `edit_price`, `void_transaction`, `view_salary`. Hanya owner yang boleh menulis |
| Master | **[Saran]** `reject_reasons` (name, is_sewing_fault boolean), `suppliers`, `fabrics`, `fabric_types`, `colors`, `supplies`, `cutters`, `workers` (sudah dibuat), `finishing_tasks`, `finishing_rates` (finishing_task_id, product_model_id opsional, rate, effective_from), `wage_rates` dan `sewing_workshops` (sudah dibuat), `product_models`, `fiscal_periods` (sudah dibuat) | `fabrics` dan warnanya di `fabric_colorways`: lihat bagian Bahan dan pembelian. `cutters`: inisial unik per brand |
| Bahan | `purchases`, `fabric_lots`, `fabric_usages` (sudah dibuat) | `fabric_lots`: satu baris per warna per pembelian. `fabric_usages` selalu menyimpan lot asal |
| Alat | `purchases` (sama dengan bahan), `supply_lots`, `supply_usages`, `supply_usage_lots` (sudah dibuat) | `supply_usages` per kode model, lot asalnya di `supply_usage_lots` |
| Produksi | `cutting_results` (sudah dibuat), `sewing_dispatches`, `sewing_submissions`, `finishing_batches`, `finishing_batch_items`, `finishing_defects`, `finishing_work_logs` (sudah dibuat: product_model_id, finishing_task_id, worker_id, quantity, rate saat itu) | `sewing_dispatches` punya surat jalan. `sewing_submissions` dan `finishing_batches` mencatat reject dan alasan |
| Stok | `product_items`, `stock_movements`, `stock_openings`, `stock_counts`, `stock_count_items` (sudah dibuat) | Lihat bagian Stok barang jadi. Selisih opname jadi baris mutasi saat opname selesai |
| Toko | `sales`, `sale_items` (simpan jenis jualnya: `color_set` atau `single_piece`, dan harga per pcs yang dipakai), `sales_returns`, `delivery_notes` dan `delivery_note_items` (sudah dibuat), `resellers`, `sales_orders`, `sales_order_items`, `sales_order_payments` (sudah dibuat), **[Saran]** `sales_return_items` (sale_item_id, quantity) | `sale_items` per barang (model + warna + ukuran), dengan tanda seri dan nomor grup seri. Isi seri dari `product_items`, harganya dari `product_prices` |
| Uang | `cash_accounts`, `cash_movements`, `cash_categories`, `cash_entries` (uang lain, pindah dana, saldo awal), `payables`, `payable_payments`, `payable_payment_items` (sudah dibuat), `cash_closings` | `cash_accounts`: laci toko atau rekening. `cash_movements`: akun, kategori, sumber. Pindah dana = dua baris (keluar dan masuk) dalam satu transaksi |
| Orang | `wage_payments` (satu baris per orang per periode upah), `cash_advance_movements`, `salary_payments` dan `salary_components` (sudah dibuat, lihat Gaji staf), **[Saran]** `pay_adjustments` (orang, jenis, direction `addition` atau `deduction`, amount bigint, reason, periode, status `pending`, `paid`, atau `voided`, bukti bayar upah atau gaji yang membayarnya), `addition_kinds`, `deduction_kinds` | `cash_advance_movements` untuk penjahit dan staf |
| Modal | `product_model_costs`, `product_model_cost_items`, `standard_costs`, `fixed_cost_sheets`, `fixed_costs`, view `product_model_cogs` | `fixed_cost_sheets`, `fixed_costs`: biaya tetap per tanggal mulai. `product_model_cost_items`: biaya yang diketik per bagian per kode model, kain dan puring dengan satuannya (`unit`). `standard_costs`: harga dasar alat per tanggal mulai. `product_model_costs`: HPP yang sudah diketahui dan tanda tidak pakai. Finishing dihitung dari `finishing_work_logs` |
| Jejak (sudah dibuat) | `audit_log`, `document_prefixes`, `document_numbers` | `audit_log`: company_id, brand_id (kosong untuk data tingkat perusahaan), table_name, record_id, parent_id (data induknya, misal staf pemilik peran), document_number, action (`create`, `update`, `archive`, `restore`, `void`, `permission`, `delete`), before_data dan after_data jsonb (hanya kolom berubah), staff_id, occurred_at, device, app_version, reason, permission_id, permission_granted_by, search_text dan linked_ids (dihitung sendiri, untuk pencarian di riwayat gabungan). Diisi trigger di setiap tabel usaha, hanya insert. `private.history_tables`: letak dan bagian tiap tabel di riwayat gabungan, tabel baru wajib diberi baris (`docs/keputusan/2026-12-26-riwayat-gabungan.md`). `document_prefixes`: awalan per jenis dokumen per brand. `document_numbers`: nomor terakhir per brand, awalan, dan bulan. Rinciannya di `docs/keputusan/2026-12-25-riwayat-dan-nomor-dokumen.md` |
| Lupa kata sandi (sudah dibuat) | `private.password_requests`, `private.password_request_tickets` | Permintaan per staf dengan status dan batas waktu, dan pasangan token HP (hanya sidiknya) dengan kode 4 angka. Hanya lewat fungsi. Rinciannya di `docs/keputusan/2026-12-25-lupa-kata-sandi.md` |
| Draf (sudah dibuat) | `form_drafts` | brand_id, form_name, record_id (kosong untuk data baru), content dan original jsonb, started_by, last_edited_by, editing_by, editing_key, editing_at, updated_at. Hanya lewat fungsi. Formulirnya didaftarkan di `private.draft_forms`. Rinciannya di `docs/keputusan/2026-12-25-draf-di-database.md` |
| Pemantau error (sudah dibuat) | `private.error_logs`, `private.error_log_limits` | Satu baris per pesan, layar, dan asal. Diisi lewat `record_error()`, tidak bisa dibaca dari aplikasi |
| Laporan masalah (sudah dibuat) | `problem_reports` | brand_id, source (`app`, `whatsapp`, `daily_lead`), status (`new`, `in_progress`, `done`), description, screen, app_version, device, error_log_id, reporter_id (pelapor, boleh kosong). Dibuat lewat `report_problem()` dari aplikasi atau `record_problem_report()` untuk yang dicatat owner dan admin. Pelapor melihat laporannya sendiri, owner dan admin melihat semua laporan brand-nya dan mengubah statusnya lewat `set_problem_report_status()` |
| Pendukung | **[Saran]** `notifications`, `push_subscriptions` | |

## Tabel dasar

| Tabel | Isi | Siapa yang boleh menulis dari aplikasi |
|---|---|---|
| `companies` | Usaha pemilik brand | Tidak ada |
| `company_owners` | Staf yang jadi owner perusahaan | Tidak ada |
| `company_developers` | Owner yang juga developer, diisi hanya lewat `private.make_developer()` | Tidak ada |
| `brands` | `name`, `subdomain`, `archived_at` | Owner dan admin, hanya nama |
| `brand_settings` | Satu baris per brand: logo, warna, alamat, WhatsApp, catatan kaki, fitur aktif, jam dan isi ringkasan harian, batas waktu sesi | Owner dan admin, kecuali fitur aktif |
| `locations` | `kind`: `fabric_warehouse`, `finished_goods_warehouse`, `store` | Owner dan admin |
| `sizes` | `name`, `sort_order` | Owner dan admin |
| `staff` | Milik perusahaan. `status`: `pending`, `active`, `closed`. `user_id` kosong untuk staf tanpa akun. `must_change_password`: kata sandi sementara belum diganti | Diri sendiri, hanya nama, nomor HP, tanggal lahir, foto |
| `staff_brand_roles` | Satu baris per peran per brand | Owner dan admin brand itu |
| `staff_permissions` | Satu baris per izin per brand | Owner |
| `staff_locations` | Lokasi tempat staf bekerja, misal tokonya. Satu baris per lokasi | Owner dan admin brand itu |

`staff_brand_roles`, `staff_permissions`, dan `staff_locations` menyimpan `company_id`, supaya database menolak staf dan brand dari perusahaan berbeda.

Status akun dan hak akses staf ditulis lewat RPC, satu transaksi per kejadian: `approve_staff`, `set_staff_access`, `close_staff`, `reopen_staff`. Dibaca lewat `list_staff` dan `get_staff`, selalu dengan brand yang sedang dibuka. Aturannya di `docs/keputusan/2026-12-25-staf-daftar-dan-riwayat.md`.

Lokasi dan ukuran ditulis lewat `save_location`, `set_location_archived`, `save_size`, `set_size_archived`, dan `order_sizes`, dibaca lewat `list_locations` dan `list_sizes`. Aturannya di `docs/keputusan/2026-12-25-lokasi-dan-ukuran.md`.

Notifikasi disimpan di skema `private`: `notifications` (satu baris per orang per kabar), `push_devices` (perangkat yang menyalakan notifikasi), `push_deliveries` (antrean kirim), dan `brand_daily_summaries` (hari yang ringkasannya sudah dibuat). Aplikasi hanya lewat RPC `list_notifications`, `count_unread_notifications`, `read_notifications`, `get_notification`, `get_daily_summary`, `save_daily_summary`, dan `*_push_device`. Aturannya di `docs/keputusan/2026-12-26-notifikasi.md`.

## Supplier dan uang

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `suppliers` | `name`, `phone`, `address` | Semua staf brand itu | Gudang bahan, keuangan, admin, owner |
| `cash_accounts` | `name`, `kind` (`cash_drawer`, `bank_account`), `location_id` untuk laci toko | Semua staf brand itu | Admin dan owner |
| `cash_movements` | `cash_account_id`, `cash_category_id` (diisi trigger dari asalnya), `amount` (masuk plus, keluar minus), `occurred_on`, `document_number`, asal, `reversed_movement_id` | Owner dan keuangan | Hanya fungsi pencatat |
| `cash_categories` | `name`, `kind` (`money_in`, `money_out`, `internal`), `is_business_expense` (mengurangi untung), `source_key` (kunci kategori yang terisi sendiri), `is_automatic` | Owner dan keuangan | Owner dan keuangan, kecuali `source_key` |
| `cash_entries` | Yang dicatat sendiri: `kind` (`money_in`, `money_out`, `transfer`, `opening_balance`), `cash_account_id`, `to_account_id` dan `fee` untuk pindah dana, `cash_category_id`, `amount`, `occurred_on`, `note`, status batal | Owner dan keuangan | Hanya fungsi pencatat |
| `payables` | `supplier_id`, `amount`, `incurred_on`, `due_date`, `document_number`, asal (kosong untuk utang lama), status batal | Owner dan keuangan | Hanya fungsi pencatat |
| `payable_payments` | Satu pembayaran ke satu supplier: `supplier_id`, `cash_account_id`, `amount`, `paid_on`, `note`, status batal | Owner dan keuangan | Hanya fungsi pencatat |
| `payable_payment_items` | `payable_payment_id`, `payable_id`, `amount`: pembayaran itu dibagi ke nota yang mana | Owner dan keuangan | Hanya fungsi pencatat |

Aturannya di `docs/keputusan/2026-12-25-supplier-dan-akun-kas.md` dan `docs/keputusan/2026-12-26-kategori-uang.md`.

## Bahan dan pembelian

| Tabel | Isi |
|---|---|
| `fabric_types`, `colors`, `supply_types`, `addition_kinds`, `deduction_kinds` | Hanya `name`. Ditulis lewat `save_name` dan `set_name_archived`, dibaca lewat `list_names` |
| `fabrics` | `supplier_id`, `fabric_type_id`, `vendor_code` (boleh kosong), `name`, `short_code` (3 huruf, unik per brand), `unit` (`yard`, `panel`) |
| `fabric_colorways` | `fabric_id`, `color_id`, `code` (nomor seri dari supplier, boleh kosong) |
| `purchases` | `kind` (`fabric`, `supply`), `document_number`, `supplier_id`, `purchased_on`, `payment` (`cash`, `credit`, `opening` untuk stok awal), `cash_account_id` atau `due_date`, `total_price`, `note`, status batal. Stok awal tidak punya supplier, akun, atau jatuh tempo |
| `fabric_lots` | `purchase_id`, `fabric_id`, `fabric_colorway_id`, `code`, `quantity` (yard atau panel), `unit_price`, `total_price`. Harga boleh kosong hanya di stok awal |
| `supplies` | `supply_type_id`, `code` (boleh kosong), `name`, `unit` (`roll`, `piece`, `pack`, `dozen`, `box`, `kilogram`, `meter`), `minimum_quantity` (boleh kosong) |
| `supply_lots` | `purchase_id`, `supply_id`, `quantity`, `total_price` (boleh kosong hanya di stok awal) |
| `supply_usages` | `product_model_id`, `supply_id`, `quantity`, `used_on`, `note`, status batal |
| `supply_usage_lots` | `supply_usage_id`, `supply_lot_id`, `quantity` |

Sisa per lot dihitung di view `private.fabric_stock` dan `private.supply_stock`. Kolom harga tidak punya hak baca, hanya dikirim lewat `get_purchase`, `list_fabric_lots`, `list_supply_purchases`, `list_supply_usages`, `get_product_model_cost`, dan `get_fabric_capital`. Aturannya di `docs/keputusan/2026-12-25-bahan-dan-pembelian.md`.

## Potong

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `cutters` | `name`, `initials` (1 atau 2 huruf, unik per brand), `worker_id` (data pekerjanya untuk upah) | Semua staf brand itu | Admin dan owner |
| `fiscal_periods` | `name` (tahun, misal `2027`), `starts_on`, `ends_on` (kosong selama berjalan) | Semua staf brand itu | `close_fiscal_period`, `reopen_fiscal_period` (owner) |
| `product_models` | `code`, `cutter_id`, `sequence_number`, `main_fabric_id`, `short_code`, `fiscal_period_id`, `cut_on`, `work_order_id`, `note`, arsip, status batal | Semua staf brand itu | `record_cutting`, `void_cutting`, arsip oleh admin dan owner |
| `cutting_results` | `product_model_id`, `fabric_colorway_id`, `size_id`, `quantity` (pcs, 0 kalau sudah dibetulkan jadi tidak ada) | Semua staf brand itu | `record_cutting`, `correct_cutting`, `correct_sewing_card` |
| `work_orders` | `code`, `cutter_id`, `sequence_number`, `repeat_number`, `main_fabric_id`, `short_code`, `fiscal_period_id`, `ordered_on`, `pattern_code`, `change_note`, `note`, `photo_path`, status batal | Cutting, gudang bahan, jahit, admin, owner | `save_work_order`, `void_work_order` |
| `work_order_sizes`, `work_order_combinations` | `work_order_id`, lalu `size_id` atau `fabric_id` | Sama dengan `work_orders` | `save_work_order` |
| `private.old_sample_photos` | Nama file foto sampel WO dari Doubleco: `work_order_id`, `file_name` | Developer, lewat `list_missing_sample_photos` | `move_doubleco`, lalu fotonya lewat `add_old_sample_photo` |
| `fabric_usages` | `product_model_id`, `fabric_lot_id`, `quantity` | Gudang bahan, tukang potong, keuangan, admin, owner | `record_cutting` |

Aturannya di `docs/keputusan/2026-12-25-potong-dan-kode-model.md`.

## Produk

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `product_models.photo_path` | Folder fotonya di penyimpanan `product-photos`: brand, model, lalu foto. Isinya `large.jpg` dan `small.jpg` | Semua staf brand itu | `set_product_photo`: distribusi, admin, owner |
| `product_minimums` | `product_model_id`, `size_id`, `minimum_quantity` pcs. Tidak ada barisnya artinya tidak diingatkan | Yang membaca stok | `save_product_minimums`: admin atau owner |
| `product_prices` | `product_model_id`, `size_id`, `price` per pcs (kosong artinya belum diisi) | Potong, gudang bahan, distribusi, kasir, keuangan. Jahit dan finishing tidak | `save_product_prices` (satu kode), `save_price_list` (banyak kode): yang punya izin ubah harga |

Daftarnya lewat `list_products`, yang hanya mengirim stok ke peran yang boleh melihat stok. Aturannya di `docs/keputusan/2026-12-25-produk.md`.

Posisi barang tiap kode dibaca lewat `list_production_models` (daftar), `count_production_stages` (jumlah per tahap), dan `get_production_journey` (satu kode). Ketiganya dan Laporan produksi memakai `private.pieces_in_stages`. Tanpa harga atau HPP. Aturannya di `docs/keputusan/2026-12-26-tahap-produksi.md`.

## Stok barang jadi

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `product_items` | `product_model_id`, `size_id`, dan `fabric_colorway_id` (dari potongan) atau `color_id` (kode lama) | Semua staf brand itu | Trigger di `cutting_results`, `record_opening_stock` |
| `stock_movements` | `product_item_id`, `location_id`, `quantity` (masuk plus, keluar minus), asal, `document_number`, `reversed_movement_id` | Distribusi, kasir, finishing, keuangan, admin, owner | Hanya fungsi pencatat |
| `stock_openings` | `location_id`, `product_model_id`, `note`, status batal | Sama dengan `stock_movements` | Distribusi, admin, owner |
| `stock_counts` | `location_id`, `document_number`, `note`, selesai dan batal | Sama dengan `stock_movements` | Distribusi, kasir untuk tokonya, admin, owner. Yang menyelesaikan hanya admin dan owner |
| `stock_count_items` | `product_item_id`, `system_quantity`, `counted_quantity`, `reason`, `reason_note` | Sama dengan `stock_movements` | Sama dengan `stock_counts`, lewat `save_counted_model` |
| `delivery_notes` | `from_location_id`, `to_location_id`, `document_number`, `note`, diterima dan batal | Sama dengan `stock_movements` | Mengirim: distribusi, admin, owner, kasir dari tokonya. Menerima: kasir toko tujuan, distribusi kalau tujuannya gudang, admin, owner |
| `delivery_note_items` | `product_item_id`, `sent_quantity`, `received_quantity`, `reason`, `reason_note`, `settlement` | Sama dengan `stock_movements` | Sama dengan `delivery_notes`. Selisih dibereskan admin dan owner |

Saldo per barang per lokasi di view `private.stock_balances`, seri lengkap di `private.stock_sets`. Aturannya di `docs/keputusan/2026-12-25-stok-barang-jadi.md`.

## Pesanan

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `customers` | `name`, `phone`, `address`, `merged_into_id` (digabung ke), `archived_at` | Distribusi, keuangan, admin, owner. Kasir hanya lewat `find_customers`: nama dan akhir nomornya | Terisi sendiri dari `save_sales_order`, `record_sale`, dan `resellers`. `save_customer`, `set_customer_archived`, `merge_customers`, `separate_customer`: distribusi, admin, owner |
| `resellers` | `customer_id`, `name`, `region`, `phone`, `address` | Distribusi, keuangan, admin, owner | `save_reseller`, `set_reseller_archived`: distribusi, admin, owner. `debt_limit` lewat `set_reseller_debt_limit`: admin, owner |
| `sales_orders` | `kind` (`regional`, `online`), `document_number`, `reseller_id`, `customer_id`, nama dan alamat saat itu, `location_id`, `ordered_on`, `discount`, `shipping_fee`, waktu dan orang di tiap langkah, `delivery_number`, `courier`, `tracking_number`, status batal | Sama dengan `resellers` | `save_sales_order`, `pack_sales_order`, `send_sales_order`, `receive_sales_order`, `step_back_sales_order`, `void_sales_order`: distribusi, admin, owner. `allow_over_debt_limit`: admin, owner |
| `sales_order_items` | `product_item_id`, `unit` (`color_set`, `single_piece`), `quantity`, `price` per pcs | Sama dengan `resellers` | `save_sales_order` |
| `sales_order_payments` | `cash_account_id`, `amount` (minus berarti uang kembali), `paid_on`, `order_return_id`, `credit_id`, status batal | Sama dengan `resellers` | `record_order_payment`, `record_order_refund`, `use_reseller_credit`, `void_order_payment`: juga keuangan |
| `order_returns`, `order_return_items` | `sales_order_id`, `location_id`, `document_number`, `total`, `reason`, status batal; isinya `sales_order_item_id`, `quantity` | Sama dengan `resellers` | `record_order_return`, `void_order_return`: distribusi, admin, owner |

Total dan yang sudah dibayar dihitung di view `private.sales_order_totals`. Belanja tiap pembeli di `private.customer_purchases`, dan satu orang setelah digabung di `private.customer_people`. Aturannya di `docs/keputusan/2026-12-26-pesanan.md` dan `docs/keputusan/2026-12-26-daftar-pembeli.md`.

## Kasir toko

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `sales` | `location_id`, `document_number`, `customer_id`, `customer_name`, `payment_method`, `cash_account_id`, `subtotal`, `discount`, `total`, `cash_received`, status batal | Kasir untuk tokonya, keuangan, admin, owner | `record_sale`, `void_sale` |
| `sale_items` | `sale_id`, `line_number`, `product_item_id`, `unit`, `quantity`, `price`, `listed_price` | Sama dengan `sales` | `record_sale` |
| `store_accounts` | `location_id`, `transfer_account_id`, `qris_account_id` | Semua staf brand itu | `save_store_accounts`: admin, owner |
| `sales_returns` | `sale_id`, `location_id`, `document_number`, `refund_method` (`cash`, `transfer`), `cash_account_id`, `total` uang kembali, `reason`, status batal | Sama dengan `sales` | `record_sales_return`, `void_sales_return` |
| `sales_return_items` | `sales_return_id`, `sale_item_id`, `quantity` | Sama dengan `sales` | `record_sales_return` |
| `cash_closings` | `location_id`, `cash_account_id`, `document_number`, `recorded_amount`, `counted_amount`, `difference`, `note`, `checked_at`, status batal | Sama dengan `sales` | `close_drawer`, `void_cash_closing`: kasir, admin, owner. `check_cash_closing`: owner |

Satu baris belanja (`line_number`) bisa berisi banyak barang: satu seri disimpan sebagai satu baris per warna. Aturannya di `docs/keputusan/2026-12-26-kasir-toko.md`.

## Pekerja

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `workers` | `code` (unik di antara yang tidak diarsip), `name`, `phone`, `note`, `does_sewing`, `does_finishing`, `does_cutting`, `makes_samples` | Jahit, keuangan, admin, owner | `save_worker`, `set_worker_archived`: jahit, admin, owner |
| `finishing_tasks` | `name` (unik di antara yang tidak diarsip), `sort_order` | Semua staf brand | `save_finishing_task`, `order_finishing_tasks`: admin, owner |
| `finishing_rates` | `finishing_task_id`, `product_model_id` (kosong = umum), `amount` (kosong di model = ikut umum lagi), `effective_from` | Finishing, jahit, keuangan, admin, owner | `save_finishing_rates`, `cancel_finishing_rate`: admin, owner |
| `finishing_work_logs` | `product_model_id`, `finishing_task_id`, `worker_id`, `quantity`, `rate`, `wage_payment_id` | Finishing, jahit, keuangan, admin, owner | `record_finishing_work`, `void_finishing_work`: finishing, admin, owner |
| `finishing_defects` | `product_item_id`, `sewing_card_id`, `outcome`, `reject_reason_id`, `quantity`, `returned_on` | Finishing, jahit, keuangan, admin, owner | `record_finishing_defects`, `return_finishing_repair`: finishing, admin, owner |
| `finishing_batches` dan `finishing_batch_items` | `location_id`, `document_number` (SF), jumlah diserahkan dan diterima | Finishing, distribusi, kasir, keuangan, admin, owner | `hand_over_finished_goods`: finishing. `receive_finishing_batch`: distribusi, kasir di tokonya |
| `worker_payment_accounts` | `worker_id`, `kind` (`bank`, `e_wallet`), `provider`, `account_number`, `account_holder`, `replaced_at` (kosong untuk yang berlaku) | Jahit, keuangan, admin, owner | `save_worker` |
| `sewing_workshops` | `code` (unik di antara yang tidak diarsip), `name`, `phone`, `note` | Jahit, keuangan, admin, owner | `save_sewing_workshop`, `set_sewing_workshop_archived`: admin, owner |
| `wage_rates` | `sewing_workshop_id` (kosong untuk penjahit sendiri), `level` (`easy`, `medium`, `hard`), `amount`, `effective_from` | Jahit, keuangan, admin, owner | `save_wage_rates`, `correct_wage_rates`, `cancel_wage_rates`: admin, owner |

Aturannya di `docs/keputusan/2026-12-25-pekerja-borongan.md` dan `docs/keputusan/2026-12-25-tarif-upah-jahit.md`.

## Kartu jahit

| Tabel | Isi | Siapa yang membaca | Siapa yang menulis |
|---|---|---|---|
| `product_model_wages` | `product_model_id` (satu per kode model), `level`, `own_wage` (upah khusus, kosong kalau ikut tingkat) | Jahit, keuangan, admin, owner | `issue_sewing_cards`, `issue_cards_for_models` (tingkat, sekali), `save_model_wage`: admin, owner |
| `print_offsets` | `paper` (kertasnya), `top_mm`, `left_mm` (geser cetakan, minus berarti naik atau ke kiri) | Jahit, potong, gudang bahan, keuangan, admin, owner | `save_print_offset`: jahit, admin, owner |
| `sewing_cards` | `number`, `product_model_id`, `size_id`, `taken_on`, `worker_id` atau `sewing_workshop_id`, `wage_rate` (upah saat itu), `handed_in_on`, `is_incomplete`, `completed_on`, `print_count`, `pays_on` (Sabtu pilihan, kosong kalau ikut minggunya sendiri), `card_batch_id` (sama untuk semua kartu yang dibuat dalam satu simpan banyak kode, kosong untuk yang lain) | Jahit, keuangan, admin, owner | `issue_sewing_cards`, `issue_cards_for_models`, `hand_in_sewing_card`, `complete_sewing_card`, `undo_sewing_card_hand_in`, `set_sewing_card_maker`, `move_cards_to_payday`, `void_sewing_card`: jahit, admin, owner |
| `sewing_card_items` | `sewing_card_id`, `cutting_result_id`, `quantity` | Jahit, keuangan, admin, owner | `issue_sewing_cards`, `issue_cards_for_models` |
| `reject_reasons` | `name`, `is_sewing_fault` | Semua staf brand itu | `save_reject_reason`, `set_reject_reason_archived`: admin, owner |
| `inspections` | `sewing_card_id`, `round`, `inspected_on`, `note` | Jahit, keuangan, admin, owner | `record_inspection`, `void_inspection`: jahit, admin, owner |
| `inspection_items` | `inspection_id`, `sewing_card_item_id`, `outcome` (`passed`, `repair`, `rejected`), `reject_reason_id`, `quantity` | Jahit, keuangan, admin, owner | `record_inspection` |
| `deduction_proposals` | `inspection_id`, `worker_id`, `quantity`, `amount`, `decision` (`pending`, `deduct`, `waive`) | Jahit, keuangan, admin, owner | `record_inspection`, `decide_deduction`: owner |
| `wage_payments` | `worker_id`, `pays_on` (Sabtu), `document_number`, `sewing_wage`, `finishing_wage`, `cutting_wage`, `additions`, `deductions`, `repayment`, `new_advances`, `transfer_amount` (dihitung database), `balance_after`, rekening saat itu, `paid_on`, `cash_account_id` | Jahit, keuangan, admin, owner | `close_payroll`, `void_wage_payment`: jahit, admin, owner. `pay_wages`, `undo_wage_paid`: juga keuangan |
| `cutting_rates` | `spreads`, `amount`, `effective_from` | Cutting, jahit, keuangan, admin, owner | `save_cutting_rates`, `correct_cutting_rates`, `cancel_cutting_rates`: admin, owner |
| `cutting_wages` | `product_model_id`, `spreads`, `rate` (kosong kalau tarifnya belum ada), `has_own_rate` | Sama | `record_cutting`, `correct_cutting`, `set_cutting_spreads` |
| `wage_corrections` | `product_model_id`, `sewing_card_id` atau `finishing_work_log_id`, `wage_payment_id`, `amount` (bisa minus) | Jahit, keuangan, admin, owner | `close_payroll`, `void_wage_payment` |
| `cutting_wage_payments` | `wage_payment_id`, `product_model_id`, `spreads`, `rate`, `pieces`, `amount`, `is_correction` | Jahit, keuangan, admin, owner | `close_payroll`, `void_wage_payment` |
| `cash_advance_movements` | `worker_id`, `kind` (`opening`, `advance`, `repayment`, `write_off`), `amount`, `occurred_on`, `cash_account_id` atau `wage_payment_id` | Jahit, keuangan, admin, owner | `record_cash_advance`, `void_cash_advance`: jahit, admin, owner (`opening` dan `write_off` hanya owner) |
| `pay_adjustments` | `worker_id`, `direction` (`addition`, `deduction`), `amount`, `reason`, `addition_kind_id` atau `deduction_kind_id`, `wage_payment_id` | Jahit, keuangan, admin, owner | `record_pay_adjustment`, `void_pay_adjustment` |
| `planned_repayments` | `worker_id`, `pays_on`, `amount` (potongan kasbon yang sudah dipilih sebelum minggunya dikunci), `exceeds_wage` (dikonfirmasi lebih dari upahnya) | Jahit, keuangan, admin, owner | `plan_repayment`: jahit, admin, owner |

Jumlah kartu tidak disimpan, tapi dijumlah dari isinya. Isinya menunjuk hasil potong, jadi pcs per warna dan ukuran selalu terbaca. Aturannya di `docs/keputusan/2026-12-25-kartu-jahit.md`.

## Gaji staf

| Tabel | Isi |
|---|---|
| `staff_salaries` | `staff_id`. Satu baris per staf per brand, induk dari semua tabel di bawah |
| `salary_components` | `kind` (`base`, `allowance`, `fixed_deduction`), `label` (kosong untuk gaji pokok), `amount`, `starts_month`, `ends_month` (bulan pertama yang tidak lagi berlaku) |
| `salary_payments` | `month`, `document_number`, `base`, `allowances`, `fixed_deductions`, `additions`, `deductions`, `repayment`, `amount` (dihitung database), `balance_after`, `paid_on`, `cash_account_id`, status batal |
| `salary_payment_lines` | Rincian slip saat dibayar: `kind`, `label`, `amount` |
| `salary_adjustments` | `direction` (`addition`, `deduction`), `amount`, `reason`, `addition_kind_id` atau `deduction_kind_id`, `occurred_on`, `salary_payment_id`, status batal |

Dibaca dan ditulis hanya oleh owner, dan admin atau keuangan dengan izin `view_salary` (`private.salary_brand_ids()`). Ditulis lewat `save_salary_components`, `record_salary_adjustment`, `void_salary_adjustment`, `record_staff_cash_advance`, `void_staff_cash_advance`, `pay_salaries`, `void_salary_payment`, dan `set_pay_day`. Kasbon staf ada di `cash_advance_movements` dengan `staff_salary_id`. Aturannya di `docs/keputusan/2026-12-26-gaji-bulanan.md`.

## Kode model

`<inisial>-<nomor 3 digit>-<singkatan bahan utama>`, contoh `W-002-VCS`.

- Nomor urut per tukang potong.
- Bahan utama = bahan dengan pemakaian terbanyak di model itu, bisa diganti staf.
- Satu kode untuk satu kali potong, jadi model dan potongannya satu baris.
- Nomor dimulai lagi dari 001 setiap tutup buku tahunan. Periode yang sedang berjalan adalah `fiscal_periods` dengan `ends_on` kosong, satu per brand.
- Unik per brand dalam satu periode, di antara potongan yang tidak dibatalkan.
- Tabel lain menyimpan `product_model_id`, tidak pernah teks kode.

## Buku mutasi

| Buku | Menambah | Mengurangi |
|---|---|---|
| Stok | masuk dari finishing, terima kiriman, retur, opname plus | kirim, jual, opname minus |
| Kas (per akun) | penjualan, pesanan dibayar, uang masuk lain | belanja tunai, bayar tempo, upah, gaji, retur, uang keluar lain |
| Kasbon | kasbon baru | potongan upah atau gaji, pelunasan |
| Bahan (per lot) | bahan masuk | bahan keluar di cutting |
| Alat (per pembelian) | alat dibeli | alat dipakai kode model |

## Pencarian utama

`search_everything` mencari di semua data sekaligus. Isinya dari view `private.searchable_records`: satu baris per data, dengan jenis, kode, nama, keterangan, dan kata tambahan. Jenis yang boleh dibuka tiap peran ada di satu tempat, `private.searchable_kinds`, dan sama dengan peran halamannya. Harga, upah, dan rekening tidak ikut dikirim. Data baru yang punya halaman ditambahkan ke view, ke `searchable_kinds`, dan ke tes `search_everything.test.sql`.

## Contoh RPC

| RPC | Yang ditulis dalam satu transaksi |
|---|---|
| `record_sale` (sudah dibuat) | sales, sale_items, stock_movements (jual), cash_movements (masuk), nomor struk |
| `void_sale` (sudah dibuat) | sales ditandai batal, baris balik di stock_movements dan cash_movements. Ditolak kalau sudah ada returnya |
| `record_sales_return` (sudah dibuat) | sales_returns, sales_return_items, stock_movements (masuk lagi), cash_movements (keluar), nomor retur |
| `void_sales_return` (sudah dibuat) | sales_returns ditandai batal, baris balik di stock_movements dan cash_movements |
| `close_drawer` (sudah dibuat) | cash_closings, cash_movements sebesar selisihnya, nomor tutup kas |
| `void_cash_closing` (sudah dibuat) | cash_closings ditandai batal, baris balik di cash_movements |
| `pay_wages` | wage_payments (jahit dan finishing), pay_adjustments yang menunggu (ditandai `paid`), cash_advance_movements (potongan), cash_movements (keluar), nomor nota |
| `record_cutting` (sudah dibuat) | product_models dengan kodenya, fabric_usages per lot, cutting_results |
| `void_cutting` (sudah dibuat) | product_models ditandai batal, kain dan alatnya kembali ke sisa. Ditolak kalau sudah ada kartu jahitnya |
| `correct_cutting` (sudah dibuat) | fabric_usages, cutting_results, dan product_items yang berubah saja, dengan alasan. Ditolak kalau kartu jahitnya memegang lebih banyak |
| `correct_sewing_card` (sudah dibuat) | sewing_card_items, dan cutting_results sebanyak selisihnya |
| `save_work_order` (sudah dibuat) | work_orders dengan kode yang dipesan, ukuran, dan kain kombinasinya |
| `void_work_order` (sudah dibuat) | work_orders ditandai batal, nomornya bebas lagi. Ditolak kalau sudah dipotong |
| `issue_sewing_cards` (sudah dibuat) | sewing_cards satu per ikat dengan nomornya, sewing_card_items per warna, tingkat upah model |
| `issue_cards_for_models` (sudah dibuat) | Sama seperti `issue_sewing_cards` untuk banyak kode sekaligus. Satu kode ditolak, semuanya batal, dan kodenya disebut |
| `close_payroll` (sudah dibuat) | wage_payments satu per pekerja, tanda nota di kartu, tambahan, potongan, dan kasbon baru, cash_advance_movements untuk potongan kasbon |
| `pay_wages` (sudah dibuat) | tanggal bayar di wage_payments, cash_movements keluar, atau masuk kalau pekerjanya yang menyetor |
| `record_cash_advance` (sudah dibuat) | cash_advance_movements, cash_movements kalau uangnya langsung dikasih |
| `receive_fabrics` (sudah dibuat) | purchases, fabric_lots satu per warna, cash_movements atau payables, nomor pembelian, dan fabrics, colors, fabric_colorways yang baru |
| `buy_supplies` (sudah dibuat) | purchases, supply_lots satu per alat, cash_movements atau payables, nomor pembelian, dan supplies yang baru |
| `record_model_supplies` (sudah dibuat) | supply_usages satu baris per alat, supply_usage_lots per pembelian asal |
| `void_supply_usage` (sudah dibuat) | supply_usages ditandai batal, alatnya kembali ke sisa |
| `record_opening_stocks` (sudah dibuat) | Banyak kode sekaligus: kode lama dan warna baru, lalu `record_opening_stock` untuk tiap kode |
| `record_opening_fabrics`, `record_opening_supplies` (sudah dibuat) | purchases dengan `payment` = `opening`, lot, nomor SA, dan bahan, warna, atau alat yang baru. Tidak menyentuh cash_movements dan payables |
| `save_opening_prices` (sudah dibuat) | Harga lot stok awal dan total di purchases |
| `record_opening_payables`, `void_opening_payable` (sudah dibuat) | payables tanpa asal, nomor UL kalau notanya tanpa nomor, dan suppliers yang baru |
| `record_opening_stock` (sudah dibuat) | stock_openings, product_items untuk kode lama, stock_movements |
| `void_opening_stock` (sudah dibuat) | stock_openings ditandai batal, baris balik di stock_movements |
| `start_stock_count` (sudah dibuat) | stock_counts, nomor opname |
| `save_counted_model`, `remove_counted_model` (sudah dibuat) | stock_count_items |
| `finish_stock_count` (sudah dibuat) | stock_count_items diberi alasan, stock_movements untuk selisihnya, stock_counts ditandai selesai |
| `void_stock_count` (sudah dibuat) | stock_counts ditandai batal, baris balik di stock_movements |
| `send_goods` (sudah dibuat) | delivery_notes, delivery_note_items, stock_movements (keluar dari asal), nomor surat jalan |
| `receive_goods` (sudah dibuat) | delivery_note_items diisi, stock_movements (masuk ke tujuan), delivery_notes ditandai diterima |
| `settle_delivery_difference` (sudah dibuat) | delivery_note_items, stock_movements di asal kalau barangnya kembali ke stok pengirim |
| `void_delivery` (sudah dibuat) | delivery_notes ditandai batal, baris balik di stock_movements |
| `record_past_model` (sudah dibuat) | product_models tanpa potongan |
| `correct_purchase` (sudah dibuat) | Lot, supplier, jatuh tempo, catatan, dan total di purchases, selisihnya di cash_movements atau payables |
| `correct_opening_payable` (sudah dibuat) | Nomor, jumlah, dan jatuh tempo utang lama di payables |
| `void_purchase` (sudah dibuat) | purchases dan payables ditandai batal, baris balik di cash_movements |
| `void_transaction` **[Saran]** | baris balik di semua buku mutasi terkait, audit_log |

## RLS

- Baca dan tulis hanya baris dengan `brand_id` milik staf yang login, dicek lewat `staff_brand_roles` dan `company_owners`.
- Kebijakan memakai fungsi di skema `private`: `accessible_brand_ids()`, `managed_brand_ids()`, `owned_brand_ids()`. Rinciannya di `docs/keputusan/2026-12-25-tabel-dasar-dan-akses.md`.
- Hak tabel dibuka satu per satu dengan `grant` di migrasi, sampai ke kolomnya.
- Kolom modal, HPP, upah, gaji hanya lewat view atau fungsi yang mengecek izin.
- Staf berstatus menunggu tidak bisa membaca apa pun.
- Fungsi `security definer` wajib `set search_path` dan cek peran.
