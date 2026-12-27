# Isi HPP di satu halaman, 27 Desember 2026

Denny tidak paham cara pakai dan cara hitung "Atur biaya model" (pilihan per pcs atau total sekali potong), dan minta dibuat mirip admin Deera, disesuaikan karena cara hitungnya beda.

**Isi HPP** sekarang satu halaman per kode: kain, alat dan aksesoris, upah potong, upah jahit, finishing, puring, bordir, dan biaya lain. Tiap bagian menampilkan hitungannya, dan totalnya berubah selama mengetik.

- **Catatan menang atas ketikan.** Begitu ada pemakaian kain, gelaran, kartu jahit, finishing, atau pemakaian alat, angka dari catatan yang dipakai, jadi tidak terhitung dua kali. Upah jahit dan finishing yang diketik tetap dipakai untuk pcs yang belum ada catatannya. Halamannya menulis mana yang dipakai.
- **Satu cara hitung untuk semua ketikan:** jumlah × harga satuan ÷ untuk berapa baju. Ini menggantikan pilihan per pcs atau total sekali potong.
- **Harga dasar** (halaman HPP dan Pengaturan): plastik, hangtag, label, dan lainnya diisi sekali lalu masuk ke HPP semua kode, atau hanya yang dipotong mulai tanggal tertentu. Jumlah yang dikosongkan (misal kancing) diisi di tiap kode. Kode yang mengisi sendiri tidak ikut berubah.
- **Banyak kode sekaligus:** Isi HPP banyak kode sekarang juga berisi kain, upah potong, jahit, dan finishing per baju. **Salin ke kode lain** menyalin yang diketik di satu kode ke kode lain yang dipilih, dan hanya mengisi bagian yang masih kosong. Biaya lain tidak disalin karena khusus kode itu. Kain hanya disalin ke kode dengan kain yang sama.
- **HPP per bagian dibagi hasil potong**, dan biaya barang rusak jadi baris sendiri. Totalnya sama dengan sebelumnya (dibagi yang lolos).
- **[Default]** Kode lama tanpa potongan dihitung untuk 1 baju.
- **[Default]** HPP yang sudah diketahui (`known_cost`) tetap mengalahkan semua bagian.
- **[Default]** Izinnya tidak berubah: admin atau owner yang boleh lihat HPP.
- Yang tidak dibawa dari Deera: poin, dan kalkulator harga jual.

Di database: `product_model_cost_items` (yang diketik per bagian) dan `standard_costs` (harga dasar). Hitungannya satu tempat di `private.product_model_costs`. `preview_product_costs` menyimpan lalu membatalkan sendiri, jadi angka selama mengetik selalu sama dengan angka setelah disimpan. Kolom `basis`, `lining_cost`, dan `embroidery_cost` di `product_model_costs` tidak dipakai lagi. Isinya sudah dipindah dan kolomnya boleh dihapus nanti.
