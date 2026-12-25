# Fitur: Upah penjahit dan kasbon

Diambil dari `docs/PRD.md` bagian 4.7. Kalau alur atau tabel berubah, perbarui file ini dan PRD di PR yang sama.

Aturan umum semua modul ada di PRD bagian 4 (CRUD lengkap, cari, filter, urutkan, arsip, batal dengan alasan, satu kejadian satu RPC). Tanda [Default], [Saran], dan [Menunggu om] artinya sama dengan di PRD.

Dipakai: admin produksi. Minggu 5.

- Upah dihitung otomatis dari setoran, tergantung penyebab reject (keputusan Denny, 20 Des 2026):
  - Barang lolos dibayar.
  - Reject bukan salah jahit (noda kain, salah potong) tetap dibayar.
  - Reject salah jahit tidak dibayar dulu. Barang dikembalikan untuk diperbaiki dan dibayar saat setor ulang dan lolos.
- **[Default]** Kalau reject salah jahit baru ketahuan di finishing: barang dikembalikan ke penjahit lewat serah terima. Kalau upahnya belum dibayar, barang itu tidak masuk upah. Kalau sudah dibayar, upahnya dipotong di periode berikutnya dan dibayar lagi saat lolos setelah diperbaiki.
- Laporan reject per penyebab dan per penjahit, supaya om bisa melihat misalnya banyak masalah dari kain supplier tertentu.
- Upah borongan (penjahit dan finishing) dibayar mingguan, setiap Sabtu (keputusan Denny, 20 Des 2026). **[Default]** Hari tutup upah bisa diganti di pengaturan brand.
- **[Saran]** Pengaman: setiap setoran dan hasil kerja hanya bisa dibayar tepat sekali, karena saat dibayar barisnya ditandai dengan nomor nota upah. Kalau ada yang perlu dibayar sebelum Sabtu, admin tetap bisa membayar lebih awal. Aplikasi mengambil semua setoran yang belum dibayar sampai hari itu, dan sisanya masuk ke Sabtu berikutnya.
- Upah yang belum dibayar sampai lewat Sabtu muncul di daftar Menunggu admin.
- Kasbon penjahit dicatat di buku mutasi kasbon: kasbon baru menambah, potongan dan pelunasan mengurangi.
- Saat bayar upah, potongan kasbon dipilih oleh admin. **[Default]** Potongan tidak boleh lebih dari sisa kasbon dan tidak boleh lebih dari upah periode itu. Isian awal = cicilan terakhir.
- Bayar upah (RPC `pay_wages`) dalam satu transaksi: hitung upah dari setor, potong kasbon, catat kas keluar.
- Nota upah PDF untuk penjahit.

```
upah periode     = Σ ((lolos + reject bukan salah jahit) × upah per pcs kode model)
dibayar          = upah periode + Σ tambahan manual − Σ potongan manual − potongan kasbon
sisa kasbon      = Σ kasbon − Σ potongan − Σ pelunasan
```

Contoh (angka contoh dari surat kesepakatan): setor 80 pcs, upah Rp 2.400.000, potong kasbon Rp 200.000, dibayar Rp 2.200.000. Kasbon Rp 800.000 menjadi sisa Rp 600.000.

Upah finishing memakai alur yang sama (layar, nota, potong kasbon, kas keluar), dengan rumus dari 4.8. Satu nota upah bisa memuat upah jahit dan upah finishing kalau orangnya sama.

Tambahan dan potongan manual (bonus, persenan, lembur, THR, uang makan, denda, ganti barang rusak): alasan wajib, ikut otomatis saat bayar, baris sendiri di slip atau nota, batal dengan alasan, tercatat di riwayat. Dicatat langsung oleh yang membayar, tanpa persetujuan, dan owner selalu dapat notifikasi bel serta ringkasan harian. Rinciannya di PRD 4.7.

Riwayat: setiap perubahan di modul ini tercatat lengkap (sebelum dan sesudah, siapa, kapan, alasan, pemberi izin) dan tampil di tab Riwayat halaman detail (PRD 4.17).

Daftar (cari, filter, urutkan; aturan Denny 24 Des 2026, semua berjalan di database):
- **Upah penjahit:** cari nama penjahit. Filter periode Sabtu, status (belum dibayar, dibayar), penjahit. Urutkan tanggal, total upah.
- **Kasbon:** cari nama penjahit. Filter penjahit, status (berjalan, lunas, batal), tanggal. Urutkan tanggal, sisa.
- **Tambahan dan potongan manual:** cari nama orang, alasan. Filter orang, jenis, pencatat, status (menunggu, dibayar, batal), tanggal. Urutkan terbaru, jumlah.

Selesai kalau upah dan nota tiap penjahit dan pekerja finishing benar dan tes hitungan upah dan kasbon lolos.
