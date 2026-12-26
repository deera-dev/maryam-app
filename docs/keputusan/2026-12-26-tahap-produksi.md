# Semua kode dan tahapnya, 26 Desember 2026

Bagian dari alur yang lebih ringkas. Denny menyetujui contohnya: "gampang bukan berarti satu2 ya, gampang itu cara pakainya, kalau gampang tapi malah memperlambat pekerjaan itu bukan solusi".

## Yang dibuat
- **Semua kode** (`/production`): setiap kode, ada di tahap mana, berapa pcs, dan langkah berikutnya. Tahapnya dipilih lewat tombol di atas daftar, dengan jumlah kodenya. Tahap yang kosong tidak tampil.
- **Pilih beberapa kode**, lalu satu tombol di bawah untuk langkah berikutnya. Formulirnya terbuka dengan semua kode dan semua jumlah yang ada, dan tetap bisa diubah.
- **Tab Tahap** di halaman produk: perjalanan satu kode, siapa dan kapan terakhir, dan tombol di tahap yang ada barangnya. Langkah pertama yang boleh dikerjakan juga ada di bagian paling atas halaman, jadi habis Catat potong langsung terlihat **Bikin kartu jahit**.

## Hitungan tekan
Dihitung dari membuka halamannya sampai tersimpan. Yang "sebelum" dibaca dari kode aplikasi. Tidak ada yang diketik, sebelum dan sesudah.

| Kerjaan | Sebelum | Sekarang |
|---|---|---|
| Serahkan 1 kode ke gudang | 6 | 4, atau 2 dari halaman kodenya |
| Serahkan 10 kode ke gudang | 15 | 5 |
| Kirim 1 kode ke toko | 6 | 4, atau 2 dari halaman kodenya |
| Kirim 10 kode ke toko | 15 | 5 |
| Melihat satu kode ada di mana | 4 halaman | 1 halaman |

## Tahap dan langkahnya
| Tahap | Artinya | Tombolnya | Yang mengerjakan |
|---|---|---|---|
| Belum ada kartu | Sudah dipotong, kartu jahitnya belum dibuat | Bikin kartu jahit | Jahit |
| Di penjahit | Kartunya belum disetor | Terima setoran | Jahit |
| Belum diperiksa | Sudah disetor, belum diperiksa | Periksa jahitan | Jahit |
| Diperbaiki | Dikembalikan ke penjahit | Periksa lagi, atau Catat yang sudah kembali | Jahit, atau finishing |
| Di finishing | Lolos periksa, belum diserahkan | Serahkan ke gudang | Finishing |
| Ke gudang | Diserahkan, belum diterima | Terima dari finishing | Distribusi |
| Di gudang | Stok di gudang barang jadi | Kirim ke toko | Distribusi |
| Di jalan | Dikirim, belum diterima | Terima kiriman | Distribusi |
| Di toko | Stok di toko | Tidak ada, siap dijual | |

Owner dan admin bisa semuanya. Yang bukan bagiannya melihat tahapnya tanpa tombol.

## Default
- **Yang boleh membuka:** owner, admin, keuangan (hanya lihat), gudang bahan, potong, jahit, finishing, distribusi. Kasir tidak, karena sudah punya stok di Produk dan kerjanya di toko.
- **Angkanya sama dengan Laporan produksi**, karena memakai hitungan yang sama (`private.pieces_in_stages`). Nama tahapnya juga disamakan: "Belum diserahkan" di laporan jadi "Belum ada kartu".
- **Kode lama dari Doubleco:** kalau semua kartunya kartu lama yang sudah dibayar (`is_past`), kodenya dianggap selesai. Sisa potongan yang tidak pernah jadi kartu tidak dihitung lagi, juga di laporan. Begitu ada kartu baru, sisanya terhitung lagi. Sisa itu tetap ada di Bikin kartu jahit.
- **Kode yang diarsip:** sisa yang belum ada kartunya tidak dihitung. Yang masih dipegang orang atau ada di stok tetap dihitung.
- **Kode yang sudah habis** tidak ada di daftar, tapi tetap ketemu kalau dicari.
- **Draf menang.** Kalau formulirnya sudah punya draf, isinya tidak diubah. Kode yang baru dipilih ditambahkan lewat tombol **Tambahkan kode yang dipilih**.
- **Asal kiriman** diisi gudang, bukan toko, kalau kodenya dipilih dari sini.

## Harga
Jahit sekarang bisa membuka halaman produk, tanpa harga, stok, dan HPP. Finishing dulu melihat harga jual, sekarang tidak, di halaman produk, daftar, unduhan, riwayat, dan draf. Aturannya di `private.sees_prices` dan kebijakan baca `product_prices`.

## Kecepatan
120 kode, 1.080 kartu, dan stok di setiap tempat: daftar, hitungan, dan halaman satu kode masing-masing sekitar 30 sampai 50 milidetik. Indeks yang ada sudah cukup.
