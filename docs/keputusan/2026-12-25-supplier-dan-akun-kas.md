# Supplier, akun kas, dan utang tempo, 25 Desember 2026

Tabel uang dari minggu 8 yang maju ke minggu 2, karena belanja bahan dan alat langsung mencatat kas keluar atau utang tempo.

- **Supplier** dipakai bersama oleh bahan dan alat, satu daftar per brand. Bisa ditambah dan diubah oleh gudang bahan, keuangan, admin, dan owner.
- **Akun kas** ada di Pengaturan: laci kasir (boleh dipasangkan dengan toko) atau rekening bank. Hanya owner dan admin yang mengatur. Nama akun terlihat staf brand itu, karena dipilih saat belanja tunai.
- **`cash_movements`** menyimpan uang masuk sebagai angka plus dan uang keluar sebagai angka minus, supaya saldo cukup dijumlahkan. Pembatalan menulis baris balik lewat `reversed_movement_id`.
- **`payables`** menyimpan satu utang per pembelian tempo.
- Kedua tabel uang tidak bisa ditulis dari aplikasi. Yang menulis hanya fungsi pencatat, misalnya pembelian.
- **Saldo kas dan utang tempo hanya terlihat owner dan keuangan.** Admin dan gudang tidak menerima angkanya dari database, dan tidak bisa menebaknya lewat filter atau urutan.

**Menyusul di minggu 8:** bayar tempo dan cicilannya, saldo awal akun kas, uang masuk dan keluar lain, kategori, dan pindah dana. Sampai saldo awal ada, saldo akun bisa minus karena baru berisi belanja.

**Halaman data master** (daftar, tambah, detail dengan riwayat dan arsip) sekarang memakai potongan bersama di `src/shared/records/`.
