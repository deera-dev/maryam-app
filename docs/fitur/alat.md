# Fitur: Purchasing alat

Diambil dari `docs/PRD.md` bagian 4.3. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: admin produksi. Minggu 2 (alat dan pembeliannya), minggu 3 (pemakaiannya).

- Catat pembelian alat: nama alat, jumlah, satuan, total harga, supplier, tanggal, tunai atau tempo. Satu pembelian boleh berisi banyak alat dari satu supplier dengan satu cara bayar. Diisi lewat tabel yang bisa ditempel dari Excel, lalu disimpan sekali. Alat yang belum ada bisa didaftarkan dari situ juga.
- Catat pemakaian alat per kode model, misal benang untuk W-001-WLF. Isiannya tabel: kode, alat, dan pemakaian per baju, jumlahnya dihitung aplikasi. Banyak kode dan alat bisa sekali simpan (`docs/keputusan/2026-12-27-alat-per-kode.md`). Dicatat admin dan owner **[Default]**.
- Pembelian yang salah ketik dibetulkan lewat **Betulkan pembelian**, sama seperti bahan.
- Pemakaian yang salah dibatalkan dengan alasan, aturannya sama dengan pembelian. Potongan yang dibatalkan mengembalikan alatnya juga.
- Sisa alat. Alat ditandai Menipis kalau sisanya sudah sampai batas minimum, dan Habis kalau nol **[Default: batas minimum diisi per alat, boleh kosong]**.
- Modal alat per kode model.

Rumus (contoh dari surat kesepakatan, angka contoh):
- Beli benang 120 roll seharga Rp 1.440.000, jadi Rp 12.000 per roll.
- Pakai 40 roll untuk W-001-WLF, jadi Rp 480.000 modal W-001-WLF.
- **[Default]** harga per satuan alat dihitung per pembelian, sama seperti bahan (pembelian paling lama yang masih ada sisanya dipakai dulu).

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Alat:** cari nama, kode. Filter jenis, aktif atau arsip, stok menipis. Urutkan nama, sisa paling sedikit, terbaru.
- **Pembelian alat:** cari nomor, nama alat, supplier. Filter supplier, tanggal, tunai atau tempo. Urutkan tanggal, total.
- **Pemakaian alat:** cari nama alat, kode model. Filter tanggal. Urutkan tanggal, jumlah, modal.
- **Stok awal alat** (`/supplies/openings`): cari nomor, nama alat. Filter dan urutannya sama dengan stok awal bahan.
- Semuanya ada di menu Bahan & alat, tautan Alat.

Selesai kalau pemakaian alat masuk ke modal kode model dan pembelian masuk ke keuangan.
