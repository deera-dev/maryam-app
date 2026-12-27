# Istilah

Kolom **Istilah** dipakai di tampilan dan di docs. Kolom **Nama di kode** dipakai di kode dan database, satu istilah satu nama. Kalau ada istilah baru, tambahkan di sini dulu, baru dipakai di kode.

Nama di kode ditulis tunggal. Tabelnya jamak, misal `sale` jadi `sales`. Di TypeScript bentuknya mengikuti camelCase dan PascalCase, misal `cashAdvance` dan `CashAdvance`.

| Istilah | Nama di kode | Arti |
|---|---|---|
| Brand | `brand` | Merek gamis. Maryam sekarang, Ameena dan Chaira nanti |
| Lokasi | `location` | Gudang bahan, gudang barang jadi, atau toko milik satu brand |
| Owner | `owner` | Pemilik usaha, satu untuk semua brand |
| Developer | `developer` | Pembuat aplikasi. Bisa semua yang owner bisa, ditambah mengganti kata sandi orang lain. Dicatat di `company_developers`, hanya lewat SQL |
| PJ harian | - | Penanggung jawab harian dari tim om |
| Hari dipakai | `go_live` | Hari aplikasi mulai dipakai untuk kerja harian dengan data asli |
| Supplier / vendor | `supplier` | Penjual bahan |
| Kode vendor | `vendor_code` | Kode bahan dari supplier, misal `MJF 256`. Nomor serinya (`/ 2`) dicatat per warna |
| Jenis bahan | `fabric_type` | Motif, polos, puring, brukat, dan lainnya |
| Singkatan bahan | `fabric.short_code` | 3 huruf per bahan untuk kode model, misal VCS. Sama untuk semua warnanya |
| Puring | `lining` | Kain lapisan dalam |
| Brukat | `lace` | Kain renda |
| Yard | `yard` | Satuan panjang kain. 1 yard = 91,44 cm |
| Panel | `panel` | Satuan untuk bahan yang dihitung dan dibeli per panel, bukan per yard |
| Tambahan / potongan manual, tampil sebagai Bonus dan denda | `pay_adjustment` (`addition` / `deduction`) | Uang di luar gaji atau upah tetap yang dicatat tangan dengan alasan, misal bonus, persenan, THR, denda |
| Jenis tambahan, jenis potongan | `addition_kind`, `deduction_kind` | Pilihan jenis untuk bonus dan denda, misal THR, lembur, ganti barang rusak. Sama untuk upah dan gaji |
| Persenan | `commission` | Bagian persen dari hasil, misal dari penjualan, dicatat sebagai tambahan manual dalam rupiah |
| Riwayat | `history`, tabel `audit_log` | Catatan lengkap setiap perubahan data: sebelum, sesudah, siapa, kapan, alasan, pemberi izin |
| Periode | `fiscal_period` | Satu putaran nomor kode model, dari tutup buku ke tutup buku berikutnya (setahun). Misal Periode 2027 |
| Tutup buku | `close_fiscal_period`, `reopen_fiscal_period` | Menutup periode nomor kode, setahun sekali. Nomor kode model dimulai lagi dari 001 |
| Isian tabel | `entry_table` | Banyak baris yang diisi atau ditempel, lalu disimpan sekali |
| Pembelian | `purchase` | Satu kali belanja bahan atau alat ke satu supplier, dengan nomor `BL-2612-0001` |
| Lot | `fabric_lot` | Satu warna dari satu pembelian bahan, dengan kode, sisa, dan harga sendiri |
| Tunai / tempo | `cash` / `credit` | Dibayar langsung / dibayar belakangan |
| Jatuh tempo | `due_date` | Batas bayar pembelian tempo |
| Alat | `supply` | Bahan pendukung: benang, jarum, kancing, label, plastik packing |
| Alat masuk | `supply_lot` | Isi satu pembelian alat, dengan sisanya sendiri |
| Sisa alat | `supply_stock` | Jumlah yang dibeli dikurangi yang sudah dipakai |
| Cukup, menipis, habis | `supply_level`: `enough`, `low`, `used_up` | Menipis artinya sisa sudah sama dengan atau di bawah batas minimum |
| Pemakaian alat | `supply_usage` | Alat yang dipakai untuk satu kode model |
| Batas minimum | `supply.minimum_quantity` | Diisi per alat, boleh kosong |
| Tukang potong | `cutter` | Orang yang memotong kain, bukan akun staf |
| Gelaran | `spreads` | Berapa kali kain digelar untuk satu potongan, menentukan tarif potong |
| Tarif potong | `cutting_rate` | Upah per pcs untuk satu jumlah gelaran, berlaku mulai satu tanggal |
| Koreksi upah | `wage_correction` | Selisih upah yang sudah dikunci di nota dengan upah yang benar, masuk nota berikutnya |
| Upah potong | `cutting_wage` | Tarif potong × semua hasil potong satu kode |
| Inisial | `cutter.initials` | 1 atau 2 huruf di depan kode model, unik per brand |
| Kartu WO | `work_order` | Perintah potong yang dicetak sebelum kainnya dipotong. Kodenya sama dengan kode model hasilnya |
| Kode pola | `work_order.pattern_code` | Pola baju yang dipakai tukang potong, teks bebas |
| Kain kombinasi | `work_order_combinations` | Kain selain bahan utama di kartu WO |
| Perubahan dari sampel | `work_order.change_note` | Kosong berarti ikut sampel |
| Cutting / potong | `cutting` | Tahap memotong kain |
| Kode model | `product_model.code` | Kode satu kali potong, misal W-002-VCS: inisial, nomor urut per tukang potong, singkatan bahan utama |
| Bahan utama | `main_fabric` | Bahan dengan pemakaian terbanyak di satu potongan. Singkatannya masuk kode model |
| Hasil potong | `cutting_result` | Jumlah pcs per warna dan ukuran dari satu potongan |
| Potongan belum diisi kainnya | `unfilled_cut` | Potongan dari Doubleco yang jumlahnya dihitung dari kartu (`is_counted_by_cards`) dan pemakaian kainnya belum dicatat gudang |
| Ukuran | `size` | Midi, midi jumbo, standar, jumbo (daftar per brand) |
| Penjahit | `worker` dengan `does_sewing` | Orang yang menjahit potongan, biasanya di luar |
| Serahkan / Terima | `hand_over` / `receive` | Dua tekan saat barang pindah tahap |
| Kartu jahit | `sewing_card` | Kartu ber-QR untuk satu ikat barang yang dijahit. Bukti serah terima ke penjahit |
| Ikat | `bundle` | Tumpukan potongan satu ukuran yang dibawa satu penjahit. Satu ikat satu kartu |
| Sekali bikin kartu | `card_batch_id` | Semua kartu dari banyak kode yang disimpan bersama, lalu dicetak bersama |
| Kode yang belum punya kartu | `uncarded_cut` | Kode yang sudah dipotong tapi masih ada pcs yang belum jadi kartu jahit |
| Kartu yang belum selesai diperiksa | `uninspected_cards` | Kartu jahit yang sudah disetor tapi masih ada pcs yang belum dinyatakan lolos atau rusak, termasuk yang lagi diperbaiki |
| Setor | `hand_in` | Penjahit mengembalikan barang yang sudah dijahit |
| Setor banyak kartu | `record_hand_ins` | Banyak kartu disetor, dan kalau dipilih sekalian diperiksa, dalam satu kali simpan. Drafnya `sewing_hand_in` |
| Pemeriksaan | `inspection` | Mengecek barang yang disetor. Bisa beberapa putaran kalau ada yang diperbaiki |
| Usulan potongan, tampil sebagai Potong upah | `deduction_proposal` | Potongan upah untuk barang rusak permanen karena salah jahit, menunggu keputusan owner |
| Belum tuntas | `is_incomplete` | Kartu yang sudah disetor tapi sebagian barangnya menyusul |
| Reject | `reject` | Barang gagal cek, dicatat dengan alasan |
| Salah jahit | `is_sewing_fault = true` | Penyebab reject dari penjahit. Yang rusak permanen bisa dipotong dari upah kalau owner setuju |
| Bukan salah jahit | `is_sewing_fault = false` | Penyebab reject dari kain atau potongan. Tidak dipotong dari upah |
| Lolos | `passed` | Barang yang lulus cek finishing |
| Finishing | `finishing` | Pekerjaan setelah jahit: buang benang, gosok, label, lipat, seri, pasang kancing, packing |
| Pekerjaan finishing | `finishing_task` | Satu jenis kerja finishing dengan harga borongan per pcs |
| Upah finishing | `finishing_rate` / `finishing_wage` | Upah per pcs untuk satu pekerjaan, umum atau khusus satu model / total upahnya di satu nota |
| Hasil kerja finishing | `finishing_work_log` | Satu pekerja, satu pekerjaan, satu kode model, dan jumlah pcs-nya |
| Rusak di finishing | `finishing_defect` | Barang yang diperbaiki penjahit (`repair`) atau rusak permanen (`rejected`), ditemukan setelah lolos pemeriksaan jahit |
| Serahan ke gudang | `finishing_batch` | Barang selesai yang diserahkan finishing, menunggu diterima gudang |
| Borongan | `piece_rate` | Dibayar per pcs yang dikerjakan, bukan gaji tetap |
| Gosok | `ironing` | Setrika |
| Seri | `color_set` | Satu kode model, semua warnanya, dalam satu ukuran. Contoh: A-101-VCS midi, 5 warna = 1 seri isi 5 pcs. Penjualan grosir biasanya per seri, kadang satuan |
| Satuan | `single_piece` | Penjualan per pcs, bukan per seri |
| Bisa dijual | `sellable` | Kode model yang stoknya ada di toko itu |
| Cara bayar | `payment_method`: `cash`, `transfer`, `qris` | Satu penjualan satu cara bayar |
| Harga biasa | `listed_price` | Harga ukuran itu di data produk saat dijual. Harga yang dipakai di `price` |
| Rekening toko, tampil sebagai Pembayaran | `store_accounts` | Rekening untuk transfer dan QRIS satu toko |
| Semi grosir | `semi_wholesale` | Kebanyakan jual per seri, kadang satuan |
| Surat jalan | `delivery_note` | Dokumen kirim barang ke penjahit atau toko |
| Barang di surat jalan | `delivery_note_item` | Jumlah dikirim dan jumlah yang datang untuk satu barang |
| Sedang dikirim | `goods in transit` | Sudah keluar dari lokasi asal, belum diterima di tujuan |
| Penyelesaian selisih kiriman | `difference_settlement`: `back_at_sender`, `accepted` | Kembali ke stok pengirim, atau diterima apa adanya |
| Upah | `wage` | Bayaran penjahit per pcs setor |
| Tingkat upah | `wage_level`: `easy`, `medium`, `hard` | Kesulitan menjahit satu model. Tampil sebagai S, M, L. Bukan ukuran baju |
| Tarif upah | `wage_rate` | Upah per pcs untuk satu tingkat, berlaku mulai tanggal tertentu |
| Upah WO | `work_order_wage` | Tingkat dan upah khusus yang dipilih saat WO dibuat, disalin ke modelnya waktu dipotong |
| Tempat jahit luar, CMT | `sewing_workshop` | Usaha jahit lain yang ikut menjahit potongan, dengan harga sendiri. Tidak ikut gajian Sabtu |
| Kasbon | `cash_advance` | Pinjaman penjahit atau staf, dipotong saat upah atau gaji |
| Gaji | `salary` | Bayaran staf: pokok, tunjangan, potongan |
| Gaji satu staf | `staff_salary` | Data gaji satu orang di satu brand: komponen, slip, bonus, dan kasbonnya |
| Komponen gaji | `salary_component`: `base`, `allowance`, `fixed_deduction` | Gaji pokok, tunjangan, dan potongan tetap tiap bulan |
| Slip gaji | `salary_payment` | Bukti bayar gaji satu orang untuk satu bulan |
| Bonus dan denda staf | `salary_adjustment` | Sama dengan bonus dan denda pekerja, tapi ikut gaji bulanan |
| Kasbon staf | `staff_cash_advance` | Kasbon yang dipotong dari gaji, di buku mutasi yang sama dengan pekerja |
| Tanggal gajian | `pay_day` | Tanggal gaji dibayar tiap bulan. 31 berarti hari terakhir |
| HPP | `cogs` / `unit_cost` | Biaya membuat satu pcs: bahan (termasuk puring), alat dan aksesoris (termasuk bordir), upah, dan finishing. Di layar selalu ditulis HPP, bukan modal (keputusan Denny, 26 Des 2026) |
| HPP sementara | `product_model_cost` | Biaya bahan dan alat satu kode model dibagi pcs hasil potong, sebelum upah dan finishing dihitung |
| Biaya tetap | `fixed_cost`, `fixed_cost_sheet` | Biaya yang sama untuk semua model (gaji, listrik, sewa, toko), dibagi rata ke tiap pcs. Satu daftar berlaku mulai satu tanggal |
| HPP sejauh ini | `cost_so_far` | HPP dari yang sudah tercatat, selama masih ada yang belum |
| HPP produksi | `production_cost` | HPP lengkap sampai jadi barang, termasuk biaya tetap |
| HPP masuk toko | `store_costs` | HPP produksi ditambah biaya tetap satu toko |
| Belum dicatat | `cost_gap` | Bagian HPP yang belum ada catatannya |
| Biaya yang diketik | `product_model_cost_item`, `cost_part` | Satu baris biaya yang diketik di Isi HPP. `for_pieces`: untuk berapa baju |
| Harga dasar | `standard_cost` | Harga alat dan aksesoris yang masuk ke HPP semua kode |
| Rugi reject | `reject_loss` | Bagian HPP yang berasal dari barang reject akhir |
| Nomor dokumen / awalan | `document_number` / `document_prefix` | Misal SJ-2612-0001. Jenisnya `delivery_note`, `receipt`, `payment_slip`, `purchase`, `sales_order` |
| Buku mutasi | `ledger`, tabel berakhiran `_movements` | Tabel yang mencatat setiap kejadian sebagai satu baris |
| Barang | `product_item` | Satu kode model dalam satu warna dan satu ukuran. Yang dihitung di stok |
| Mutasi stok, tampil sebagai Keluar masuk stok | `stock_movement` | Satu baris barang masuk (plus) atau keluar (minus) di satu lokasi |
| Asal mutasi stok | `stock_source`: `production`, `opening_stock`, `stock_count`, `delivery_note`, `sales_order`, `order_return`, `sale`, `sales_return` | Kejadian yang mengubah stok |
| Produk | `product` | Satu kode model dilihat dari sisi jualnya: foto, harga, ukuran, dan stok. Datanya tetap di `product_models` |
| Harga jual | `product_price` | Harga per pcs untuk satu ukuran dari satu kode model |
| Belum masuk stok | `product_level`: `not_stocked` | Kode yang belum pernah ada di gudang barang jadi atau toko. Beda dari `used_up`, yang sudah habis |
| Yang belum diisi | `product_gap`: `photo`, `price` | Produk tanpa foto, atau yang salah satu ukurannya belum berharga |
| Stok awal | `stock_opening` | Barang yang sudah ada sebelum aplikasi dipakai |
| Stok awal bahan, stok awal alat | `opening_material`: `fabric_opening`, `supply_opening` | Kain dan alat yang sudah ada sebelum aplikasi dipakai. Disimpan sebagai `purchases` dengan `payment` = `opening` |
| Harga belum diisi | `unpriced` | Lot stok awal yang harganya belum diketahui. HPP yang memakainya belum lengkap |
| Utang lama | `opening_payable` | Nota supplier yang belum lunas sebelum aplikasi dipakai |
| Kode lama | `past_model` | Kode model yang potongannya tidak pernah dicatat di aplikasi |
| Seri lengkap | `set_count` | Jumlah seri yang semua warnanya ada di satu lokasi |
| Stok opname | `stock_count` | Hitung fisik stok, selisih dicatat dengan alasan |
| Barang yang dihitung | `stock_count_item` | Jumlah tercatat dan jumlah hitungan satu barang di satu opname |
| Alasan selisih | `stock_difference_reason`: `lost`, `damaged`, `misrecorded`, `other` | Hilang, rusak, salah catat, atau lainnya dengan penjelasan |
| Penjaga lokasi | `location keeper` | Distribusi untuk semua lokasi, kasir untuk tokonya sendiri |
| Retur | `sales_return` | Barang dikembalikan pembeli |
| Uang kembali | `refund` | Uang yang dibalikin ke pembeli saat retur. Beda dari kembalian (`change`) |
| Pesanan | `sales_order` | Barang yang dipesan reseller atau pembeli online, dikirim dari gudang atau toko. Beda dari kartu WO (`work_order`) |
| Pesanan wilayah, tampil sebagai Reseller | `sales_order.kind = 'regional'` | Pesanan reseller di daerah |
| Pesanan online | `sales_order.kind = 'online'` | Pesanan dari pembeli online |
| Status pesanan | `sales_order_status`: `new`, `packed`, `sent`, `received`, `voided` | Baru, dikemas, dikirim, diterima, dibatalkan |
| Status bayar | `order_payment_status`: `unpaid`, `partly_paid`, `paid` | Belum dibayar, dibayar sebagian, lunas |
| Retur pesanan | `order_return` | Barang pesanan yang dikembalikan sebagian atau semuanya |
| Uang kembali pesanan | `order_refund` | Lebih bayar yang dikembalikan ke pemesan |
| Lebih bayar | `credit` | Uang pemesan yang lebih dari tagihannya, bisa dikembalikan atau dipakai di pesanan lain |
| Batas utang | `debt_limit` | Utang terbesar yang boleh dimiliki satu reseller. Kosong berarti tanpa batas |
| Reseller | `reseller` | Pembeli tetap di satu wilayah yang menjual lagi |
| Cara jual, tampil sebagai Jual per | `sale_unit`: `color_set`, `single_piece` | Per seri atau satuan |
| Sudah dipesan | `promised` | Barang di pesanan lain yang belum dikirim |
| Bagian menu | `section` | Satu dari sebelas menu, berisi beberapa halaman yang sejenis |
| Pencarian utama, tampil sebagai Cari | `search_everything` | Satu kotak untuk mencari semua data dan fitur |
| Jenis hasil | `search_kind` | Misal produk, kartu jahit, atau pekerja. Hanya yang boleh dibuka orang itu |
| Fitur | `feature` | Halaman atau aksi yang bisa dicari, misal Terima bahan |
| Pintasan | `shortcut` | Tombol besar di Beranda untuk kerja harian satu peran |
| Menunggu | `waiting_work` | Pekerjaan yang menunggu orang ini, dihitung di database dan tampil di Beranda |
| Akun kas | `cash_account` | Tempat uang: laci kasir tiap toko atau rekening bank |
| Pindah dana | `cash_entry` jenis `transfer` | Uang pindah antar akun kas, misal setor tunai ke bank. Tidak mengubah total kas |
| Tutup kas | `cash_closing` | Kasir menghitung uang fisik di akhir hari |
| Arsip | `archive`, kolom `archived_at` | Data master yang tidak dipakai lagi, tetap ada di laporan |
| Notifikasi, lonceng | `notification` | Satu kabar untuk satu orang, disimpan dan tampil di lonceng |
| Ringkasan harian | `daily_summary` | Jumlah kejadian satu hari, dikirim ke HP pada jam yang diatur |
| Notifikasi HP | `push_device` | Perangkat yang dipakai seseorang untuk menerima notifikasi |
| Batal | `void`, kolom `voided_at` | Transaksi yang dibatalkan dengan alasan, tidak dihapus |

## Istilah lain yang dipakai di kode

| Istilah | Nama di kode | Arti |
|---|---|---|
| Bahan | `fabric` | Kain yang dibeli, termasuk puring dan brukat |
| Bahan masuk / keluar | `fabric_lot` / `fabric_usage` | Satu pembelian / pemakaian saat potong |
| Warna bahan, seri warna | `fabric_colorway` | Satu warna dari satu bahan, dengan angka setelah garis miring di kode vendor. Beda dari seri penjualan (`color_set`) |
| Sisa bahan | `fabric_stock` | Jumlah lot dikurangi yang sudah dipakai |
| Modal bahan | `fabric_capital` | Uang yang tertanam di bahan: total harga yang dibeli, terpakai, dan belum terpakai. Ini tetap disebut modal bahan, karena bukan biaya per pcs |
| Daftar nama | `name_list` | Data master yang hanya berisi nama: jenis bahan, warna, jenis alat |
| Model, potongan | `product_model` | Gamis yang punya satu kode model, hasil satu kali potong. Bukan `model` saja, supaya tidak tertukar dengan istilah pemrograman |
| Warna | `color` | |
| Kirim jahit | `sewing_dispatch` | Potongan dikirim ke penjahit |
| Penjualan / struk | `sale` / `receipt` | |
| Pembeli | `customer` | Orang atau toko yang belanja: reseller, pembeli online, atau pembeli di toko |
| Belanja lewat | `customer_channel`: `reseller`, `online`, `store` | Jalur belanja seorang pembeli |
| Belanja, riwayat belanja | `customer_purchase` | Pesanan, penjualan toko, dan retur milik satu pembeli |
| Gabungkan, pisahkan | `merge`, `separate` | Dua catatan pembeli dianggap satu orang, dan bisa dipisah lagi |
| Nomor yang sama | `phone_key` | Nomor HP tanpa spasi, strip, dan awalan negara, untuk mengenali pembeli |
| Utang tempo / bayar tempo | `payable` / `payable_payment` | Utang ke supplier dan pembayarannya, boleh sebagian dan boleh untuk beberapa nota sekaligus |
| Laci kasir / rekening bank | `cash_drawer` / `bank_account` | Jenis akun kas |
| Uang masuk dan keluar | `cash_movement` | Satu baris per kejadian. Masuk plus, keluar minus |
| Baris balik | `reversed_movement_id` | Baris kas yang membatalkan baris lain |
| Catatan uang | `cash_entry` | Uang masuk lain, uang keluar lain, pindah dana, atau saldo awal yang dicatat sendiri |
| Kategori uang | `cash_category` | Golongan uang masuk atau keluar, misal Listrik dan air |
| Biaya usaha | `business_expense` | Uang keluar yang mengurangi untung, di luar yang sudah masuk HPP |
| Asal uang | `money_source` | Kejadian yang menulis kas atau utang, misal pembelian |
| Staf | `staff` | Bentuk tunggal dan jamaknya sama |
| Pekerja | `worker` | Penjahit, pekerja finishing, atau pembuat sampel. Bukan staf |
| Rekening pekerja | `worker_payment_account` | Rekening bank atau dompet digital tempat upah ditransfer |
| Peran / izin | `role` / `permission` | |
| Peran staf | `admin`, `fabric_warehouse`, `cutting`, `sewing`, `finishing`, `cashier`, `distribution`, `finance` | Admin, gudang bahan, tukang potong, jahit dan setor, finishing, kasir, distribusi, keuangan. Owner bukan peran, dicatat di `company_owners` |
| Izin khusus | `view_cost`, `edit_price`, `void_transaction`, `view_salary` | Lihat HPP dan modal bahan, ubah harga, batalkan transaksi, lihat gaji |
| Setujui / tutup / buka lagi akun | `approve_staff` / `close_staff` / `reopen_staff` | |
| Buatkan akun | `add_staff` | Hanya owner, lewat Edge Function `create-staff` |
| Ganti kata sandi staf | `reset_staff_password` | Hanya developer, lewat Edge Function `set-staff-password` |
| Permintaan kata sandi | `password_request` | Dari halaman "Lupa kata sandi". `waiting`, `approved`, `rejected`, `used`, `expired`: menunggu, disetujui, ditolak, sudah dipakai, tidak berlaku. Lewat Edge Function `forgot-password` |
| Wajib ganti kata sandi | `must_change_password` | Kata sandi sementara dari owner belum diganti orangnya. Selama itu semua data tertutup |
| Hak akses staf | `staff_access` | Gabungan peran, toko, dan izin khusus satu staf di satu brand |
| Riwayat gabungan | `list_history`, `history_tables` | Semua perubahan di satu daftar untuk owner. Satu baris (`save`) adalah satu kali simpan |
| Bagian (di riwayat) | `history_part` | Bagian aplikasi tempat data itu berada: produk, stok, upah, kasir, dan lainnya |
| Kolom rahasia | `secret_columns` | Kolom yang nilainya disembunyikan di riwayat untuk yang tidak punya izinnya |
| Nama pengguna | `username` | Dipakai untuk masuk. Akun tidak memakai email |
| Daftar / masuk | `sign_up` / `sign_in` | |
| Status akun staf | `pending`, `active`, `closed` | Menunggu, aktif, ditutup |
| Jenis lokasi | `fabric_warehouse`, `finished_goods_warehouse`, `store` | Gudang bahan, gudang barang jadi, toko |
| Tercatat / dibatalkan | `recorded` / `voided` | Status transaksi |
| Dipakai / diarsipkan | `in_use` / `archived` | Status data master, misal lokasi dan ukuran. Yang diarsipkan tidak muncul di pilihan baru |
| Menunggu | `pending` | |
| Nota | `payment_slip` | Bukti bayar upah atau gaji |
| Draf | `form_draft` | Isian formulir yang belum disimpan |
| Ambil alih | `take_over` | Melanjutkan draf yang sedang diisi orang lain |
| Panduan | `guide` | Cara pakai aplikasi, `src/app/guide/`. Satu tugas di dalamnya `topic` |
| Tugas harian | `daily_topics` | 3 sampai 5 tugas per peran di Beranda waktu pertama kali buka |
| Mulai baru | `discard` | Membuang draf dan mulai dari formulir kosong |
| Catatan error | `error_log` | Error aplikasi yang digabung per pesan dan layar, tanpa data pribadi |
| Laporan | `report` | `get_report`. Jenisnya `report_kind`: `sales`, `profit`, `stock`, `production`, `wages`, `cash`, `materials`, `rejects` |
| Dihitung per | `counted_by` | `report_grouping`, misal `day`, `month`, `place`, `model`, `document` |
| Tahap produksi | `production_stage`: `uncarded`, `at_sewer`, `to_inspect`, `in_repair`, `at_finishing`, `on_its_way`, `in_warehouse`, `in_transit`, `in_store` | Belum ada kartu, di penjahit, belum diperiksa, diperbaiki, di finishing, ke gudang, di gudang, di jalan, di toko |
| Perjalanan kode | `production_journey` | Setiap tahap satu kode: berapa pcs, siapa dan kapan terakhir |
| Langkah berikutnya | `next_step` | Kerjaan yang memindahkan barang ke tahap berikutnya |
| Laba kotor / laba bersih | `gross_profit` / `net_profit` | Artinya di `docs/keputusan/2026-12-26-laporan.md` |
| HPP belum lengkap | `uncosted` | Pcs terjual yang modal bahannya belum tercatat |
| Laporan masalah | `problem_report` | Laporan staf kalau aplikasi bermasalah. Sumbernya aplikasi, WhatsApp, atau PJ harian |
| Baru / Dikerjakan / Selesai | `new` / `in_progress` / `done` | Status laporan masalah |

## Nama folder fitur

| Dokumen | Folder di `src/features/` |
|---|---|
| `akun.md` | `accounts`, `brand-settings` |
| `bahan.md` | `fabrics`, `suppliers` |
| `alat.md` | `supplies` |
| `cutting.md` | `cutting` |
| `hpp.md` | `cogs` |
| `jahit.md` | `sewing`, `production` |
| `upah-kasbon.md` | `workers`, `wages`, `payroll` |
| `finishing.md` | `finishing` |
| `stok.md` | `products`, `stock`, `stock-counts` |
| `kasir.md` | `pos` |
| `distribusi.md` | `distribution` |
| `keuangan.md` | `finance` |
| `gaji.md` | `salaries` |
| `laporan.md` | `reports`, `notifications` |
| `pendukung.md` | `support` |
