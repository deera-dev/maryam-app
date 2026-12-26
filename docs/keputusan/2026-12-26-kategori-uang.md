# Kategori uang, 26 Desember 2026

Menerapkan bagian kategori di PRD 4.12. Ini dasar bagian keuangan, dipakai juga oleh finishing, gaji, pesanan, dan kasir.

**Aturannya:** setiap baris `cash_movements` punya satu kategori (`cash_category_id`, wajib). Fungsi yang menulis kas tidak perlu mengisinya. Trigger `categorize_cash_movement` mengisi sendiri dari asalnya, jadi `private.move_cash` tetap dipakai seperti biasa.

| Asal | Kategori |
|---|---|
| `purchase` bahan | Belanja bahan |
| `purchase` alat | Belanja alat |
| `payable_payment` | Bayar utang supplier |
| `wage_payment` | Upah borongan |
| `cash_advance` | Kasbon, juga waktu dikembalikan |
| `sale` | Penjualan toko |
| `sales_return` | Retur penjualan |
| `cash_closing` | Selisih kas laci, biaya usaha, juga waktu uangnya lebih |
| Baris balik | Sama dengan baris yang dibatalkan |
| Asal yang belum dikenal | Uang masuk lain atau Uang keluar lain, lihat plus minusnya |

## Menambah asal uang baru

Dua langkah, karena nilai enum baru belum bisa dipakai di migrasi yang sama:

```sql
alter type public.money_source add value 'salary_payment';
```

lalu di migrasi berikutnya, sekali untuk tiap asal:

```sql
select private.add_cash_source('salary_payment', 'Gaji karyawan', 'money_out', true);
```

Isinya: asal, nama kategorinya di layar, `money_in` atau `money_out`, dan apakah termasuk biaya usaha. Fungsi ini membuat kategorinya di semua brand, juga untuk brand yang dibuat nanti, dan memindahkan baris lama yang sempat masuk ke Uang lain. Tes `cash_categories` gagal kalau ada asal yang belum punya kategori.

## Biaya usaha

`is_business_expense` menandai kategori yang mengurangi untung di laporan (PRD 4.14): `untung = penjualan − modal barang terjual − biaya`. Belanja bahan, alat, dan upah borongan tidak ditandai, karena sudah masuk HPP. Kalau ikut ditandai, terhitung dua kali.

## Default

- Kategori awal tiap brand: yang otomatis di atas, ditambah Biaya bank, Listrik dan air, Sewa tempat, Internet dan pulsa, Transport dan ongkir, Makan dan minum, Perawatan mesin dan tempat, Diambil owner, dan Tambahan modal dari owner. Semua bisa diganti namanya.
- Diambil owner dan Tambahan modal dari owner bukan biaya dan bukan pendapatan usaha.
- Kategori otomatis tidak bisa diarsip dan tidak bisa dipilih waktu mencatat sendiri, supaya tidak tercampur dengan buku lain, misal kasbon.
- Pindah dana dan Saldo awal jenisnya `internal`: ikut saldo akun, tapi bukan uang masuk atau keluar usaha.
- Yang melihat dan mengatur kategori: owner dan keuangan, sama dengan yang melihat kas.
- Nomor dokumen: catatan uang memakai awalan `KU`, bayar utang supplier `BT`.
