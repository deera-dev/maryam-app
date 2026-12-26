# Gaji bulanan staf, 26 Desember 2026

Menerapkan PRD 4.13. Hitungannya:

```
gaji diterima = gaji pokok + tunjangan − potongan tetap + bonus − denda − potongan kasbon
```

## Komponen gaji
- Tiap staf punya satu gaji pokok, dan boleh punya beberapa tunjangan dan potongan tetap yang diberi nama.
- Komponen berlaku mulai bulan tertentu. Kenaikan gaji untuk bulan depan bisa diisi sekarang tanpa mengubah bulan ini. Menyimpan lagi mengganti semua komponen mulai bulan itu.
- Potongan tetap tidak boleh lebih besar dari gaji pokok dan tunjangannya.
- Gaji yang sudah dibayar tidak ikut berubah kalau komponennya diganti.

## Bayar gaji
- Satu langkah, satu transaksi: slip dibuat, bonus dan denda yang menunggu ikut masuk, kasbon dipotong, dan kas keluar satu baris per slip. Tidak ada tahap kunci seperti upah Sabtu.
- Satu orang dibayar sekali per bulan. Yang salah dibatalkan dengan alasan: uangnya kembali ke kas, kasbonnya kembali, dan bulannya bisa dibayar lagi.
- Layarnya mengirim total yang dilihat orang. Kalau di database totalnya sudah beda, pembayarannya ditolak supaya dicek lagi.

## Yang boleh melihat
- Owner, dan admin atau keuangan yang diberi izin **Lihat gaji**. Izinnya saja tanpa peran itu tidak cukup. Admin tanpa izin itu tidak melihat apa pun, termasuk drafnya.
- Gaji sendiri hanya bisa dilihat, tidak bisa diubah, dibayar, atau dibatalkan sendiri, termasuk bonus, denda, dan kasbonnya (keputusan Denny, 26 Des 2026). Yang dikecualikan hanya owner. Dijaga trigger `keep_own_salary` di empat tabelnya, jadi fungsi baru ikut terjaga.
- Staf tidak bisa membuka slipnya sendiri di aplikasi. Slipnya dicetak atau dikirim oleh yang membayar.
- Baris gaji dan kasbon staf di kas (`salary_payment`, `staff_cash_advance`) hanya bisa dibaca yang boleh melihat gaji. Saldo akun tetap benar untuk semua orang keuangan, karena dijumlah lewat `private.cash_balance`.
- Pencarian menemukan gaji staf (dari namanya) dan slip gaji (dari nomornya) hanya untuk mereka, tanpa angka di hasilnya. Hitungan "staf belum digaji" di Menunggu juga hanya untuk mereka.
- Riwayat staf tidak menyebut gaji sama sekali. Riwayat gaji ada di halaman gajinya sendiri.

## Kasbon staf
- Bukunya sama dengan pekerja borongan (`cash_advance_movements`), dengan `staff_salary_id` menggantikan `worker_id`.
- Uangnya selalu langsung keluar dari akun kas yang dipilih. Tidak ada pilihan ikut gaji.

## Pilihan sendiri, belum ditanyakan
- **[Default]** Tanggal gajian: hari terakhir setiap bulan. Bisa diganti di layar Gaji staf. Lewat tanggal itu, gaji yang belum dibayar masuk Menunggu.
- **[Default]** Potongan kasbon paling banyak sebesar sisa kasbon dan gaji bulan itu. Pekerja borongan boleh lebih dari upahnya (keputusan Denny, 26 Des 2026), staf belum.
- **[Default]** Isian awal potongan kasbon sama dengan slip terakhir.
- **[Default]** Denda yang lebih besar dari gajinya menunggu bulan berikutnya, sama seperti upah.
- **[Default]** Bonus dan denda ikut gaji bulan tanggalnya, atau bulan berikutnya kalau bulan itu sudah dibayar.
- **[Default]** Gaji bulan depan belum bisa dibayar. Kalau perlu lebih awal, catat sebagai kasbon.
- **[Default]** Staf yang akunnya ditutup tetap ada di daftar sampai komponennya dikosongkan, supaya gaji terakhirnya bisa dibayar. Yang ditutup tidak ikut tercentang waktu membayar semua orang.
- **[Default]** Nomor slip memakai awalan yang sama dengan nota upah.

## Bonus dan denda
Disimpan di `salary_adjustments`, terpisah dari `pay_adjustments` milik pekerja borongan, karena yang boleh membaca berbeda.

## Belum ada
- Gaji untuk orang yang belum punya akun staf, rekening staf, gaji prorata, absen, dan pajak.
