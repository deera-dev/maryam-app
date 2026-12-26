# Kasir toko, 26 Desember 2026

**Kata Denny:** "lanjut semua" untuk daftar yang belum dibuat, termasuk kasir. Soal harga: "untuk harganya persis sama kaya deera".

**Harga:**
- Harga per pcs diambil dari harga ukuran itu. Satu seri memakai harga yang sama untuk setiap pcs.
- Semua kasir boleh mengubah harga per baris dan memberi satu diskon untuk seluruh belanja, dalam rupiah atau persen **[Default]**. Harga biasanya ikut disimpan (`listed_price`), jadi kelihatan kalau diubah.
- Total setelah diskon harus lebih dari nol **[Default]**.

**Barang:**
- Yang tampil hanya kode yang ada stoknya di toko itu. Stok tidak bisa minus: dua kasir yang menjual barang terakhir bersamaan, yang kedua ditolak.
- Satu seri berisi semua warna yang ada di toko. Kalau jumlah seri yang diminta lebih banyak dari stok satu warna, warna itu dilewati dan tombolnya menyebutkannya.
- Paling laku dihitung dari penjualan toko itu hari ini.

**Uang:**
- Satu penjualan satu cara bayar **[Default]**. Bayar sebagian tunai dan sebagian transfer belum bisa.
- Tunai masuk ke laci toko. Transfer dan QRIS masuk ke rekening yang dipilih per toko. Kalau rekening bank cuma satu, itu yang dipakai tanpa perlu dipilih.
- Uang diterima boleh dikosongkan, artinya uang pas.

**Siapa:**
- Kasir menjual untuk toko yang dipasang di Staf. Admin dan owner untuk semua toko. Keuangan hanya melihat.
- Membatalkan penjualan ikut aturan umum: punya sendiri dalam 15 menit, atau yang punya izin membatalkan. Yang sudah ada returnya tidak bisa dibatalkan.

**Layar:**
- Jual jadi tombol paling besar di Beranda kasir, bukan layar pertama yang terbuka sendiri **[Default]**, karena kiriman barang yang harus diterima juga tampil di Beranda.
- Di HP, daftar barang dan keranjang bergantian. Di laptop keduanya berdampingan.
- Menu barunya Kasir, berisi Penjualan dan tombol Jual.
- Keranjangnya tersimpan sebagai draf, jadi tidak hilang kalau aplikasinya tertutup.

**Di kode:** cara memilih barang ada di `src/shared/selling` supaya pesanan reseller dan online bisa memakainya. Layarnya di `src/features/pos`.
