# Menu jadi sembilan bagian, 26 Desember 2026

Menunya sudah tumbuh dari sepuluh jadi empat belas. Denny mencoba contoh yang bisa ditekan, lalu menyetujuinya pada 26 Desember 2026: "Setuju semua". Syaratnya tetap: gampang bukan berarti lebih lambat, jadi tidak ada halaman yang butuh lebih banyak tekan daripada sebelumnya.

## Susunannya

| Sebelum (14) | Sekarang (9) | Tautan langsung di bawah namanya |
|---|---|---|
| Produk | Produk | |
| Potong, Jahit, Finishing | Produksi | Kartu WO, Catat potong, Jahit, Finishing |
| Bahan, Alat, Supplier | Bahan & alat | Bahan, Alat, Supplier |
| Kirim barang | Kirim & pesanan | |
| Kasir | Kasir | |
| Upah, dan gaji di Staf | Upah & gaji | Upah, Gaji staf, Kasbon |
| Keuangan | Keuangan | |
| Laporan | Laporan | |
| Pengaturan, dan akun di Staf | Pengaturan | Akun staf |

- Pembeli dan Retur pesanan ada di Kirim & pesanan. Riwayat dan Laporan masalah ada di Pengaturan. Lupa kata sandi ada di sebelah Akun staf.
- Tautannya hanya yang boleh dibuka orang itu. Kalau isinya cuma satu dan sama dengan bagiannya, tautannya tidak ditampilkan.
- Deretan tombol di bawah judul tetap berisi halaman yang satu pekerjaan, misal halaman finishing saja.
- Menu samping di laptop sekarang tanpa kalimat penjelasan, seperti di contohnya. Kalimatnya tetap ada di halaman Menu dan di bawah judul tiap halaman.

## Jumlah tekan dari bar bawah atau menu samping

| Halaman | HP dulu | HP sekarang | Laptop dulu | Laptop sekarang |
|---|---|---|---|---|
| Kartu WO, Jahit, Finishing, Bahan, Alat, Supplier, Upah, Akun staf | 2 | 2 | 1 | 1 |
| Catat potong | 3 | 2 | 2 | 1 |
| Gaji staf | 3 | 2 | 2 | 1 |
| Kasbon penjahit | 3 | 2 | 2 | 1 |
| Kasbon staf | 3 | 3 | 2 | 2 |
| Bonus dan denda staf | 3 | 3 | 2 | 2 |
| Halaman lain | sama | sama | sama | sama |

## Kasbon, Bonus dan denda

Masing-masing cuma satu tombol untuk penjahit dan staf. Di atas daftarnya ada pilihan **Borongan** atau **Staf**, hanya untuk yang boleh membuka dua-duanya. Alamat, izin, dan datanya tidak berubah. Dari Gaji staf, tombolnya langsung membuka yang punya staf.

## Nama yang diganti

| Dulu | Sekarang |
|---|---|
| Serahkan ke penjahit | Bikin kartu jahit |
| Tombol Bikin kartu jahit di halaman kodenya | Bikin kartu |
| Terima barang (dari finishing) | Terima dari finishing |
| Terima barang (kiriman) | Terima kiriman |
| Kas | Uang masuk keluar |
| Potongan barang rusak | Potong upah |
| Serahkan barang | Serahkan ke gudang |
| Serah ke gudang, Serahan finishing | Serahan ke gudang |

- Di laporan dan ringkasan harian, kata Kas tetap dipakai.
- Nama lama masih ketemu di Cari.
- Di Beranda bagian jahit, **Terima setoran** sekarang yang pertama dan paling besar.

## Untuk yang menambah halaman

Daftarkan di `app-pages.ts` seperti biasa, lalu taruh di satu kelompok (`groups`) di `section-pages.ts`. Tes gagal kalau ada halaman yang tidak bisa dicapai dalam tiga tekan oleh peran yang boleh membukanya.
