# Fitur: Stok barang jadi

Diambil dari `docs/PRD.md` bagian 4.9. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: gudang dan toko. Minggu 6.

- Stok per kode model, warna, ukuran, dan lokasi.
- Stok hanya berubah lewat buku mutasi (`stock_movements`): masuk dari finishing, pindah lokasi, jual, retur, penyesuaian opname. Saldo dihitung dari view.
- Stok opname: hitung fisik per lokasi, satu kode model sekali simpan, jadi bisa dihitung beberapa orang. Stok yang tercatat tidak ditampilkan di layar hitung. Admin atau owner menyelesaikan opname dan memilih alasan tiap selisih (hilang, rusak, salah catat, lainnya), lalu selisihnya jadi baris penyesuaian.
- Stok awal: barang yang sudah ada dicatat per lokasi, banyak kode model sekaligus lewat tabel yang bisa ditempel dari Excel. Kode yang potongannya tidak pernah dicatat didaftarkan dari situ juga sebagai kode lama, oleh admin atau owner. Yang salah ketik bisa dibetulkan (`docs/keputusan/2026-12-27-batalkan-penerimaan.md`).
- Stok menipis muncul di beranda owner. **[Default: batas minimum per model dan ukuran, diisi admin]**. Rinciannya di `docs/keputusan/2026-12-27-peringatan-stok-dan-jahitan.md`.
- Barang = kode model + warna + ukuran. Kode barang dibuat per kombinasi itu, jadi barcode bisa ditambah nanti tanpa mengubah data.
- Stok bisa dilihat per seri: berapa seri lengkap yang tersedia per kode model dan ukuran, dan warna mana yang kurang.

Rinciannya di `docs/keputusan/2026-12-25-stok-barang-jadi.md`.

Tanpa geser ke samping: stok per ukuran dan warna di HP tampil sebagai kartu per model, bukan tabel lebar.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Produk:** semua kode model sebagai kotak foto dengan ukuran, harga, dan stok tiap lokasi. Cari kode model, warna. Filter stok (masih ada, habis, belum masuk, menipis), lokasi, ukuran, warna, belum ada foto atau harga, tanggal potong, tukang potong, bahan utama, status. Urutkan terbaru, terlama, kode, stok terbanyak. Stok opname, stok awal, dan mutasi dibuka dari halaman ini. Rinciannya di `docs/keputusan/2026-12-25-produk.md`.
- **Semua kode:** cari kode, warna. Filter tahap. Urutkan terbaru, terlama, kode, pcs terbanyak.
- **Mutasi stok:** cari kode model, nomor dokumen. Filter lokasi, jenis mutasi, tanggal. Urutkan terbaru.
- **Stok opname:** cari nomor opname, kode model. Filter lokasi, status (berjalan, selesai, batal), ada selisih, tanggal. Urutkan terbaru, jumlah selisih.

Periode: kode model tampil dengan label periode kecil (misal "27") di dokumen cetak. Kalau kode punya stok di dua periode, staf memilih periodenya dengan satu tekan (PRD 4.4).

Selesai kalau stok per gudang dan toko benar setelah masuk, pindah, jual, dan retur.
