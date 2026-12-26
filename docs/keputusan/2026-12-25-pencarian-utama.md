# Pencarian utama, 25 Desember 2026

**Kata Denny:** "saya juga mau ada master search yang bisa mencari apa saja termasuk fitur".

**Yang dibuat:** halaman Cari (`/search`), satu kotak untuk semua data yang punya halaman dan semua fitur.

- **Dari mana saja:** tombol Cari di bar bawah (HP) dan di atas menu samping (laptop), atau Ctrl+K. Enter langsung membuka kalau hasilnya tinggal satu, kalau lebih pindah ke hasil pertama. Tombol panah untuk pindah baris.
- **Fitur:** halaman dan aksi, misal Terima bahan, Tambah pekerja, Ganti kata sandi. Bisa ditemukan lewat kata lain, misal "gajian" untuk Bayar upah atau "kain datang" untuk Terima bahan. Kata lainnya ada di `messages.search`.
- **Data:** produk, serahkan ke penjahit, kartu jahit, pekerja, kasbon, nota upah, bahan, pembelian, alat, supplier, surat jalan, opname, stok awal, staf, dan semua daftar di Pengaturan.
- **Cara mengetik:** sebagian kata, tanpa garis (`w002`), dan beberapa kata sekaligus. Semua kata harus cocok. Nama jenisnya ikut dihitung, jadi "kasbon dodi" langsung ke kasbon Dodi.
- **Salah ketik:** kalau tidak ada yang cocok, dicari yang mirip dan diberi keterangan bahwa itu tebakan. Kode dan nomor tidak pernah ditebak.

**Default:**
- Tiap jenis menampilkan 5 teratas, sisanya lewat "Lihat semua", paling banyak 100.
- Data yang diarsip atau dibatalkan tetap ketemu, tapi paling bawah dan berlabel. Ini berbeda dari daftar biasa, supaya nomor dokumen lama tidak dikira hilang.
- Harga, upah, nomor HP, dan rekening tidak ikut dicari dan tidak ditampilkan.
- Kotak "Cari menu" di halaman Menu dilepas, karena Cari sudah menemukan semua isinya.

**Akses:** jenis data per peran ada di `private.searchable_kinds`, sama dengan peran halamannya dan dites untuk setiap peran. Fitur memakai daftar peran di `app-pages.ts`.

**Menambah halaman atau data baru:**
- Halaman di `app-pages.ts`: beri kata lainnya di `messages.search.pages`. Kalau halamannya ganti nama, nama lamanya ditulis di `messages.search.oldNames` supaya tetap ketemu.
- Halaman tambah atau aksi: daftarkan di `src/app/search/new-record-places.ts`. Tes gagal kalau ada halaman yang belum terdaftar.
- Jenis data: lihat bagian Pencarian utama di `docs/model-data.md`, lalu isi `record-places.ts` dan `messages.search.kinds`.

**Kecepatan:** diukur dengan 30 ribu kartu, 3 ribu kode, dan 10 ribu nota buatan: sekitar setengah detik kalau ada hasilnya, di bawah 2 detik kalau tidak ada sama sekali. Kalau datanya sudah sebanyak itu, pindahkan ke tabel dengan indeks `pg_trgm`.
