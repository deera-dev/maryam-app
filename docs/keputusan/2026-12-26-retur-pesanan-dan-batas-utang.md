# Retur sebagian pesanan dan batas utang reseller, 26 Desember 2026

Diminta Denny lewat "Kerjain semuanya". Melengkapi `2026-12-26-pesanan.md`.

## Retur sebagian [Default]

- Dicatat dari halaman pesanannya, setelah barangnya dikirim. Pilih barang yang kembali, lokasi yang menerimanya, dan alasannya (wajib).
- Nilainya memakai harga jual di pesanan itu. Potongan harga dibagi rata, jadi kalau semuanya kembali, jumlahnya persis harga barang setelah potongan. Ongkir tidak ikut kembali.
- Stok masuk lagi ke lokasi yang dipilih, dan tagihan pesanannya turun.
- Kalau pembeli jadi lebih bayar, pilih satu:
  - **Kembalikan sekarang:** uangnya keluar dari akun kas yang dipilih. Ini pilihan awalnya.
  - **Simpan dulu:** tercatat sebagai lebih bayar. Bisa dikembalikan belakangan, atau untuk reseller dipakai membayar pesanan lain dengan satu tekan. Memakainya tidak mengubah kas, karena uangnya sudah masuk sebelumnya.
- Retur bisa dibatalkan dengan aturan yang sama: punya sendiri dalam 15 menit, atau yang punya izin Batalkan transaksi. Barangnya keluar lagi dari stok, dan uang yang dikembalikan masuk lagi.
- Pesanan yang ada returnya tidak bisa dibatalkan atau ditarik ke Dikemas. Batalkan returnya dulu.
- Pembayaran tidak bisa dibatalkan kalau sebagian uangnya sudah dikembalikan atau dipakai.

## Batas utang reseller [Default]

- Diisi owner atau admin di halaman resellernya. Kosong berarti tanpa batas.
- Yang dihitung utang: sisa tagihan pesanan yang barangnya sudah dikirim, dikurangi lebih bayar.
- Pesanan baru tetap bisa dicatat dan dikemas. Yang ditahan **pengirimannya**, kalau utangnya jadi lewat batas.
- Pesanan yang tertahan muncul di Menunggu owner dan admin. Mereka bisa menekan **Izinkan**, atau pembayarannya dicatat dulu.
- Izin berlaku untuk pesanan itu saja. Kalau totalnya naik setelah diizinkan, izinnya harus diminta lagi.
- Pesanan yang sudah lunas selalu boleh dikirim. Pembeli online tidak punya batas.
- Tanggal jatuh tempo tidak dibuat, karena PRD tidak memintanya untuk pesanan.

## Di laporan

Penjualan dan Laba mengurangi retur di tanggal barangnya kembali, di lokasi pengirim pesanannya. Sama seperti retur toko.

## Di database

- `order_returns` dan `order_return_items`. Nomornya memakai awalan RP.
- Uang kembali adalah baris minus di `sales_order_payments`, jadi jumlah yang sudah dibayar tetap hasil penjumlahan satu tabel. Di kas sumbernya `order_refund`.
- Lebih bayar yang dipakai adalah dua baris dengan `credit_id` yang sama dan tanpa akun kas: minus di pesanan asal, plus di pesanan yang dibayar. Membatalkan satu berarti membatalkan dua-duanya.
- `private.sales_order_totals.total_price` sudah dikurangi retur.
- Batas utang dijaga trigger di `sales_orders`, jadi tidak bisa dilewati dari layar mana pun.
