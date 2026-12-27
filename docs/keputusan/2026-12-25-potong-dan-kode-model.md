# Potong dan kode model, 25 Desember 2026

Menerapkan PRD 4.4.

## Keputusan Denny

**Satu kode model untuk satu kali potong.** Pertanyaannya: satu kode untuk satu kali potong, atau untuk satu desain yang bisa dipotong lagi dengan kode yang sama. Jawaban Denny: "Satu kali potong". Jadi modal setiap potongan jelas. Desain yang dipotong lagi mendapat kode baru, lalu harga dan fotonya tinggal disalin dari kode lama.

Menyalin harga dan foto dibuat bersama modulnya, karena harga jual dan tempat menyimpan foto belum ada.

## Tukang potong

- `cutters` menyimpan nama dan inisial, 1 atau 2 huruf, unik per brand.
- Inisial milik tukang potong yang diarsip tetap terpakai, karena kode model lama memakainya.
- Inisial tidak bisa diganti setelah dipakai di kode model.
- Usulnya huruf depan nama. Kalau sudah dipakai, huruf depan ditambah huruf berikutnya, misal Wira jadi `WI`. Selalu bisa diketik sendiri.
- **[Default]** Ditambah dan diubah admin dan owner, di Pengaturan. Pilihan lain: staf potong menambah sendiri. Tidak dipakai, karena inisial ikut tercetak di kode model.

## Kode model

- Karena satu kode = satu kali potong, model dan potongannya satu baris di `product_models`. Tabel `cutting_batches` dan `product_model_fabrics` yang dulu direncanakan tidak dibuat. Nomor potongan adalah kode modelnya.
- Kodenya dibuat saat potongan disimpan. Bahan utamanya bahan dengan pemakaian terbanyak dan singkatannya ikut bahan itu. Dua-duanya bisa diganti di formulir.
- **[Default]** Bahan yang dihitung per panel hanya jadi bahan utama kalau tidak ada bahan per yard, karena panel dan yard tidak bisa dibandingkan.
- **[Default]** Nomor milik potongan yang dibatalkan dipakai lagi oleh potongan berikutnya dari tukang potong yang sama. Alasannya, salah catat biasanya langsung dicatat ulang, dan kain aslinya sudah ditandai dengan nomor itu.
- **[Default]** Periode pertama dibuka sendiri saat potongan pertama dicatat, dengan nama tahun itu. Periode berikutnya dibuka oleh tutup buku, yang dibuat bersama modul keuangan. Sebelum itu ada, nomor tidak mulai lagi dari 001 saat ganti tahun.
- Di daftar, label tahun hanya tampil di kode yang kembar. Di halaman model, periodenya selalu tertulis.

## Catat potong

- Pemakaian diisi per warna, karena setiap lot berisi satu warna.
- Lot paling lama dipakai dulu, lalu lot berikutnya kalau kurang. Staf bisa mengisi sendiri jumlah per lot.
- Hasil potong diisi per warna bahan utama dan ukuran. Setiap warna bahan utama yang dipakai harus punya hasil, supaya warna yang lupa diisi tidak membuat modal per pcs salah.
- Potongan yang salah dibatalkan, lalu dicatat ulang, sama seperti pembelian. Aturan 15 menit dan izin Batalkan transaksi juga sama. Kainnya kembali ke sisa.
- Pembelian yang kainnya sudah dipotong tidak bisa dibatalkan sebelum potongannya dibatalkan.

## Layar

- Catat potong di `/cutting`, daftar kode model di menu Produk (`/products`, lihat `2026-12-25-produk.md`), karena kode model lahir dari mencatat potong.
- Pembagian lot, kekurangan kain, dan kode model yang akan dipakai dihitung database (`preview_cutting`) selama formulir diisi, supaya sama dengan yang disimpan.

## Pemakaian alat

- Satu formulir untuk satu kode model, bisa berisi beberapa alat. Setiap alat jadi satu baris `supply_usages`, jadi alat yang salah bisa dibatalkan sendiri.
- **[Default]** Pembelian paling lama dipakai dulu, dan tidak bisa dipilih sendiri seperti lot kain. Alasannya, alat dari dua pembelian tidak bisa dibedakan.
- **[Default]** Dicatat admin dan owner, karena tukang potong dan gudang bahan tidak melihat alat. Pilihan lain: staf jahit atau finishing mencatat sendiri setelah modulnya ada.
- Membatalkan potongan mengembalikan alatnya juga, tanpa membatalkan pemakaiannya satu per satu.
- Pembelian alat yang sudah dipakai tidak bisa dibatalkan sebelum pemakaiannya dibatalkan.

## Modal sementara

- Modal per pcs = jumlah (pemakaian kain × harga lot) + jumlah (pemakaian alat × harga pembeliannya), dibagi pcs hasil potong, dibulatkan ke rupiah. Hitungannya di `private.product_model_costs`, dikirim lewat `get_product_model_cost` hanya ke yang boleh melihat modal.
- Angkanya sementara. Upah jahit, puring dan bordir, serta finishing belum masuk. Angka akhir dibagi pcs lolos setelah finishing (PRD 4.5).

## Siapa boleh apa

| Siapa | Melihat kode model | Membuka potongan | Mencatat | Mengarsip | Harga dan modal |
|---|---|---|---|---|---|
| Owner | Ya | Ya | Ya | Ya | Ya |
| Admin | Ya | Ya | Ya | Ya | Butuh izin Lihat modal |
| Tukang potong, gudang bahan | Ya | Ya | Ya | Tidak | Butuh izin Lihat modal |
| Keuangan | Ya | Ya | Tidak | Tidak | Butuh izin Lihat modal |
| Lainnya | Ya | Tidak | Tidak | Tidak | Butuh izin Lihat modal |

Pemakaian alat hanya dilihat owner, admin, dan keuangan.

**[Default]** Gudang bahan boleh mencatat potong. Tombol "Catat pemakaian" di contoh peran PRD diganti Catat potong, karena bahan hanya keluar lewat potongan.

## Belum termasuk

- Harga jual, foto, dan menyalinnya dari kode lama.
- Status potongan di penjahit dan selesai (minggu 4).
- Tutup buku (sudah dibuat, `2026-12-27-tutup-buku.md`), dan melanjutkan nomor kode lama saat data awal diimpor.
