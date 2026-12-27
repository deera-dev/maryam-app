# Stok barang jadi, 25 Desember 2026

Menerapkan PRD 4.9. Denny minta mulai stok barang jadi sekarang, sebelum finishing dibuat.

## Barang

- Barang (`product_items`) = kode model + warna + ukuran. Dibuat sendiri saat potongan disimpan, satu per warna dan ukuran di hasil potong, dengan stok nol. Isi seri dibaca dari sini.
- Warnanya warna bahan utama (`fabric_colorway_id`). Untuk kode lama yang potongannya tidak pernah dicatat di aplikasi, warnanya dari daftar warna (`color_id`).

## Buku mutasi

- `stock_movements` satu baris per barang per lokasi. Tidak ada yang bisa menulis langsung, hanya fungsi database. Saldo dihitung di view `private.stock_balances`.
- Stok tidak bisa minus. Fungsinya mengunci barangnya dulu, jadi dua orang yang mengambil barang terakhir tidak bisa dua-duanya berhasil.
- Baris yang dibatalkan punya baris balik. Pembatalan ditolak kalau barangnya sudah keluar dari lokasi itu.
- Stok hanya ada di gudang barang jadi dan toko. Lokasi yang masih ada stoknya tidak bisa diarsipkan.
- Potongan yang barangnya sudah masuk stok tidak bisa dibatalkan.

## Barang dari finishing

Belum ada, karena finishing belum dibuat. Pintunya sudah siap: `private.receive_finished_goods(brand_id, location_id, product_model_id, pieces, source_id, document_number)`, dipanggil dari RPC finishing. `pieces` berisi `colorway_id`, `size_id`, dan `quantity`. Pembatalannya `private.reverse_stock_movements('production', source_id)`.

## Stok awal

- Satu catatan per kode model per lokasi. Kalau salah, dibatalkan lalu dicatat ulang. Kalau kurang belakangan, dibetulkan lewat stok opname.
- Sejak 26 Desember diisi lewat tabel, banyak kode sekaligus (`2026-12-26-isian-tabel.md`).
- **Kode lama** didaftarkan oleh admin atau owner: tukang potong, nomor, bahan utama, dan tanggal potongnya. Tidak perlu hasil potong. Warna dan ukurannya dipilih saat menghitung stok awal.
- Nomor kode lama masuk periode yang sedang berjalan, jadi potongan berikutnya dari tukang potong itu melanjutkan nomornya.
- Kode lama Doubleco yang berakhiran `_2` mendapat nomor sendiri, dan kode aslinya ditulis di catatan, karena nomor tidak boleh kembar.

## Stok opname

- Satu opname untuk satu lokasi, dan satu lokasi hanya punya satu opname yang berjalan. Kode model disimpan satu per satu.
- Jumlah yang tercatat tidak ditampilkan di layar hitung, supaya hitungannya tidak ikut catatan. Barang yang stoknya tercatat tapi tidak diisi ditolak.
- Selisih dihitung dari stok saat kode itu disimpan. Barang yang masuk atau keluar setelahnya tidak merusak hasilnya, karena yang dicatat selisihnya, bukan jumlah akhirnya.
- Stok baru berubah saat opname diselesaikan. **[Default]** Yang menyelesaikan admin atau owner, bukan yang memegang barangnya.
- **[Default]** Distribusi menghitung semua lokasi, kasir hanya tokonya sendiri (dari lokasi di data staf).
- Alasan selisih dipilih dari daftar pendek supaya bisa dijumlahkan di laporan. Pilihan Lainnya wajib diberi penjelasan.
- Nomor opname berawalan SO, bisa diganti di pengaturan brand.

## Seri

- Satu seri = satu pcs tiap warna dalam satu ukuran, di satu lokasi. Jumlah seri lengkap = stok warna yang paling sedikit. Seri yang warnanya terpisah di dua lokasi tidak dihitung lengkap.
- Warna yang kurang = warna yang menghalangi seri berikutnya.

## Siapa boleh apa [Default]

| Siapa | Melihat stok | Stok awal | Kode lama |
|---|---|---|---|
| Owner, admin | Semua lokasi | Ya | Ya |
| Distribusi | Semua lokasi | Ya | Tidak |
| Kasir, finishing, keuangan | Semua lokasi | Tidak | Tidak |
| Lainnya | Tidak | Tidak | Tidak |

## Belum termasuk

- Batas minimum dan stok menipis. Satu kode hanya dipotong sekali, jadi stoknya memang pasti habis. Perlu ditanyakan dulu apakah batas minimum per kode masih berguna.
- Modal per pcs untuk kode lama (sudah dibuat, `2026-12-27-hpp-diisi-langsung.md`).
