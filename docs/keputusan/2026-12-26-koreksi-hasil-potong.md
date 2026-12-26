# Koreksi hasil potong, 26 Desember 2026

**Kata Denny:** "Kerjain semuanya", waktu ditunjukkan fitur Doubleco yang belum ada di Maryam. Sebelumnya potongan yang salah catat cuma bisa dibatalkan, dan itu pun ditolak kalau kartu jahitnya sudah ada.

**Yang bisa dibetulkan:** tanggal potong, kain yang dipakai per warna dan lotnya, hasil per warna dan ukuran, dan catatannya. Tombolnya **Betulkan potongan** di tab Potongan halaman produk. Isiannya sama dengan Catat potong, sudah terisi dengan yang tercatat, ditambah alasan.

**Yang tetap:** tukang potong, kode, dan bahan utamanya, karena kodenya sudah tercetak. Kalau itu yang salah, potongannya dibatalkan lalu dicatat ulang.

**Akibatnya:**
- Sisa kain per lot dan HPP ikut angka yang baru. Kain yang sudah dipakai potongan itu dihitung sebagai masih ada saat dikoreksi.
- Riwayat hanya mencatat baris yang benar berubah, dengan alasannya.
- Jumlah pcs tidak bisa kurang dari yang sudah dipegang kartu jahit, dan tanggalnya tidak bisa setelah kartu pertamanya diserahkan.
- Warna atau ukuran yang barangnya sudah pernah masuk stok tidak bisa dihapus.
- Potongan bisa dibatalkan setelah penjualan, stok awal, dan serah terima finishing-nya dibatalkan dan stoknya kosong di semua tempat. Surat jalan yang sudah diterima tidak bisa dibatalkan, jadi tidak ikut menahan.
- **[Default]** Izinnya sama dengan membatalkan: milik sendiri dalam 15 menit, setelah itu perlu izin membatalkan transaksi.
- Potongan pindahan dari Doubleco yang kainnya tidak tercatat hanya dibetulkan jumlah pcs-nya.

**Jumlah di kartu jahit:** tombol **Betulkan jumlah** di halaman kartu, untuk bagian jahit. Seperti di Doubleco, hasil potongnya ikut berubah sebanyak selisihnya, karena yang salah adalah hitungan ikatnya. **[Default]** Ditolak kalau kartunya sudah diperiksa atau sudah masuk nota upah.

**Di database:** `correct_cutting` mengganti hanya baris yang berubah di `fabric_usages` dan `cutting_results`. Hasil potong yang dihapus tapi pernah masuk kartu yang dibatalkan tetap ada dengan jumlah 0, dan tidak tampil di mana pun. `product_items` mengikuti lewat trigger. `split_fabric_usages`, `check_cutting`, dan `preview_cutting` menerima `product_model_id` supaya pemakaian lamanya dihitung sebagai sisa. `correct_sewing_card` membetulkan jumlah di kartu.
