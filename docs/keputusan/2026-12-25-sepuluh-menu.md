# Menu jadi sepuluh bagian, 25 Desember 2026

**Susunan dan beberapa namanya diganti oleh `2026-12-26-sembilan-menu.md`.** Aturan satu kalimat, akses, dan alamat lama tetap berlaku.

**Keluhan Denny:** "saya aja agak bingung dengan banyaknya halaman yang ada di navbar, apalagi dengan judulnya yang kurang informatif". Waktu itu ada hampir 40 menu. Denny memilih susunan sepuluh bagian ("Pakai susunan ini").

| Menu | Halaman di dalamnya | Tombol di dalamnya |
|---|---|---|
| Produk | Produk, HPP (yang punya izin), Stok opname, Keluar masuk stok, Stok awal | |
| Bahan | Bahan, Bahan masuk | Terima bahan |
| Alat | Alat, Pembelian alat, Pemakaian alat | Beli alat, Catat pemakaian alat |
| Supplier | Supplier | |
| Potong | Catat potong | |
| Jahit | Serahkan ke penjahit, Kartu jahit, Terima setoran | |
| Finishing (sejak 26 Des, `2026-12-26-finishing.md`) | Di finishing, Hasil kerja, Barang rusak, Upah berjalan, Serah ke gudang | Catat pekerjaan, Serahkan barang |
| Upah | Bayar upah, Pekerja, Kasbon, Bonus dan denda, Potongan barang rusak | |
| Kasir (26 Des 2026) | Penjualan, Retur, Riwayat tutup kas | Jual, Tutup kas |
| Kirim barang | Surat jalan | Kirim barang |
| Laporan (26 Des 2026, `2026-12-26-laporan.md`) | Penjualan, Laba (yang punya izin), Stok, Produksi, Upah, Kas (owner dan keuangan), Bahan (yang punya izin), Reject | |
| Staf | Staf, Lupa kata sandi (owner) | |
| Pengaturan | Semua daftar pengaturan, Laporan masalah, dan Pindahkan data Doubleco (developer) | |

**Aturannya:**
- Setiap menu dan setiap halaman di dalamnya punya satu kalimat soal fungsinya, di `section` dan `page` dalam `messages.ts`. Kalimat halaman tampil di bawah judulnya.
- Menu membuka halaman pertama yang boleh dibuka orang itu. Halaman lain di menu yang sama ada di deretan tombol di bawah judul.
- Yang belum ada layarnya tidak ditampilkan. Ini mengganti [Default] di `2026-12-25-beranda-dan-menu.md`. Dua belas tombol disembunyikan: Laporan hari ini, Kas hari ini, Atur biaya model, Catat kerja, Serahkan ke gudang, Jual, Retur, Tutup kas, Pesanan baru, Catat uang keluar, Bayar tempo, dan Buat slip gaji. Riwayat di bar bawah juga.
- Menu memakai daftar peran yang sama dengan halamannya, jadi tidak menawarkan halaman yang tertutup. Aturan akses di database tidak berubah.
- Semua staf sekarang punya Menu di bar bawah, bukan hanya owner dan admin, karena isinya sudah pendek dan sesuai perannya.

**Beranda:** tetap berisi pintasan kerja harian per peran, tanpa yang belum jadi. Tugas terbesar menampilkan kalimat penjelasannya. Owner sementara melihat Produk, Bayar upah, Surat jalan, dan Staf, sampai laporan dan kas dibuat.

**Nama yang diganti supaya lebih jelas:**

| Dulu | Sekarang |
|---|---|
| Terima setor | Terima setoran |
| Mutasi stok | Keluar masuk stok |
| Tambahan dan potongan | Bonus dan denda |
| Potongan upah | Potongan barang rusak |

**Alamat lama:** semua alamat halaman tetap sama. `/tasks/...` membuka Menu dan `/history` membuka Beranda.

**Menambah halaman:** daftarkan di `src/app/navigation/app-pages.ts` (alamat, nama, ikon, peran), beri kalimatnya di `messages.page` dan kata pencariannya di `messages.search.pages`, lalu taruh di satu bagian di `sections.ts`. Pintasan di Beranda ada di `shortcuts.ts`.
