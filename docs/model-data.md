# Model data

Draf awal. Kolom detail ditentukan saat modulnya dibangun, lalu file ini diperbarui di PR yang sama.

## Aturan umum

- Nama tabel: istilah usaha bahasa Indonesia. Kolom teknis: bahasa Inggris (`id`, `brand_id`, `status`, `created_at`, `created_by`, `archived_at`).
- Setiap tabel usaha: `brand_id uuid NOT NULL`, indeks `brand_id`, RLS aktif, kebijakan baca dan tulis.
- `id` uuid. **[Saran]** `gen_random_uuid()`.
- Uang `bigint` (rupiah bulat). Yard `numeric(12,2)`. Jumlah pcs `integer`. Waktu `timestamptz`.
- Master punya `archived_at` (arsip, bukan hapus).
- Transaksi punya `status` dan, kalau dibatalkan, `dibatalkan_at`, `dibatalkan_oleh`, `alasan_batal`. Pembatalan menulis baris balik di buku mutasi.
- Baris mutasi menyimpan `sumber_tipe` dan `sumber_id`.

## Kelompok tabel

| Kelompok | Tabel | Catatan |
|---|---|---|
| Dasar | `perusahaan`, `brand`, `brand_pengaturan`, `lokasi`, `staf`, `staf_brand_peran`, `ukuran` | Peran owner di tingkat perusahaan |
| Izin | **[Saran]** `staf_izin` (staf, brand, izin) | Izin: lihat_modal, ubah_harga, batal_transaksi, lihat_gaji. Hanya owner yang boleh menulis |
| Master | **[Saran]** `alasan_reject` (nama, salah_jahit boolean), `supplier`, `bahan`, `jenis_bahan`, `warna`, `alat`, `tukang_potong`, `penjahit` **[Saran: digabung jadi `pekerja` dengan jenis kerja jahit/finishing]**, `pekerjaan_finishing`, `tarif_finishing` (pekerjaan, model opsional, tarif, berlaku_mulai), `model`, `model_bahan`, **[Saran]** `periode` | `bahan`: kode vendor, jenis, singkatan 3 huruf unik per brand, satuan yard atau panel. `tukang_potong`: inisial unik per brand |
| Bahan | `bahan_masuk`, `bahan_keluar` | `bahan_masuk` = satu lot. `bahan_keluar` selalu menyimpan lot asal |
| Alat | `alat_beli`, `alat_pakai` | `alat_pakai` per kode model |
| Produksi | `cutting`, `cutting_ukuran`, `kirim_jahit`, `setor_jahit`, `finishing`, `finishing_kerja` (kode model, pekerjaan, pekerja, pcs, tarif saat itu) | `kirim_jahit` punya surat jalan. `setor_jahit` dan `finishing` mencatat reject dan alasan |
| Stok | `stok_mutasi` + view saldo | Tipe: masuk, pindah, jual, retur, opname |
| Toko | `penjualan`, `penjualan_item` (simpan jenis harga yang dipakai: seri atau satuan), `retur`, `surat_jalan`, `pesanan` | `penjualan_item` per barang (model + warna + ukuran), dengan tanda seri dan nomor grup seri. **[Saran]** `model_warna` menentukan isi seri, `model` punya `harga_satuan` (wajib) dan `harga_seri` (boleh kosong) |
| Uang | `akun_kas`, `kas_mutasi`, `pindah_dana`, `tutup_kas`, `utang_tempo`, `bayar_tempo` | `akun_kas`: laci toko atau rekening. `kas_mutasi`: akun, kategori, sumber. Pindah dana = dua baris (keluar dan masuk) dalam satu transaksi |
| Orang | `upah_periode`, `kasbon_mutasi`, `gaji`, `gaji_komponen`, **[Saran]** `penyesuaian_bayar` (orang, jenis, arah tambah/potong, jumlah bigint, alasan, periode, status menunggu/dibayar/batal, dibayar_di nota upah atau gaji), `jenis_penyesuaian` | `kasbon_mutasi` untuk penjahit dan staf |
| Modal | `biaya_model`, view `hpp_model` | `biaya_model`: puring dan bordir per kode model. Finishing dihitung dari `finishing_kerja` |
| Jejak | `audit_log`, `nomor_dokumen` | `audit_log`: brand_id, tabel, data_id, nomor_dokumen, aksi (tambah, ubah, arsip, pulihkan, batal, izin), sebelum jsonb, sesudah jsonb (hanya kolom berubah), staf_id, waktu, perangkat, versi_app, alasan, izin_id, izin_dari (owner), **[Saran]** hash_sebelumnya. Diisi trigger di setiap tabel usaha. Hanya insert. `staf_izin` menyimpan diberikan_oleh dan diberikan_at |
| Pendukung | **[Saran]** `draf_form` (brand_id, nama formulir, data_id opsional, isi jsonb, dimulai_oleh, terakhir_oleh, sedang_diisi_oleh, sedang_diisi_at, diubah_at; RLS sesuai izin fitur, kolom rahasia lewat view; dibersihkan otomatis setelah 14 hari; perubahan tercatat di `audit_log`), `log_error`, `laporan_masalah`, `notifikasi`, `push_langganan` | |

## Kode model

`<inisial>-<nomor 3 digit>-<singkatan bahan utama>`, contoh `W-002-VCS`.

- Nomor urut per tukang potong.
- Bahan utama = bahan dengan pemakaian terbanyak di model itu, bisa diganti staf.
- Nomor dimulai lagi dari 001 setiap tutup buku tahunan. **[Saran]** tabel `periode` (brand_id, nama misal "2027", mulai, selesai, aktif) dan `model.periode_id`.
- Unik per brand dalam satu periode: unique (brand_id, periode_id, kode).
- Tabel lain menyimpan `model_id`, tidak pernah teks kode.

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
| `jual_barang` | penjualan, penjualan_item, stok_mutasi (jual), kas_mutasi (masuk), nomor struk |
| `bayar_upah` | upah_periode (jahit dan finishing), penyesuaian_bayar yang menunggu (ditandai dibayar), kasbon_mutasi (potongan), kas_mutasi (keluar), nomor nota |
| `catat_potong` **[Saran]** | cutting, cutting_ukuran, bahan_keluar per lot, kode model |
| `bahan_masuk` **[Saran]** | bahan_masuk, kas_mutasi atau utang_tempo |
| `batal_transaksi` **[Saran]** | baris balik di semua buku mutasi terkait, audit_log |

## RLS

- Baca dan tulis hanya baris dengan `brand_id` milik staf yang login, dicek lewat `staf_brand_peran`.
- Kolom modal, HPP, upah, gaji hanya lewat view atau fungsi yang mengecek izin.
- Staf berstatus menunggu tidak bisa membaca apa pun.
- Fungsi `security definer` wajib `set search_path` dan cek peran.
