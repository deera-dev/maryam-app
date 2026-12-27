# Peringatan stok menipis dan barang kelamaan di penjahit, 27 Desember 2026

Dari PRD 4.9 dan 4.5 yang belum dibuat. Semuanya diam dulu sampai batasnya diisi, supaya tidak ada yang tiba-tiba ramai.

| | Batasnya diisi di | Muncul di |
|---|---|---|
| Barang jadi menipis | Produk, tab Stok, **Atur batas minimum**, per ukuran | Beranda owner, Menunggu admin dan gudang barang jadi, filter **Menipis** di Produk |
| Alat menipis | Batas minimum tiap alat (sudah ada) | Beranda owner, dan sekarang juga Menunggu admin |
| Kelamaan di penjahit | Pengaturan brand, **Batas hari di penjahit** | Menunggu owner, admin, dan admin jahit, filter **Kelamaan di penjahit** di Kartu jahit |

- **[Default]** Batas barang jadi diisi admin atau owner, dan dibandingkan dengan sisa semua gudang dan toko dijumlah.
- **[Default]** Kode yang belum pernah masuk stok, sudah diarsipkan, atau dibatalkan tidak diingatkan.
- **[Default]** Kartu dihitung kelamaan sehari setelah batasnya lewat. Yang belum tuntas tidak dihitung, karena sudah disetor sebagian.
- **[Default]** Tidak masuk ringkasan harian, supaya ringkasannya tetap tidak dikirim kalau hari itu tidak ada kejadian.
- Kotak **Barang jadi menipis** di beranda owner baru tampil kalau ada isinya.

Di database: tabel `product_minimums`, kolom `brand_settings.sewing_day_limit`, fungsi `get_product_minimums` dan `save_product_minimums`. Yang menunggu dihitung di `private.waiting_warnings`.
