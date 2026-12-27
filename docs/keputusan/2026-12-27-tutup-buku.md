# Tutup buku, 27 Desember 2026

Denny, 24 Desember 2026: "setiap tutup buku akan memulai kode produk dari awal lagi, tetapi kode produk sebelumnya tetap masih ada", setahun sekali. Halamannya sekarang ada: **Pengaturan, Tutup buku**, khusus owner.

- **Dua tekan:** Tutup buku 2026, lalu tekan sekali lagi setelah membaca apa saja yang berubah. Tidak ada yang diisi. Tanggalnya hari itu.
- **Yang berubah hanya nomor.** Potongan dan WO berikutnya mulai lagi dari 001 untuk tiap tukang potong. Kode, stok, harga, utang, kas, dan laporan tidak disentuh.
- **WO yang belum dipotong** tetap memakai kode dan periodenya.
- **Salah tekan bisa dibatalkan** dengan **Buka lagi**, selama periode baru belum punya kode atau WO.
- **[Default]** Nama periode berikutnya otomatis: tahun sesudahnya, atau tahun berjalan kalau sudah lebih jauh.
- **[Default]** Kode lama yang baru dicatat setelah tutup buku masuk ke periode sesuai tanggal potongnya.
- **[Default]** Tidak ada pengingat otomatis untuk tutup buku.

## Kode kembar

Setelah tutup buku, W-001-WLF bisa ada dua. Di daftar dan pilihan, tahunnya tampil hanya kalau kodenya memang kembar, misal **W-001-WLF (26)**. Sekarang itu juga berlaku di jahit, setoran, finishing, upah, nota upah, alat per model, kartu WO, pencarian, dan riwayat. Dokumen cetak selalu menulis tahunnya, termasuk kartu WO dan tanda terima produksi yang tadinya belum.

Di database: `list_fiscal_periods`, `close_fiscal_period`, `reopen_fiscal_period`. Tulisan kode dari `private.shown_code` (kode model) dan `private.shown_order_code` (WO). Fungsi baru yang menampilkan kode memakai keduanya, bukan `product_models.code` langsung. Doubleco tetap menampilkan kode tanpa tahun.
