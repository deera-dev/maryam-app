# Membatalkan penerimaan kiriman dan membetulkan kode lama, 27 Desember 2026

- **Batalkan penerimaan** di halaman surat jalan: untuk hitungan yang salah waktu menerima. Barangnya keluar lagi dari stok tujuan, selisih yang sudah diselesaikan ikut dibatalkan, dan kirimannya kembali menunggu diterima. Setelah itu dihitung dan diterima ulang.
- Aturannya sama dengan pembatalan lain: yang menerima boleh dalam 15 menit, sesudahnya hanya yang punya izin membatalkan transaksi, dan alasannya wajib.
- Kalau barangnya sudah keluar lagi dari tujuan (terjual atau dikirim), penerimaan tidak bisa dibatalkan. Pakai stok opname.
- **Betulkan kode lama** di halaman produk, tab Potongan, untuk admin dan owner: tukang potong, nomor, bahan, tanggal, dan catatan. Stok, harga, dan HPP tetap. Kode yang punya hasil potong tetap dibetulkan lewat Betulkan potongan.
- **Perbaikan:** warna yang salah di stok awal kode lama dulu tetap menempel setelah stok awalnya dibatalkan, jadi seri lengkapnya terhitung nol dan warnanya terus muncul di opname. Sekarang warna itu ikut hilang, dan muncul lagi kalau memang dicatat ulang.

Di database: `undo_goods_receipt`, `correct_past_model`, dan kolom `product_items.is_dropped`.
