# Bayar tempo supplier, 26 Desember 2026

Menerapkan bagian utang tempo di PRD 4.12.

**Aturannya:** satu pembayaran (`payable_payments`) untuk satu supplier, dibagi ke satu atau beberapa nota (`payable_payment_items`), dan menulis satu baris kas. Sisa nota tidak disimpan, selalu dihitung di view `private.payable_balances`: jumlah nota dikurangi pembayaran yang tidak batal.

## Di layar

- Tombol Bayar di tiap baris mengisi supplier, nota, dan sisanya. Tinggal pilih akun, lalu Simpan.
- Membayar beberapa nota: centang notanya. Kalau jumlahnya diubah jadi lebih kecil, nota yang jatuh tempo duluan dilunasi dulu, dan hasil pembagiannya terlihat sebelum disimpan.
- Kalau dibuka tanpa memilih nota, yang tercentang adalah nota yang sudah lewat atau jatuh tempo dalam 7 hari. Kalau tidak ada, nota yang paling dekat.

## Menunggu dan Cari

- Nota yang jatuh tempo dalam 7 hari atau sudah lewat muncul di Menunggu untuk owner dan keuangan, dan membuka daftarnya yang sudah tersaring.
- Pencarian utama menemukan catatan uang, pembayaran tempo, dan kategori uang, hanya untuk owner dan keuangan. Nominalnya tidak dicari.

## Default

- Tidak bisa membayar lebih dari sisa nota. Uang muka ke supplier belum ada.
- Jatuh tempo minggu ini berarti dalam 7 hari ke depan, termasuk yang sudah lewat.
- Pembelian yang temponya sudah dibayar tidak bisa dibatalkan. Batalkan pembayarannya dulu.
- Membatalkan pembayaran ikut aturan umum: milik sendiri dalam 15 menit, sesudahnya perlu izin Batalkan transaksi. Uangnya kembali ke akun, notanya terbuka lagi.
- Hanya owner dan keuangan yang melihat dan membayar tempo. Nominal di riwayat tertutup untuk yang tidak punya izin lihat modal, sama seperti kas.
- Daftar tempo menyembunyikan yang lunas, kecuali dicari dengan nomornya atau lewat filter.
